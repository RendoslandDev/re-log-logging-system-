
/**
 * Generate AI-powered suggestions and fixes for errors
 */
export class AISuggestionGenerator {

  /**
   * Generate comprehensive AI analysis and suggestions
   */
  static async generateSuggestions(errorData, apiKey) {
    try {
      const prompt = this.buildPrompt(errorData);

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey || process.env.ANTHROPIC_API_KEY
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 4000,
          messages: [{ role: "user", content: prompt }]
        })
      });

      if (!response.ok) {
        throw new Error(`AI API error: ${response.status}`);
      }

      const data = await response.json();
      const aiResponse = data.content[0].text;

      // Parse JSON response
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }

      return {
        summary: aiResponse,
        suggestions: [],
        fixes: [],
        confidence: 'low'
      };

    } catch (error) {
      console.error('AI suggestion generation failed:', error);
      return this.generateFallbackSuggestions(errorData);
    }
  }

  /**
   * Build detailed prompt for AI
   */
  static buildPrompt(errorData) {
    const {
      message,
      error_type,
      stack_trace,
      file_path,
      line_number,
      code_snippet,
      metadata
    } = errorData;

    return `You are an expert software debugging assistant. Analyze this error and provide actionable solutions.

ERROR DETAILS:
Type: ${error_type}
Message: ${message}
File: ${file_path}${line_number ? `:${line_number}` : ''}

${stack_trace ? `STACK TRACE:
\`\`\`
${stack_trace.split('\n').slice(0, 10).join('\n')}
\`\`\`
` : ''}

${code_snippet ? `CODE CONTEXT:
\`\`\`javascript
${code_snippet.lines.map(l => `${l.line}: ${l.content}${l.isError ? ' <-- ERROR HERE' : ''}`).join('\n')}
\`\`\`
` : ''}

${metadata ? `ADDITIONAL CONTEXT:
${JSON.stringify(metadata, null, 2)}
` : ''}

Provide analysis in this JSON format:
{
  "root_cause": "Brief explanation of what caused the error",
  "severity": "critical|high|medium|low",
  "category": "type_error|reference_error|null_reference|async_error|database|network|configuration|other",
  "likely_causes": ["List of specific reasons this could happen"],
  "quick_fixes": [
    {
      "title": "Fix title",
      "description": "What to do",
      "code": "Code snippet if applicable",
      "priority": 1
    }
  ],
  "detailed_solution": "Step-by-step guide to fix",
  "prevention": ["How to prevent this in the future"],
  "related_errors": ["Similar errors that might occur"],
  "confidence": "high|medium|low"
}

Be specific and actionable. Focus on the exact code that needs to change.`;
  }

  /**
   * Generate rule-based suggestions when AI is unavailable
   */
  static generateFallbackSuggestions(errorData) {
    const { error_type, message } = errorData;

    const rules = {
      'TypeError': {
        summary: 'Type mismatch or undefined value',
        suggestions: [
          'Check if variables are defined before use',
          'Verify object properties exist before accessing',
          'Add type checking or validation'
        ],
        fixes: [{
          title: 'Add null check',
          description: 'Check if value exists before accessing properties',
          code: 'if (obj && obj.property) { ... }',
          priority: 1
        }]
      },
      'ReferenceError': {
        summary: 'Variable or function not defined',
        suggestions: [
          'Check for typos in variable names',
          'Ensure variable is declared before use',
          'Verify imports are correct'
        ],
        fixes: [{
          title: 'Check variable declaration',
          description: 'Ensure variable is defined in current scope',
          priority: 1
        }]
      },
      'SyntaxError': {
        summary: 'Invalid JavaScript syntax',
        suggestions: [
          'Check for missing brackets or parentheses',
          'Look for unclosed strings or objects',
          'Verify correct use of keywords'
        ]
      }
    };

    const rule = rules[error_type] || {
      summary: 'Error occurred',
      suggestions: ['Review error message and stack trace', 'Check recent code changes'],
      fixes: []
    };

    return {
      ...rule,
      confidence: 'medium',
      category: this.categorizeError(error_type, message)
    };
  }

  /**
   * Categorize error type
   */
  static categorizeError(type, message) {
    const categories = {
      'database': /database|sql|query|connection pool/i,
      'network': /network|fetch|request|timeout|ECONNREFUSED/i,
      'async': /promise|async|await|callback/i,
      'null_reference': /null|undefined|cannot read property/i,
      'type_error': /type|NaN|is not a function/i,
      'configuration': /config|environment|env|missing/i
    };

    for (const [category, pattern] of Object.entries(categories)) {
      if (pattern.test(message) || pattern.test(type)) {
        return category;
      }
    }

    return 'other';
  }
}
