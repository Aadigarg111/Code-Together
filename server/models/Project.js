const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  path: {
    type: String,
    required: true
  },
  content: {
    type: String,
    default: ''
  },
  language: {
    type: String,
    default: 'plaintext'
  },
  isDirectory: {
    type: Boolean,
    default: false
  },
  size: {
    type: Number,
    default: 0
  },
  children: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'File'
  }]
}, { timestamps: true });

const projectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Project name is required'],
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    maxlength: 500
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  files: [fileSchema],
  collaborators: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['owner', 'editor', 'viewer'],
      default: 'viewer'
    },
    permissions: {
      canEdit: { type: Boolean, default: false },
      canExecute: { type: Boolean, default: false },
      canInvite: { type: Boolean, default: false },
      canDelete: { type: Boolean, default: false }
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  settings: {
    isPublic: {
      type: Boolean,
      default: false
    },
    allowFork: {
      type: Boolean,
      default: true
    },
    language: {
      type: String,
      default: 'javascript'
    },
    framework: String,
    autoSave: {
      type: Boolean,
      default: true
    },
    autoSaveInterval: {
      type: Number,
      default: 5000
    }
  },
  activeUsers: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    socketId: String,
    cursor: {
      line: Number,
      column: Number,
      file: String
    },
    selection: {
      start: { line: Number, column: Number },
      end: { line: Number, column: Number },
      file: String
    },
    color: String,
    lastSeen: {
      type: Date,
      default: Date.now
    }
  }],
  executionHistory: [{
    code: String,
    language: String,
    output: String,
    error: String,
    executedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    executedAt: {
      type: Date,
      default: Date.now
    },
    executionTime: Number
  }],
  chatMessages: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    message: String,
    type: {
      type: String,
      enum: ['text', 'code', 'file', 'system'],
      default: 'text'
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  version: {
    type: Number,
    default: 1
  },
  forkedFrom: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project'
  },
  forkCount: {
    type: Number,
    default: 0
  },
  stars: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  tags: [String],
  lastModified: {
    type: Date,
    default: Date.now
  },
  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
projectSchema.index({ owner: 1, createdAt: -1 });
projectSchema.index({ 'collaborators.user': 1 });
projectSchema.index({ name: 'text', description: 'text', tags: 'text' });
projectSchema.index({ 'settings.isPublic': 1, stars: -1 });

// Virtual for star count
projectSchema.virtual('starCount').get(function() {
  return this.stars.length;
});

// Update last modified
projectSchema.pre('save', function(next) {
  this.lastModified = Date.now();
  next();
});

// Methods
projectSchema.methods.addCollaborator = function(userId, role = 'viewer') {
  const existing = this.collaborators.find(c => c.user.toString() === userId.toString());
  if (existing) {
    existing.role = role;
  } else {
    this.collaborators.push({
      user: userId,
      role,
      permissions: {
        canEdit: role === 'editor' || role === 'owner',
        canExecute: role === 'editor' || role === 'owner',
        canInvite: role === 'owner',
        canDelete: role === 'owner'
      }
    });
  }
  return this.save();
};

projectSchema.methods.removeCollaborator = function(userId) {
  this.collaborators = this.collaborators.filter(c => c.user.toString() !== userId.toString());
  return this.save();
};

projectSchema.methods.hasAccess = function(userId) {
  if (this.owner.toString() === userId.toString()) return true;
  if (this.settings.isPublic) return true;
  return this.collaborators.some(c => c.user.toString() === userId.toString());
};

module.exports = mongoose.model('Project', projectSchema);
