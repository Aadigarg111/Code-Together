const express = require('express');
const router = express.Router();
const AIAssistant = require('../services/aiAssistant');
const { authenticateHTTP } = require('../middleware/socketAuth');

const aiAssistant = new AIAssistant();

router.use(authenticateHTTP);

// @route   POST /api/collaboration/ai/complete
// @desc    Get AI code completion
// @access  Private
router.post('/ai/complete', async (req, res) => {
  try {
    const { code, context } = req.body;

    const result = await aiAssistant.getCodeCompletion(code, context);

    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('AI completion error:', error);
    res.status(500).json({
      success: false,
      error: 'AI completion failed'
    });
  }
});

// @route   POST /api/collaboration/ai/explain
// @desc    Explain code with AI
// @access  Private
router.post('/ai/explain', async (req, res) => {
  try {
    const { code, language } = req.body;

    const result = await aiAssistant.explainCode(code, language);

    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('AI explain error:', error);
    res.status(500).json({
      success: false,
      error: 'AI explanation failed'
    });
  }
});

// @route   POST /api/collaboration/ai/fix
// @desc    Fix code with AI
// @access  Private
router.post('/ai/fix', async (req, res) => {
  try {
    const { code, error, language } = req.body;

    const result = await aiAssistant.fixCode(code, error, language);

    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('AI fix error:', error);
    res.status(500).json({
      success: false,
      error: 'AI fix failed'
    });
  }
});

// @route   POST /api/collaboration/ai/generate
// @desc    Generate code with AI
// @access  Private
router.post('/ai/generate', async (req, res) => {
  try {
    const { description, language } = req.body;

    const result = await aiAssistant.generateCode(description, language);

    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('AI generate error:', error);
    res.status(500).json({
      success: false,
      error: 'AI code generation failed'
    });
  }
});

// @route   POST /api/collaboration/ai/review
// @desc    Review code with AI
// @access  Private
router.post('/ai/review', async (req, res) => {
  try {
    const { code, language } = req.body;

    const result = await aiAssistant.reviewCode(code, language);

    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('AI review error:', error);
    res.status(500).json({
      success: false,
      error: 'AI review failed'
    });
  }
});

// @route   POST /api/collaboration/ai/optimize
// @desc    Optimize code with AI
// @access  Private
router.post('/ai/optimize', async (req, res) => {
  try {
    const { code, language } = req.body;

    const result = await aiAssistant.optimizeCode(code, language);

    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('AI optimize error:', error);
    res.status(500).json({
      success: false,
      error: 'AI optimization failed'
    });
  }
});

// @route   POST /api/collaboration/ai/tests
// @desc    Generate tests with AI
// @access  Private
router.post('/ai/tests', async (req, res) => {
  try {
    const { code, language } = req.body;

    const result = await aiAssistant.generateTests(code, language);

    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('AI test generation error:', error);
    res.status(500).json({
      success: false,
      error: 'AI test generation failed'
    });
  }
});

// @route   POST /api/collaboration/ai/convert
// @desc    Convert code between languages with AI
// @access  Private
router.post('/ai/convert', async (req, res) => {
  try {
    const { code, fromLanguage, toLanguage } = req.body;

    const result = await aiAssistant.convertCode(code, fromLanguage, toLanguage);

    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('AI convert error:', error);
    res.status(500).json({
      success: false,
      error: 'AI code conversion failed'
    });
  }
});

module.exports = router;
