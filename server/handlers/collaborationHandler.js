const Project = require('../models/Project');
const { applyOperation, transformOperation } = require('../utils/operationalTransform');

class CollaborationHandler {
  constructor(io) {
    this.io = io;
    this.rooms = new Map(); // roomId -> { users, document, operations }
    this.userColors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2'];
  }

  async handleJoinRoom(socket, data) {
    const { projectId, userId } = data;

    try {
      // Verify user has access to project
      const project = await Project.findById(projectId)
        .populate('owner', 'username email avatar')
        .populate('collaborators.user', 'username email avatar');

      if (!project) {
        return socket.emit('error', { message: 'Project not found' });
      }

      if (!project.hasAccess(userId)) {
        return socket.emit('error', { message: 'Access denied' });
      }

      // Join socket room
      socket.join(projectId);

      // Initialize room if not exists
      if (!this.rooms.has(projectId)) {
        this.rooms.set(projectId, {
          users: new Map(),
          operations: [],
          version: 0
        });
      }

      const room = this.rooms.get(projectId);
      
      // Assign color to user
      const colorIndex = room.users.size % this.userColors.length;
      const userColor = this.userColors[colorIndex];

      // Add user to room
      room.users.set(socket.id, {
        userId,
        username: socket.user.username,
        avatar: socket.user.avatar,
        color: userColor,
        cursor: { line: 0, column: 0, file: null },
        selection: null,
        joinedAt: Date.now()
      });

      // Update active users in database
      await Project.findByIdAndUpdate(projectId, {
        $addToSet: {
          activeUsers: {
            user: userId,
            socketId: socket.id,
            color: userColor,
            lastSeen: new Date()
          }
        }
      });

      // Notify all users in room
      this.io.to(projectId).emit('user-joined', {
        socketId: socket.id,
        user: {
          userId,
          username: socket.user.username,
          avatar: socket.user.avatar,
          color: userColor
        },
        activeUsers: Array.from(room.users.values())
      });

      // Send current state to new user
      socket.emit('room-state', {
        project,
        activeUsers: Array.from(room.users.values()),
        version: room.version
      });

      console.log(`User ${socket.user.username} joined project ${projectId}`);

    } catch (error) {
      console.error('Join room error:', error);
      socket.emit('error', { message: 'Failed to join room' });
    }
  }

  async handleLeaveRoom(socket, data) {
    const { projectId } = data;

    try {
      const room = this.rooms.get(projectId);
      if (!room) return;

      const user = room.users.get(socket.id);
      if (!user) return;

      // Remove user from room
      room.users.delete(socket.id);
      socket.leave(projectId);

      // Update database
      await Project.findByIdAndUpdate(projectId, {
        $pull: {
          activeUsers: { socketId: socket.id }
        }
      });

      // Notify other users
      this.io.to(projectId).emit('user-left', {
        socketId: socket.id,
        username: user.username,
        activeUsers: Array.from(room.users.values())
      });

      // Cleanup room if empty
      if (room.users.size === 0) {
        this.rooms.delete(projectId);
      }

      console.log(`User ${user.username} left project ${projectId}`);

    } catch (error) {
      console.error('Leave room error:', error);
    }
  }

  async handleCodeChange(socket, data) {
    const { projectId, operation, file, version } = data;

    try {
      const room = this.rooms.get(projectId);
      if (!room) return;

      // Operational Transformation
      let transformedOp = operation;
      
      // Transform against all operations since client's version
      for (let i = version; i < room.operations.length; i++) {
        const serverOp = room.operations[i];
        if (serverOp.file === file) {
          transformedOp = transformOperation(transformedOp, serverOp.operation);
        }
      }

      // Apply operation
      room.operations.push({
        operation: transformedOp,
        file,
        userId: socket.user._id,
        timestamp: Date.now()
      });
      room.version++;

      // Update project in database
      const project = await Project.findById(projectId);
      const fileToUpdate = this.findFileByPath(project.files, file);
      
      if (fileToUpdate) {
        fileToUpdate.content = applyOperation(fileToUpdate.content, transformedOp);
        project.lastModified = Date.now();
        project.lastModifiedBy = socket.user._id;
        await project.save();
      }

      // Broadcast to all other users in room
      socket.to(projectId).emit('code-update', {
        operation: transformedOp,
        file,
        version: room.version,
        user: {
          userId: socket.user._id,
          username: socket.user.username
        }
      });

    } catch (error) {
      console.error('Code change error:', error);
      socket.emit('error', { message: 'Failed to apply code change' });
    }
  }

