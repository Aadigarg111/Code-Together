const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const User = require('../models/User');
const { authenticateHTTP } = require('../middleware/socketAuth');

// All routes are protected
router.use(authenticateHTTP);

// @route   GET /api/projects
// @desc    Get all projects for user
// @access  Private
router.get('/', async (req, res) => {
  try {
    const { search, sort = '-createdAt', limit = 50, page = 1 } = req.query;

    const query = {
      $or: [
        { owner: req.userId },
        { 'collaborators.user': req.userId },
        { 'settings.isPublic': true }
      ]
    };

    if (search) {
      query.$text = { $search: search };
    }

    const projects = await Project.find(query)
      .sort(sort)
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .populate('owner', 'username email avatar')
      .populate('collaborators.user', 'username email avatar')
      .select('-files.content -chatMessages -executionHistory');

    const total = await Project.countDocuments(query);

    res.json({
      success: true,
      projects,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch projects'
    });
  }
});

// @route   POST /api/projects
// @desc    Create new project
// @access  Private
router.post('/', async (req, res) => {
  try {
    const { name, description, language = 'javascript', isPublic = false } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Project name is required'
      });
    }

    // Create initial file structure
    const initialFiles = [
      {
        name: 'index.js',
        path: '/index.js',
        content: '// Start coding here\nconsole.log("Hello, World!");',
        language: language,
        isDirectory: false
      }
    ];

    const project = await Project.create({
      name,
      description,
      owner: req.userId,
      files: initialFiles,
      settings: {
        isPublic,
        language
      },
      collaborators: [{
        user: req.userId,
        role: 'owner',
        permissions: {
          canEdit: true,
          canExecute: true,
          canInvite: true,
          canDelete: true
        }
      }]
    });

    // Add to user's projects
    await User.findByIdAndUpdate(req.userId, {
      $push: { projects: project._id }
    });

    const populatedProject = await Project.findById(project._id)
      .populate('owner', 'username email avatar')
      .populate('collaborators.user', 'username email avatar');

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      project: populatedProject
    });

  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create project'
    });
  }
});

// @route   GET /api/projects/:id
// @desc    Get project by ID
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'username email avatar')
      .populate('collaborators.user', 'username email avatar')
      .populate('activeUsers.user', 'username email avatar');

    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found'
      });
    }

    if (!project.hasAccess(req.userId)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    res.json({
      success: true,
      project
    });

  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch project'
    });
  }
});

// @route   PUT /api/projects/:id
// @desc    Update project
// @access  Private
router.put('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found'
      });
    }

    if (project.owner.toString() !== req.userId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Only project owner can update settings'
      });
    }

    const { name, description, settings } = req.body;

    if (name) project.name = name;
    if (description !== undefined) project.description = description;
    if (settings) {
      project.settings = { ...project.settings, ...settings };
    }

    await project.save();

    res.json({
      success: true,
      message: 'Project updated successfully',
      project
    });

  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update project'
    });
  }
});

// @route   DELETE /api/projects/:id
// @desc    Delete project
// @access  Private
router.delete('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found'
      });
    }

    if (project.owner.toString() !== req.userId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Only project owner can delete project'
      });
    }

    await project.deleteOne();

    // Remove from user's projects
    await User.findByIdAndUpdate(req.userId, {
      $pull: { projects: project._id }
    });

    res.json({
      success: true,
      message: 'Project deleted successfully'
    });

  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete project'
    });
  }
});

// @route   POST /api/projects/:id/collaborators
// @desc    Add collaborator to project
// @access  Private
router.post('/:id/collaborators', async (req, res) => {
  try {
    const { email, role = 'viewer' } = req.body;

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found'
      });
    }

    if (project.owner.toString() !== req.userId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Only project owner can add collaborators'
      });
    }

    const collaborator = await User.findOne({ email });
    if (!collaborator) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    await project.addCollaborator(collaborator._id, role);

    res.json({
      success: true,
      message: 'Collaborator added successfully',
      project: await project.populate('collaborators.user', 'username email avatar')
    });

  } catch (error) {
    console.error('Add collaborator error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add collaborator'
    });
  }
});

// @route   POST /api/projects/:id/fork
// @desc    Fork a project
// @access  Private
router.post('/:id/fork', async (req, res) => {
  try {
    const original = await Project.findById(req.params.id);

    if (!original) {
      return res.status(404).json({
        success: false,
        error: 'Project not found'
      });
    }

    if (!original.settings.allowFork && !original.settings.isPublic) {
      return res.status(403).json({
        success: false,
        error: 'This project cannot be forked'
      });
    }

    const forked = await Project.create({
      name: `${original.name} (fork)`,
      description: original.description,
      owner: req.userId,
      files: original.files,
      settings: original.settings,
      forkedFrom: original._id,
      collaborators: [{
        user: req.userId,
        role: 'owner',
        permissions: {
          canEdit: true,
          canExecute: true,
          canInvite: true,
          canDelete: true
        }
      }]
    });

    original.forkCount += 1;
    await original.save();

    res.status(201).json({
      success: true,
      message: 'Project forked successfully',
      project: forked
    });

  } catch (error) {
    console.error('Fork project error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fork project'
    });
  }
});

// @route   POST /api/projects/:id/star
// @desc    Star/unstar a project
// @access  Private
router.post('/:id/star', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found'
      });
    }

    const isStarred = project.stars.includes(req.userId);

    if (isStarred) {
      project.stars = project.stars.filter(id => id.toString() !== req.userId.toString());
    } else {
      project.stars.push(req.userId);
    }

    await project.save();

    res.json({
      success: true,
      message: isStarred ? 'Project unstarred' : 'Project starred',
      isStarred: !isStarred,
      starCount: project.stars.length
    });

  } catch (error) {
    console.error('Star project error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to star project'
    });
  }
});

module.exports = router;
