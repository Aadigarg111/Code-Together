const { VM } = require('vm2');
const Docker = require('dockerode');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs').promises;
const path = require('path');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

class CodeExecutionEngine {
  constructor() {
    this.docker = new Docker();
    this.executionQueue = new Map();
    this.maxExecutionTime = parseInt(process.env.MAX_EXECUTION_TIME) || 30000;
    this.maxMemory = process.env.MAX_MEMORY || '512m';
    
    // Language configurations
    this.languageConfigs = {
      javascript: {
        image: 'node:18-alpine',
        cmd: ['node', '-e'],
        extension: '.js',
        sandbox: true
      },
      python: {
        image: 'python:3.11-alpine',
        cmd: ['python', '-c'],
        extension: '.py',
        sandbox: false
      },
      java: {
        image: 'openjdk:17-alpine',
        cmd: ['java'],
        extension: '.java',
        sandbox: false,
        compile: true
      },
      cpp: {
        image: 'gcc:latest',
        cmd: ['g++', '-o', '/tmp/output'],
        extension: '.cpp',
        sandbox: false,
        compile: true
      },
      go: {
        image: 'golang:1.21-alpine',
        cmd: ['go', 'run'],
        extension: '.go',
        sandbox: false
      },
      rust: {
        image: 'rust:1.75-alpine',
        cmd: ['rustc', '-'],
        extension: '.rs',
        sandbox: false,
        compile: true
      },
      typescript: {
        image: 'node:18-alpine',
        cmd: ['npx', 'ts-node'],
        extension: '.ts',
        sandbox: true
      }
    };
  }

  async execute(code, language = 'javascript', input = '') {
    const executionId = uuidv4();
    const startTime = Date.now();
    
    try {
      // Validate language
      if (!this.languageConfigs[language]) {
        throw new Error(`Unsupported language: ${language}`);
      }

      const config = this.languageConfigs[language];
      
      // Use sandboxed execution for JavaScript/TypeScript
      if (config.sandbox && language === 'javascript') {
        return await this.executeSandboxed(code, input, executionId, startTime);
      }
      
      // Use Docker for other languages
      return await this.executeInDocker(code, language, input, executionId, startTime);
      
    } catch (error) {
      return {
        success: false,
        output: '',
        error: error.message,
        executionTime: Date.now() - startTime,
        executionId
      };
    }
  }

  async executeSandboxed(code, input, executionId, startTime) {
    const vm = new VM({
      timeout: this.maxExecutionTime,
      sandbox: {
        console: {
          log: (...args) => {
            if (!this.executionQueue.has(executionId)) {
              this.executionQueue.set(executionId, { output: [] });
            }
            this.executionQueue.get(executionId).output.push(args.join(' '));
          }
        },
        input: input,
        setTimeout: setTimeout,
        setInterval: setInterval,
        clearTimeout: clearTimeout,
        clearInterval: clearInterval
      },
      fixAsync: true
    });

    this.executionQueue.set(executionId, { output: [] });

    try {
      const result = await vm.run(code);
      const execution = this.executionQueue.get(executionId);
      const output = execution.output.join('\n');
      
      this.executionQueue.delete(executionId);
      
      return {
        success: true,
        output: output || String(result),
        error: null,
        executionTime: Date.now() - startTime,
        executionId,
        memory: process.memoryUsage().heapUsed
      };
    } catch (error) {
      this.executionQueue.delete(executionId);
      return {
        success: false,
        output: '',
        error: error.message,
        executionTime: Date.now() - startTime,
        executionId
      };
    }
  }

