# 🚀 Real-Time Collaborative IDE

<div align="center">

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)
![React](https://img.shields.io/badge/react-18.2.0-blue.svg)

**The most advanced real-time collaborative IDE with AI assistance, code execution, and video conferencing**

[Features](#-features) • [Demo](#-demo) • [Installation](#-installation) • [Architecture](#-architecture) • [API](#-api-documentation)

</div>

---

## ✨ Features

### 🎯 Core Features
- **Real-Time Collaboration**: Work together with multiple developers simultaneously using operational transformation
- **Monaco Editor Integration**: Full-featured VS Code editor with IntelliSense, autocomplete, and syntax highlighting
- **Multi-Language Support**: Execute code in JavaScript, Python, Java, C++, Go, Rust, and TypeScript
- **AI Code Assistant**: Powered by OpenAI GPT-4 for code completion, explanation, debugging, and optimization
- **Video/Audio Chat**: Peer-to-peer WebRTC communication with screen sharing
- **Terminal Emulator**: Integrated terminal with command execution
- **File Management**: Complete file system with upload, download, and organization

### 🔥 Advanced Features
- **Operational Transformation**: Conflict-free collaborative editing
- **Live Cursors & Selections**: See where teammates are working in real-time
- **Code Execution Sandboxing**: Secure Docker-based code execution
- **Session Persistence**: MongoDB-backed session storage
- **JWT Authentication**: Secure token-based auth with refresh tokens
- **OAuth Integration**: Login with Google and GitHub
- **Project Forking**: Clone and customize public projects
- **Chat System**: Real-time messaging within projects
- **Execution History**: Track all code runs and outputs

## 🎬 Demo

```bash
# Clone the repository
git clone https://github.com/Aadigarg111/notch-like-mac.git
cd notch-like-mac

# Install dependencies
npm install
cd client && npm install && cd ..

# Setup environment
cp .env.example .env
# Edit .env with your credentials

# Start development servers
npm run dev
```

Visit `http://localhost:3000` to see the IDE in action!

## 📦 Installation

### Prerequisites
- Node.js >= 18.0.0
- MongoDB Atlas account (free with GitHub Student Pack)
- Docker (for code execution)
- OpenAI API key (optional, for AI features)

### Quick Start

1. **Clone and Install**
   ```bash
   git clone https://github.com/Aadigarg111/notch-like-mac.git
   cd notch-like-mac
   npm install
   cd client && npm install
   ```

2. **Environment Setup**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your credentials:
   ```env
   # Database
   MONGODB_URI=your_mongodb_atlas_connection_string

   # JWT Secrets
   JWT_SECRET=your_super_secret_key
   JWT_REFRESH_SECRET=your_refresh_secret

   # OpenAI (Optional)
   OPENAI_API_KEY=your_openai_api_key

   # OAuth (Optional)
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   GITHUB_CLIENT_ID=your_github_client_id
   GITHUB_CLIENT_SECRET=your_github_client_secret
   ```

3. **Start Development**
   ```bash
   # Terminal 1: Start backend
   npm run server

   # Terminal 2: Start frontend
   npm run client

   # Or both at once
   npm run dev
   ```

4. **Access the Application**
   - Frontend: `http://localhost:3000`
   - Backend: `http://localhost:5000`
   - API Docs: `http://localhost:5000/health`

## 🏗️ Architecture

### Technology Stack

#### Frontend
- **React 18** - UI framework
- **Vite** - Build tool & dev server
- **Monaco Editor** - Code editor component
- **Socket.io Client** - Real-time communication
- **Zustand** - State management
- **TailwindCSS** - Styling
- **React Query** - Data fetching & caching
- **Simple Peer** - WebRTC connections

#### Backend
- **Node.js** - Runtime environment
- **Express** - Web framework
- **Socket.io** - WebSocket server
- **MongoDB** - Database (MongoDB Atlas)
- **Mongoose** - ODM
- **Docker** - Code execution sandboxing
- **JWT** - Authentication
- **OpenAI API** - AI assistance

### System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Client (React)                       │
│  ┌──────────┐  ┌───────────┐  ┌──────────┐             │
│  │  Monaco  │  │  WebRTC   │  │ Terminal │             │
│  │  Editor  │  │   Peer    │  │ Emulator │             │
│  └──────────┘  └───────────┘  └──────────┘             │
│         │              │              │                  │
│         └──────────────┴──────────────┘                 │
│                       │                                  │
│                 Socket.io Client                         │
└───────────────────────┬─────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│              Server (Node.js + Express)                  │
│  ┌──────────────┐  ┌─────────────┐  ┌────────────┐     │
│  │   Socket.io  │  │   REST API  │  │    Auth    │     │
│  │    Server    │  │   Routes    │  │  (JWT)     │     │
│  └──────────────┘  └─────────────┘  └────────────┘     │
│         │                 │                 │            │
│  ┌──────▼─────────────────▼─────────────────▼──────┐   │
│  │         Operational Transformation Engine        │   │
│  └──────────────────────────────────────────────────┘   │
└───────────┬──────────────────┬──────────────┬───────────┘
            │                  │              │
     ┌──────▼──────┐    ┌─────▼─────┐  ┌────▼─────┐
     │   MongoDB   │    │  Docker   │  │  OpenAI  │
     │    Atlas    │    │ Container │  │   API    │
     └─────────────┘    └───────────┘  └──────────┘
```

### Key Components

#### 1. Operational Transformation (OT)
Handles concurrent editing conflicts:
```javascript
// Transforms client operations against server operations
transformOperation(clientOp, serverOp) → transformedOp
applyOperation(document, operation) → newDocument
```

#### 2. Code Execution Engine
Secure sandboxed execution:
```javascript
// Supports: JS, Python, Java, C++, Go, Rust, TypeScript
executor.execute(code, language, input) → { output, error, executionTime }
```

#### 3. AI Assistant
Multiple AI-powered features:
```javascript
- getCodeCompletion(code, context)
- explainCode(code, language)
- fixCode(code, error, language)
- generateCode(description, language)
- reviewCode(code, language)
- optimizeCode(code, language)
- generateTests(code, language)
```

#### 4. WebRTC Signaling
Peer-to-peer connections:
```javascript
- Offer/Answer exchange
- ICE candidate handling
- Screen sharing support
- Audio/Video streaming
```

## 📡 API Documentation

### Authentication Endpoints

```http
POST /api/auth/register
POST /api/auth/login
POST /api/auth/refresh
POST /api/auth/logout
GET  /api/auth/me
PUT  /api/auth/preferences
```

### Project Endpoints

```http
GET    /api/projects
POST   /api/projects
GET    /api/projects/:id
PUT    /api/projects/:id
DELETE /api/projects/:id
POST   /api/projects/:id/collaborators
POST   /api/projects/:id/fork
POST   /api/projects/:id/star
```

### Code Execution

```http
POST /api/execute
GET  /api/execute/languages
```

### AI Collaboration

```http
POST /api/collaboration/ai/complete
POST /api/collaboration/ai/explain
POST /api/collaboration/ai/fix
POST /api/collaboration/ai/generate
POST /api/collaboration/ai/review
POST /api/collaboration/ai/optimize
POST /api/collaboration/ai/tests
POST /api/collaboration/ai/convert
```

### WebSocket Events

```javascript
// Client → Server
'join-room'           - Join collaboration session
'leave-room'          - Leave session
'code-change'         - Send code changes
'cursor-move'         - Update cursor position
'selection-change'    - Update selection
'execute-code'        - Run code
'chat-message'        - Send message

// Server → Client
'user-joined'         - User joined notification
'user-left'           - User left notification
'code-update'         - Receive code changes
'cursor-update'       - Remote cursor update
'selection-update'    - Remote selection update
'execution-result'    - Code execution result
'chat-message'        - Receive message
```

## 🔐 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Refresh Tokens**: Long-lived sessions with rotation
- **Docker Sandboxing**: Isolated code execution environment
- **Rate Limiting**: Protection against abuse
- **CORS**: Configured cross-origin policies
- **Helmet**: Security headers
- **Input Validation**: Joi schema validation
- **Password Hashing**: bcrypt with salt rounds

## 🎨 GitHub Student Pack Benefits Used

This project leverages free resources from GitHub Student Pack:

- ✅ **MongoDB Atlas** - $200 credit for database
- ✅ **Vercel** - Free hosting and KV storage
- ✅ **GitHub Codespaces** - Cloud development
- ✅ **GitHub Actions** - CI/CD pipelines
- ✅ **Name.com** - Free domain (.me)

## 🚀 Deployment

### Vercel (Frontend)
```bash
cd client
vercel
```

### Railway/Render (Backend)
```bash
# Push to GitHub and connect to Railway
railway up
```

### Environment Variables
Set these in your deployment platform:
- `MONGODB_URI`
- `JWT_SECRET`
- `JWT_REFRESH_SECRET`
- `OPENAI_API_KEY`
- `CLIENT_URL`

## 🧪 Testing

```bash
# Run tests
npm test

# Run with coverage
npm run test:coverage
```

## 📝 License

MIT © Aadi Garg

## 🤝 Contributing

Contributions welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## 💬 Support

- 📧 Email: support@collaborativeide.com
- 💬 Discord: [Join Server](https://discord.gg/collaborativeide)
- 🐛 Issues: [GitHub Issues](https://github.com/Aadigarg111/notch-like-mac/issues)

---

<div align="center">

**[⬆ back to top](#-real-time-collaborative-ide)**

Made with ❤️ by [Aadi Garg](https://github.com/Aadigarg111)

</div>
