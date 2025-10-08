const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const connectDB = require('./config/database');
const authRoutes = require('./routes/auth');
const projectRoutes = require('./routes/projects');
const codeExecutionRoutes = require('./routes/codeExecution');
const collaborationRoutes = require('./routes/collaboration');
const { authenticateSocket } = require('./middleware/socketAuth');
const CollaborationHandler = require('./handlers/collaborationHandler');
const CodeExecutionEngine = require('./services/codeExecutionEngine');
const AIAssistant = require('./services/aiAssistant');
const WebRTCSignaling = require('./handlers/webrtcSignaling');

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  maxHttpBufferSize: 1e8, // 100 MB for file uploads
  transports: ['websocket', 'polling']
});

// Connect to MongoDB
connectDB();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));
app.use(compression());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Session configuration with MongoDB store
app.use(session({
  secret: process.env.JWT_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    touchAfter: 24 * 3600, // lazy session update
    crypto: {
      secret: process.env.JWT_SECRET
    }
  }),
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
  }
}));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/execute', codeExecutionRoutes);
app.use('/api/collaboration', collaborationRoutes);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});

// Initialize services
const codeExecutor = new CodeExecutionEngine();
const aiAssistant = new AIAssistant();
const collaborationHandler = new CollaborationHandler(io);
const webrtcSignaling = new WebRTCSignaling(io);

// Socket.IO connection handling
io.use(authenticateSocket);

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id} (User: ${socket.user?.username || 'Anonymous'})`);
  
  // Collaboration events
  socket.on('join-room', (data) => collaborationHandler.handleJoinRoom(socket, data));
  socket.on('leave-room', (data) => collaborationHandler.handleLeaveRoom(socket, data));
  socket.on('code-change', (data) => collaborationHandler.handleCodeChange(socket, data));
  socket.on('cursor-move', (data) => collaborationHandler.handleCursorMove(socket, data));
  socket.on('selection-change', (data) => collaborationHandler.handleSelectionChange(socket, data));
  socket.on('file-tree-update', (data) => collaborationHandler.handleFileTreeUpdate(socket, data));
  
  // Code execution events
  socket.on('execute-code', async (data) => {
    try {
      const result = await codeExecutor.execute(data.code, data.language, data.input);
      socket.emit('execution-result', result);
    } catch (error) {
      socket.emit('execution-error', { error: error.message });
    }
  });
  
  // AI Assistant events
  socket.on('ai-complete', async (data) => {
    try {
      const completion = await aiAssistant.getCodeCompletion(data.code, data.context);
      socket.emit('ai-completion', completion);
    } catch (error) {
      socket.emit('ai-error', { error: error.message });
    }
  });
  
  socket.on('ai-explain', async (data) => {
    try {
      const explanation = await aiAssistant.explainCode(data.code, data.language);
      socket.emit('ai-explanation', explanation);
    } catch (error) {
      socket.emit('ai-error', { error: error.message });
    }
  });
  
  socket.on('ai-fix', async (data) => {
    try {
      const fix = await aiAssistant.fixCode(data.code, data.error, data.language);
      socket.emit('ai-fix-suggestion', fix);
    } catch (error) {
      socket.emit('ai-error', { error: error.message });
    }
  });
  
  // WebRTC signaling events
  socket.on('webrtc-offer', (data) => webrtcSignaling.handleOffer(socket, data));
  socket.on('webrtc-answer', (data) => webrtcSignaling.handleAnswer(socket, data));
  socket.on('webrtc-ice-candidate', (data) => webrtcSignaling.handleIceCandidate(socket, data));
  socket.on('start-screen-share', (data) => webrtcSignaling.handleScreenShare(socket, data));
  socket.on('stop-screen-share', (data) => webrtcSignaling.handleStopScreenShare(socket, data));
  
  // Terminal events
  socket.on('terminal-input', (data) => collaborationHandler.handleTerminalInput(socket, data));
  socket.on('terminal-resize', (data) => collaborationHandler.handleTerminalResize(socket, data));
  
  // Chat events
  socket.on('chat-message', (data) => collaborationHandler.handleChatMessage(socket, data));
  
  // Disconnect
  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
    collaborationHandler.handleDisconnect(socket);
    webrtcSignaling.handleDisconnect(socket);
  });
  
  // Error handling
  socket.on('error', (error) => {
    console.error(`Socket error for ${socket.id}:`, error);
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  
  res.status(statusCode).json({
    success: false,
    error: message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found'
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`
    ╔═══════════════════════════════════════════════════════════╗
    ║  🚀 Collaborative IDE Server Running                      ║
    ║  📡 Port: ${PORT}                                            ║
    ║  🌍 Environment: ${process.env.NODE_ENV || 'development'}                        ║
    ║  💾 Database: MongoDB Atlas                               ║
    ║  🔌 WebSocket: Ready                                      ║
    ║  🤖 AI Assistant: Enabled                                 ║
    ╚═══════════════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

module.exports = { app, server, io };
