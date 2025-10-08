class WebRTCSignaling {
  constructor(io) {
    this.io = io;
    this.peers = new Map(); // socketId -> { roomId, peerId, streams }
    this.rooms = new Map(); // roomId -> Set of socketIds
  }

  handleOffer(socket, data) {
    const { roomId, targetSocketId, offer, streamType = 'camera' } = data;

    try {
      // Validate target socket exists
      const targetSocket = this.io.sockets.sockets.get(targetSocketId);
      if (!targetSocket) {
        return socket.emit('webrtc-error', {
          message: 'Target user not found'
        });
      }

      // Register peer connection
      if (!this.peers.has(socket.id)) {
        this.peers.set(socket.id, {
          roomId,
          connections: new Map()
        });
      }

      const peer = this.peers.get(socket.id);
      peer.connections.set(targetSocketId, {
        streamType,
        status: 'offering'
      });

      // Forward offer to target
      targetSocket.emit('webrtc-offer', {
        fromSocketId: socket.id,
        offer,
        streamType,
        user: {
          username: socket.user.username,
          avatar: socket.user.avatar
        }
      });

      console.log(`WebRTC offer from ${socket.id} to ${targetSocketId} (${streamType})`);

    } catch (error) {
      console.error('WebRTC offer error:', error);
      socket.emit('webrtc-error', { message: error.message });
    }
  }

  handleAnswer(socket, data) {
    const { targetSocketId, answer, streamType = 'camera' } = data;

    try {
      const targetSocket = this.io.sockets.sockets.get(targetSocketId);
      if (!targetSocket) {
        return socket.emit('webrtc-error', {
          message: 'Target user not found'
        });
      }

      // Update connection status
      const peer = this.peers.get(targetSocketId);
      if (peer && peer.connections.has(socket.id)) {
        peer.connections.get(socket.id).status = 'connected';
      }

      // Forward answer to target
      targetSocket.emit('webrtc-answer', {
        fromSocketId: socket.id,
        answer,
        streamType,
        user: {
          username: socket.user.username,
          avatar: socket.user.avatar
        }
      });

      console.log(`WebRTC answer from ${socket.id} to ${targetSocketId}`);

    } catch (error) {
      console.error('WebRTC answer error:', error);
      socket.emit('webrtc-error', { message: error.message });
    }
  }

  handleIceCandidate(socket, data) {
    const { targetSocketId, candidate } = data;

    try {
      const targetSocket = this.io.sockets.sockets.get(targetSocketId);
      if (!targetSocket) return;

      // Forward ICE candidate to target
      targetSocket.emit('webrtc-ice-candidate', {
        fromSocketId: socket.id,
        candidate
      });

    } catch (error) {
      console.error('ICE candidate error:', error);
    }
  }

  handleScreenShare(socket, data) {
    const { roomId, offer } = data;

    try {
      // Mark user as screen sharing
      if (!this.peers.has(socket.id)) {
        this.peers.set(socket.id, {
          roomId,
          connections: new Map(),
          screenSharing: true
        });
      } else {
        this.peers.get(socket.id).screenSharing = true;
      }

      // Notify all users in room about screen share
      socket.to(roomId).emit('screen-share-started', {
        fromSocketId: socket.id,
        user: {
          username: socket.user.username,
          avatar: socket.user.avatar
        }
      });

      // If offer provided, initiate connection with all peers
      if (offer) {
        const roomSockets = this.io.sockets.adapter.rooms.get(roomId);
        if (roomSockets) {
          roomSockets.forEach(socketId => {
            if (socketId !== socket.id) {
              this.io.to(socketId).emit('webrtc-offer', {
                fromSocketId: socket.id,
                offer,
                streamType: 'screen',
                user: {
                  username: socket.user.username,
                  avatar: socket.user.avatar
                }
              });
            }
          });
        }
      }

      console.log(`Screen share started by ${socket.user.username} in room ${roomId}`);

    } catch (error) {
      console.error('Screen share error:', error);
      socket.emit('webrtc-error', { message: error.message });
    }
  }

  handleStopScreenShare(socket, data) {
    const { roomId } = data;

    try {
      const peer = this.peers.get(socket.id);
      if (peer) {
        peer.screenSharing = false;
      }

      // Notify all users in room
      socket.to(roomId).emit('screen-share-stopped', {
        fromSocketId: socket.id,
        user: {
          username: socket.user.username
        }
      });

      console.log(`Screen share stopped by ${socket.user.username}`);

    } catch (error) {
      console.error('Stop screen share error:', error);
    }
  }

  handleDisconnect(socket) {
    const peer = this.peers.get(socket.id);
    
    if (peer) {
      const { roomId } = peer;

      // Notify all connected peers
      peer.connections.forEach((connection, targetSocketId) => {
        const targetSocket = this.io.sockets.sockets.get(targetSocketId);
        if (targetSocket) {
          targetSocket.emit('peer-disconnected', {
            socketId: socket.id,
            user: {
              username: socket.user.username
            }
          });
        }
      });

      // If was screen sharing, notify room
      if (peer.screenSharing) {
        this.io.to(roomId).emit('screen-share-stopped', {
          fromSocketId: socket.id,
          user: {
            username: socket.user.username
          }
        });
      }

      // Cleanup
      this.peers.delete(socket.id);
    }
  }

  // Get active peers in a room
  getRoomPeers(roomId) {
    const peers = [];
    for (const [socketId, peer] of this.peers.entries()) {
      if (peer.roomId === roomId) {
        peers.push({
          socketId,
          screenSharing: peer.screenSharing || false,
          connections: peer.connections.size
        });
      }
    }
    return peers;
  }

  // Handle network quality updates
  handleNetworkQuality(socket, data) {
    const { roomId, quality } = data;
    
    socket.to(roomId).emit('peer-network-quality', {
      socketId: socket.id,
      quality,
      user: {
        username: socket.user.username
      }
    });
  }

  // Handle audio/video mute toggles
  handleMediaToggle(socket, data) {
    const { roomId, mediaType, enabled } = data;

    socket.to(roomId).emit('peer-media-toggle', {
      socketId: socket.id,
      mediaType, // 'audio' or 'video'
      enabled,
      user: {
        username: socket.user.username
      }
    });
  }
}

module.exports = WebRTCSignaling;
