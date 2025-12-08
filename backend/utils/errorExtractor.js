import path from 'path';
import fs from 'fs/promises';

/**
 * Extracts detailed information from an Error object
 * Parses stack traces to get file, line, column, and code context
 */
export class ErrorExtractor {

  /**
   * Extract all details from an error
   */
  static async extract(error, options = {}) {
    const {
      includeCodeSnippet = true,
      snippetLines = 5,  // Lines before/after error line
      projectRoot = process.cwd()
    } = options;

    // Basic error info
    const errorInfo = {
      message: error.message || 'Unknown error',
      error_type: error.name || 'Error',
      error_code: error.code || null,
      stack_trace: error.stack || null
    };

    // Parse stack trace
    const stackFrames = this.parseStackTrace(error.stack);

    if (stackFrames.length > 0) {
      const topFrame = stackFrames[0];

      errorInfo.file_path = topFrame.file;
      errorInfo.file_name = path.basename(topFrame.file || '');
      errorInfo.line_number = topFrame.line;
      errorInfo.column_number = topFrame.column;
      errorInfo.function_name = topFrame.function;

      // Get code snippet if requested..
      if (includeCodeSnippet && topFrame.file) {
        errorInfo.code_snippet = await this.getCodeSnippet(
          topFrame.file,
          topFrame.line,
          snippetLines,
          projectRoot
        );
      }
    }

    // Extract additional context
    if (error.cause) {
      errorInfo.cause = await this.extract(error.cause, options);
    }

    return errorInfo;
  }

  /**
   * Parse stack trace into structured frames
   */
  static parseStackTrace(stack) {
    if (!stack) return [];

    const frames = [];
    const lines = stack.split('\n');

    for (const line of lines) {
      // Match Node.js stack trace format
      // Example: "    at functionName (/path/to/file.js:10:5)"
      const match = line.match(/at\s+(?:(.+?)\s+\()?(.+?):(\d+):(\d+)\)?/);

      if (match) {
        const [, functionName, file, line, column] = match;

        frames.push({
          function: functionName?.trim() || '<anonymous>',
          file: file.trim(),
          line: parseInt(line),
          column: parseInt(column)
        });
      }
    }

    return frames;
  }

  /**
   * Get code snippet around error line
   */
  static async getCodeSnippet(filePath, errorLine, contextLines = 5, projectRoot = process.cwd()) {
    try {
      // Make path relative to project root
      const relativePath = filePath.startsWith(projectRoot)
        ? filePath
        : path.join(projectRoot, filePath);

      const content = await fs.readFile(relativePath, 'utf-8');
      const lines = content.split('\n');

      const startLine = Math.max(0, errorLine - contextLines - 1);
      const endLine = Math.min(lines.length, errorLine + contextLines);

      const snippetLines = [];
      for (let i = startLine; i < endLine; i++) {
        snippetLines.push({
          line: i + 1,
          content: lines[i],
          isError: i + 1 === errorLine
        });
      }

      return {
        file: filePath,
        error_line: errorLine,
        start_line: startLine + 1,
        end_line: endLine,
        lines: snippetLines
      };
    } catch (err) {
      console.error('Failed to read code snippet:', err);
      return null;
    }
  }

//    Extract HTTP request context

  static extractRequestContext(req) {
    if (!req) return {};

    return {
      http_method: req.method,
      http_url: req.originalUrl || req.url,
      user_ip: req.ip || req.connection?.remoteAddress,
      user_agent: req.get('user-agent'),
      request_id: req.id || req.headers['x-request-id']
    };
  }


    // Extract environment context

  static extractEnvironmentContext() {
    return {
      environment: process.env.NODE_ENV || 'development',
      hostname: require('os').hostname(),
      node_version: process.version,
      platform: process.platform,
      arch: process.arch
    };
  }
}
