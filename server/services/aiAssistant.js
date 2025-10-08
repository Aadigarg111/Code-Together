const OpenAI = require('openai');
const { Octokit } = require('@octokit/rest');

class AIAssistant {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
    
    this.octokit = new Octokit({
      auth: process.env.GITHUB_TOKEN
    });
    
    this.model = 'gpt-4-turbo-preview';
    this.maxTokens = 2000;
    this.temperature = 0.7;
  }

  async getCodeCompletion(code, context = {}) {
    try {
      const { language = 'javascript', cursor = {}, fileName = 'untitled' } = context;
      
      const prompt = `You are an expert ${language} programmer. Complete the following code:

File: ${fileName}
Language: ${language}
Current code:
${code}

Provide a smart completion that continues from where the code ends. Only return the completion, no explanations.`;

      const completion = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are an expert programming assistant specialized in code completion. Provide concise, accurate completions.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 500,
        temperature: 0.3,
        stop: ['\n\n\n']
      });

      return {
        success: true,
        completion: completion.choices[0].message.content,
        model: this.model,
        tokens: completion.usage.total_tokens
      };

    } catch (error) {
      console.error('AI Completion Error:', error);
      return {
        success: false,
        error: error.message,
        completion: ''
      };
    }
  }

  async explainCode(code, language = 'javascript') {
    try {
      const prompt = `Explain what the following ${language} code does in simple terms:

\`\`\`${language}
${code}
\`\`\`

Provide:
1. A brief summary (2-3 sentences)
2. Step-by-step breakdown
3. Time and space complexity if applicable
4. Potential issues or improvements`;

      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are an expert programming teacher. Explain code clearly and concisely.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: this.maxTokens,
        temperature: 0.5
      });

      return {
        success: true,
        explanation: response.choices[0].message.content,
        model: this.model,
        tokens: response.usage.total_tokens
      };

    } catch (error) {
      console.error('AI Explain Error:', error);
      return {
        success: false,
        error: error.message,
        explanation: ''
      };
    }
  }

  async fixCode(code, error, language = 'javascript') {
    try {
      const prompt = `Fix the following ${language} code that produces an error:

Code:
\`\`\`${language}
${code}
\`\`\`

Error:
${error}

Provide:
1. The fixed code
2. Explanation of what was wrong
3. Why the fix works`;

      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are an expert debugger. Analyze errors and provide fixes with explanations.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: this.maxTokens,
        temperature: 0.4
      });

      const content = response.choices[0].message.content;
      
      // Extract code from markdown code blocks
      const codeMatch = content.match(/```[\w]*\n([\s\S]*?)\n```/);
      const fixedCode = codeMatch ? codeMatch[1] : code;
      
      return {
        success: true,
        fixedCode,
        explanation: content,
        model: this.model,
        tokens: response.usage.total_tokens
      };

    } catch (error) {
      console.error('AI Fix Error:', error);
      return {
        success: false,
        error: error.message,
        fixedCode: code,
        explanation: ''
      };
    }
  }

  async generateCode(description, language = 'javascript') {
    try {
      const prompt = `Generate ${language} code for the following requirement:

${description}

Provide clean, well-commented, production-ready code with:
1. Error handling
2. Input validation
3. Best practices
4. Comments explaining key parts`;

      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: `You are an expert ${language} developer. Generate clean, efficient, and well-documented code.`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: this.maxTokens,
        temperature: this.temperature
      });

      const content = response.choices[0].message.content;
      const codeMatch = content.match(/```[\w]*\n([\s\S]*?)\n```/);
      const generatedCode = codeMatch ? codeMatch[1] : content;

      return {
        success: true,
        code: generatedCode,
        fullResponse: content,
        model: this.model,
        tokens: response.usage.total_tokens
      };

    } catch (error) {
      console.error('AI Generate Error:', error);
      return {
        success: false,
        error: error.message,
        code: '',
        fullResponse: ''
      };
    }
  }

  async reviewCode(code, language = 'javascript') {
    try {
      const prompt = `Review the following ${language} code and provide detailed feedback:

\`\`\`${language}
${code}
\`\`\`

Analyze:
1. Code quality and readability
2. Performance issues
3. Security vulnerabilities
4. Best practices violations
5. Suggestions for improvement

Provide a rating from 1-10 and specific actionable recommendations.`;

      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a senior code reviewer. Provide constructive, detailed feedback on code quality.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: this.maxTokens,
        temperature: 0.6
      });

      return {
        success: true,
        review: response.choices[0].message.content,
        model: this.model,
        tokens: response.usage.total_tokens
      };

    } catch (error) {
      console.error('AI Review Error:', error);
      return {
        success: false,
        error: error.message,
        review: ''
      };
    }
  }

  async optimizeCode(code, language = 'javascript') {
    try {
      const prompt = `Optimize the following ${language} code for better performance:

\`\`\`${language}
${code}
\`\`\`

Provide:
1. Optimized version of the code
2. Performance improvements achieved
3. Trade-offs if any
4. Benchmarking suggestions`;

      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a performance optimization expert. Optimize code for speed and efficiency.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: this.maxTokens,
        temperature: 0.5
      });

      const content = response.choices[0].message.content;
      const codeMatch = content.match(/```[\w]*\n([\s\S]*?)\n```/);
      const optimizedCode = codeMatch ? codeMatch[1] : code;

      return {
        success: true,
        optimizedCode,
        explanation: content,
        model: this.model,
        tokens: response.usage.total_tokens
      };

    } catch (error) {
      console.error('AI Optimize Error:', error);
      return {
        success: false,
        error: error.message,
        optimizedCode: code,
        explanation: ''
      };
    }
  }

  async generateTests(code, language = 'javascript') {
    try {
      const testFrameworks = {
        javascript: 'Jest',
        typescript: 'Jest',
        python: 'pytest',
        java: 'JUnit',
        go: 'testing package'
      };

      const framework = testFrameworks[language] || 'appropriate testing framework';

      const prompt = `Generate comprehensive unit tests for the following ${language} code using ${framework}:

\`\`\`${language}
${code}
\`\`\`

Include:
1. Test cases for normal scenarios
2. Edge cases
3. Error cases
4. Mock data if needed
5. Comments explaining each test`;

      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: `You are a test automation expert. Generate comprehensive, meaningful tests using ${framework}.`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: this.maxTokens,
        temperature: 0.6
      });

      const content = response.choices[0].message.content;
      const codeMatch = content.match(/```[\w]*\n([\s\S]*?)\n```/);
      const testCode = codeMatch ? codeMatch[1] : content;

      return {
        success: true,
        testCode,
        fullResponse: content,
        framework,
        model: this.model,
        tokens: response.usage.total_tokens
      };

    } catch (error) {
      console.error('AI Test Generation Error:', error);
      return {
        success: false,
        error: error.message,
        testCode: '',
        fullResponse: ''
      };
    }
  }

  async convertCode(code, fromLanguage, toLanguage) {
    try {
      const prompt = `Convert the following ${fromLanguage} code to ${toLanguage}:

\`\`\`${fromLanguage}
${code}
\`\`\`

Ensure the converted code:
1. Maintains the same functionality
2. Follows ${toLanguage} best practices
3. Uses appropriate libraries and idioms
4. Includes comments explaining the conversion`;

      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a polyglot programmer expert in translating code between languages while maintaining best practices.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: this.maxTokens,
        temperature: 0.5
      });

      const content = response.choices[0].message.content;
      const codeMatch = content.match(/```[\w]*\n([\s\S]*?)\n```/);
      const convertedCode = codeMatch ? codeMatch[1] : content;

      return {
        success: true,
        convertedCode,
        explanation: content,
        fromLanguage,
        toLanguage,
        model: this.model,
        tokens: response.usage.total_tokens
      };

    } catch (error) {
      console.error('AI Convert Error:', error);
      return {
        success: false,
        error: error.message,
        convertedCode: '',
        explanation: ''
      };
    }
  }
}

module.exports = AIAssistant;