  async executeInDocker(code, language, input, executionId, startTime) {
    const config = this.languageConfigs[language];
    const tempDir = path.join('/tmp', executionId);
    const fileName = `main${config.extension}`;
    const filePath = path.join(tempDir, fileName);

    try {
      // Create temp directory
      await fs.mkdir(tempDir, { recursive: true });
      await fs.writeFile(filePath, code);

      // Prepare Docker execution
      let cmd;
      if (config.compile) {
        cmd = await this.compileAndRun(language, tempDir, fileName);
      } else {
        cmd = [...config.cmd, code];
      }

      // Pull image if not exists
      await this.ensureImage(config.image);

      // Create and start container
      const container = await this.docker.createContainer({
        Image: config.image,
        Cmd: cmd,
        AttachStdout: true,
        AttachStderr: true,
        Tty: false,
        HostConfig: {
          Memory: this.parseMemory(this.maxMemory),
          MemorySwap: this.parseMemory(this.maxMemory),
          CpuPeriod: 100000,
          CpuQuota: 50000,
          NetworkMode: 'none',
          ReadonlyRootfs: false,
          Binds: [`${tempDir}:/workspace:ro`],
          AutoRemove: true
        },
        WorkingDir: '/workspace',
        Env: [`INPUT=${input}`]
      });

      // Start container with timeout
      await container.start();

      // Get output
      const stream = await container.logs({
        follow: true,
        stdout: true,
        stderr: true
      });

      let output = '';
      let error = '';

      // Timeout promise
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => {
          container.kill().catch(() => {});
          reject(new Error('Execution timeout exceeded'));
        }, this.maxExecutionTime);
      });

      // Stream promise
      const streamPromise = new Promise((resolve, reject) => {
        stream.on('data', (chunk) => {
          const str = chunk.toString('utf8');
          if (str.includes('Error') || str.includes('error')) {
            error += str;
          } else {
            output += str;
          }
        });

        stream.on('end', () => {
          resolve();
        });

        stream.on('error', reject);
      });

      await Promise.race([streamPromise, timeoutPromise]);

      // Wait for container to finish
      await container.wait();

      // Cleanup
      await fs.rm(tempDir, { recursive: true, force: true });

      return {
        success: error.length === 0,
        output: this.cleanDockerOutput(output),
        error: this.cleanDockerOutput(error),
        executionTime: Date.now() - startTime,
        executionId,
        language
      };

    } catch (error) {
      // Cleanup on error
      try {
        await fs.rm(tempDir, { recursive: true, force: true });
      } catch (e) {}

      return {
        success: false,
        output: '',
        error: error.message,
        executionTime: Date.now() - startTime,
        executionId
      };
    }
  }

  async compileAndRun(language, dir, fileName) {
    const config = this.languageConfigs[language];
    
    switch (language) {
      case 'java':
        const className = fileName.replace('.java', '');
        return ['sh', '-c', `cd /workspace && javac ${fileName} && java ${className}`];
      
      case 'cpp':
        return ['sh', '-c', `cd /workspace && g++ ${fileName} -o output && ./output`];
      
      case 'rust':
        return ['sh', '-c', `cd /workspace && rustc ${fileName} -o output && ./output`];
      
      default:
        return config.cmd;
    }
  }

  async ensureImage(imageName) {
    try {
      await this.docker.getImage(imageName).inspect();
    } catch (error) {
      console.log(`Pulling image: ${imageName}`);
      await this.docker.pull(imageName);
    }
  }

  parseMemory(memStr) {
    const match = memStr.match(/^(\d+)([kmg]?)$/i);
    if (!match) return 512 * 1024 * 1024;
    
    const value = parseInt(match[1]);
    const unit = (match[2] || '').toLowerCase();
    
    const multipliers = {
      '': 1,
      'k': 1024,
      'm': 1024 * 1024,
      'g': 1024 * 1024 * 1024
    };
    
    return value * multipliers[unit];
  }

  cleanDockerOutput(output) {
    // Remove Docker control characters and ANSI codes
    return output
      .replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, '')
      .replace(/\x1B\[[0-9;]*[a-zA-Z]/g, '')
      .trim();
  }

  // Get supported languages
  getSupportedLanguages() {
    return Object.keys(this.languageConfigs).map(lang => ({
      id: lang,
      name: lang.charAt(0).toUpperCase() + lang.slice(1),
      extension: this.languageConfigs[lang].extension,
      supportsInput: true,
      sandbox: this.languageConfigs[lang].sandbox || false
    }));
  }

  // Cleanup old executions
  cleanup() {
    const now = Date.now();
    for (const [id, data] of this.executionQueue.entries()) {
      if (now - data.startTime > this.maxExecutionTime * 2) {
        this.executionQueue.delete(id);
      }
    }
  }
}

module.exports = CodeExecutionEngine;
