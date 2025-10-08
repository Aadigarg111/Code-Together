const express = require('express');
const router = express.Router();
const CodeExecutionEngine = require('../services/codeExecutionEngine');
const Project = require('../models/Project');
const { authenticateHTTP } = require('../middleware/socketAuth');

const executor = new CodeExecutionEngine();

router.use(authenticateHTTP);

// @route   POST /api/execute
// @desc    Execute code
// @access  Private
router.post('/', async (req, res) => {
  try {
    const { code, language, input = '', projectId } = req.body;

    if (!code || !language) {
      return res.status(400).json({
        success: false,
        error: 'Code and language are required'
      });
    }

    const result = await executor.execute(code, language, input);

    // Save execution history if projectId provided
    if (projectId) {
      const project = await Project.findById(projectId);
      if (project && project.hasAccess(req.userId)) {
        project.executionHistory.push({
          code,
          language,
          output: result.output,
          error: result.error,
          executedBy: req.userId,
          executionTime: result.executionTime
        });
        
        // Keep only last 50 executions
        if (project.executionHistory.length > 50) {
          project.executionHistory = project.executionHistory.slice(-50);
        }
        
        await project.save();
      }
    }

    res.json({
      success: true,
      result
    });

  } catch (error) {
    console.error('Execute code error:', error);
    res.status(500).json({
      success: false,
      error: 'Code execution failed'
    });
  }
});

// @route   GET /api/execute/languages
// @desc    Get supported languages
// @access  Private
router.get('/languages', (req, res) => {
  try {
    const languages = executor.getSupportedLanguages();

    res.json({
      success: true,
      languages
    });

  } catch (error) {
    console.error('Get languages error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch supported languages'
    });
  }
});

module.exports = router;
