import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuthStore } from '../stores/authStore';
import { toast } from 'react-toastify';

const SocketContext = createContext(null);

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [activeUsers, setActiveUsers] = useState([]);
  const { accessToken, user } = useAuthStore();

  useEffect(() => {
    if (!accessToken || !user) return;

    const newSocket = io('http://localhost:5000', {
      auth: {
        token: accessToken,
      },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      console.log('Socket connected:', newSocket.id);
      setIsConnected(true);
      toast.success('Connected to collaboration server');
    });

    newSocket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      setIsConnected(false);
      toast.warning('Disconnected from server');
    });

    newSocket.on('connect_error', (error) => {
      console.error('Connection error:', error);
      toast.error('Connection error: ' + error.message);
    });

    newSocket.on('error', (error) => {
      console.error('Socket error:', error);
      toast.error(error.message || 'An error occurred');
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, [accessToken, user]);

  const joinRoom = useCallback((projectId) => {
    if (!socket || !user) return;

    socket.emit('join-room', {
      projectId,
      userId: user.id,
    });

    socket.on('user-joined', (data) => {
      console.log('User joined:', data);
      setActiveUsers(data.activeUsers);
      toast.info(`${data.user.username} joined the session`);
    });

    socket.on('user-left', (data) => {
      console.log('User left:', data);
      setActiveUsers(data.activeUsers);
      toast.info(`${data.username} left the session`);
    });

    socket.on('room-state', (data) => {
      console.log('Room state:', data);
      setActiveUsers(data.activeUsers);
    });
  }, [socket, user]);

  const leaveRoom = useCallback((projectId) => {
    if (!socket) return;

    socket.emit('leave-room', { projectId });
    setActiveUsers([]);
  }, [socket]);

  const sendCodeChange = useCallback((projectId, operation, file, version) => {
    if (!socket) return;

    socket.emit('code-change', {
      projectId,
      operation,
      file,
      version,
    });
  }, [socket]);

  const sendCursorMove = useCallback((projectId, cursor, file) => {
    if (!socket) return;

    socket.emit('cursor-move', {
      projectId,
      cursor,
      file,
    });
  }, [socket]);

  const sendSelection = useCallback((projectId, selection, file) => {
    if (!socket) return;

    socket.emit('selection-change', {
      projectId,
      selection,
      file,
    });
  }, [socket]);

  const executeCode = useCallback((code, language, input) => {
    if (!socket) return;

    return new Promise((resolve) => {
      socket.emit('execute-code', { code, language, input });

      socket.once('execution-result', (result) => {
        resolve(result);
      });

      socket.once('execution-error', (error) => {
        resolve({ success: false, error: error.error });
      });
    });
  }, [socket]);

  const sendChatMessage = useCallback((projectId, message, type = 'text') => {
    if (!socket) return;

    socket.emit('chat-message', {
      projectId,
      message,
      type,
    });
  }, [socket]);

  const value = {
    socket,
    isConnected,
    activeUsers,
    joinRoom,
    leaveRoom,
    sendCodeChange,
    sendCursorMove,
    sendSelection,
    executeCode,
    sendChatMessage,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};