  handleCursorMove(socket, data) {
    const { projectId, cursor, file } = data;

    const room = this.rooms.get(projectId);
    if (!room) return;

    const user = room.users.get(socket.id);
    if (!user) return;

    user.cursor = { ...cursor, file };

    // Broadcast cursor position to other users
    socket.to(projectId).emit('cursor-update', {
      socketId: socket.id,
      cursor: user.cursor,
      user: {
        username: user.username,
        color: user.color
      }
    });
  }

  handleSelectionChange(socket, data) {
    const { projectId, selection, file } = data;

    const room = this.rooms.get(projectId);
    if (!room) return;

    const user = room.users.get(socket.id);
    if (!user) return;

    user.selection = selection ? { ...selection, file } : null;

    // Broadcast selection to other users
    socket.to(projectId).emit('selection-update', {
      socketId: socket.id,
      selection: user.selection,
      user: {
        username: user.username,
        color: user.color
      }
    });
  }

  async handleFileTreeUpdate(socket, data) {
    const { projectId, action, fileData } = data;

    try {
      const project = await Project.findById(projectId);
      if (!project) return;

      switch (action) {
        case 'create':
          project.files.push(fileData);
          break;
        case 'delete':
          this.deleteFile(project.files, fileData.path);
          break;
        case 'rename':
          this.renameFile(project.files, fileData.oldPath, fileData.newPath);
          break;
        case 'move':
          this.moveFile(project.files, fileData.from, fileData.to);
          break;
      }

      await project.save();

      // Broadcast file tree update
      this.io.to(projectId).emit('file-tree-update', {
        action,
        fileData,
        user: {
          username: socket.user.username
        }
      });

    } catch (error) {
      console.error('File tree update error:', error);
      socket.emit('error', { message: 'Failed to update file tree' });
    }
  }

  async handleTerminalInput(socket, data) {
    const { projectId, input, terminalId } = data;

    // Broadcast terminal input to all users
    this.io.to(projectId).emit('terminal-output', {
      terminalId,
      output: input,
      type: 'input',
      user: socket.user.username
    });

    // TODO: Execute terminal command in isolated environment
    // For now, just echo back
    socket.emit('terminal-output', {
      terminalId,
      output: `$ ${input}\n`,
      type: 'output'
    });
  }

  handleTerminalResize(socket, data) {
    const { projectId, cols, rows } = data;
    
    socket.to(projectId).emit('terminal-resize', {
      cols,
      rows
    });
  }

  async handleChatMessage(socket, data) {
    const { projectId, message, type = 'text' } = data;

    try {
      const project = await Project.findById(projectId);
      if (!project) return;

      const chatMessage = {
        user: socket.user._id,
        message,
        type,
        timestamp: new Date()
      };

      project.chatMessages.push(chatMessage);
      await project.save();

      // Broadcast message to all users
      this.io.to(projectId).emit('chat-message', {
        ...chatMessage,
        user: {
          _id: socket.user._id,
          username: socket.user.username,
          avatar: socket.user.avatar
        }
      });

    } catch (error) {
      console.error('Chat message error:', error);
    }
  }

  async handleDisconnect(socket) {
    // Find all rooms this socket was in
    for (const [projectId, room] of this.rooms.entries()) {
      if (room.users.has(socket.id)) {
        await this.handleLeaveRoom(socket, { projectId });
      }
    }
  }

  // Helper methods
  findFileByPath(files, path) {
    for (const file of files) {
      if (file.path === path) return file;
      if (file.isDirectory && file.children.length > 0) {
        const found = this.findFileByPath(file.children, path);
        if (found) return found;
      }
    }
    return null;
  }

  deleteFile(files, path) {
    const index = files.findIndex(f => f.path === path);
    if (index !== -1) {
      files.splice(index, 1);
      return true;
    }
    
    for (const file of files) {
      if (file.isDirectory) {
        if (this.deleteFile(file.children, path)) return true;
      }
    }
    return false;
  }

  renameFile(files, oldPath, newPath) {
    const file = this.findFileByPath(files, oldPath);
    if (file) {
      file.path = newPath;
      file.name = newPath.split('/').pop();
    }
  }

  moveFile(files, fromPath, toPath) {
    const file = this.findFileByPath(files, fromPath);
    if (file) {
      this.deleteFile(files, fromPath);
      file.path = toPath;
      
      const targetDir = this.findFileByPath(files, toPath.split('/').slice(0, -1).join('/'));
      if (targetDir && targetDir.isDirectory) {
        targetDir.children.push(file);
      }
    }
  }
}

module.exports = CollaborationHandler;
