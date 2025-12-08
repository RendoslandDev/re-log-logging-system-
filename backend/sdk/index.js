

// export default function createLogger({ endpoint, apiKey, appName }) {
//   if (!endpoint) throw new Error('endpoint required');

//   async function send(payload) {
//     try {
//       await fetch(`${endpoint}/logs`, {
//         method: 'POST',
//         headers: {
//           'content-type': 'application/json',
//           ...(apiKey ? { 'x-api-key': apiKey } : {})
//         },
//         body: JSON.stringify(payload),
//         keepalive: true
//       });
//     } catch (err) {
//       // never throw from logger
//       console.error('logger send failed', err?.message || err);
//     }
//   }

//   return {
//     captureException: (err, metadata = {}) => {
//       send({
//         level: 'error',
//         message: err && err.message ? err.message : String(err),
//         stack: err && err.stack ? err.stack : '',
//         metadata: { appName, ...metadata }
//       });
//     },

//     captureMessage: (msg, metadata = {}) => {
//       send({
//         level: 'info',
//         message: String(msg),
//         stack: '',
//         metadata: { appName, ...metadata }
//       });
//     },

//     expressMiddleware: () => (err, req, res, next) => {
//       // attach request info
//       const meta = { url: req.url, method: req.method, headers: req.headers, body: req.body };
//       send({ level: 'error', message: err.message, stack: err.stack, metadata: meta });
//       next(err);
//     },

//     // register global handlers
//     installProcessHandlers: () => {
//       process.on('uncaughtException', (err) => {
//         send({ level: 'fatal', message: err.message, stack: err.stack, metadata: { appName, pid: process.pid } });
//         // optional: short delay then exit if you want
//         setTimeout(() => process.exit(1), 2000);
//       });
//       process.on('unhandledRejection', (reason) => {
//         send({ level: 'error', message: (reason && reason.message) || String(reason), stack: reason?.stack || '' , metadata: { appName }});
//       });
//     }
//   };
// }


// ----------------------------------------------------------------------

import fetch from 'node-fetch';
import os from 'os';


//   Main ErrorTracker SDK Class
//   Usage:
//     const tracker = new ErrorTracker({ apiKey: 'your-key', endpoint: 'http://...' });
//     tracker.captureError(error);

export class ErrorTracker {
  constructor(options = {}) {
    this.config = {
      apiKey: options.apiKey || process.env.ERROR_TRACKER_API_KEY,
      endpoint: options.endpoint || process.env.ERROR_TRACKER_ENDPOINT || 'http://localhost:3000',
      environment: options.environment || process.env.NODE_ENV || 'development',
      source: options.source || options.serviceName || 'nodejs-app',
      enabled: options.enabled !== false,
      captureUncaught: options.captureUncaught !== false,
      captureUnhandled: options.captureUnhandled !== false,
      beforeSend: options.beforeSend || null,
      tags: options.tags || [],
      metadata: options.metadata || {},
      timeout: options.timeout || 5000
    };

    if (!this.config.apiKey) {
      console.warn('ErrorTracker: No API key provided. Tracking disabled.');
      this.config.enabled = false;
    }

    // Auto-capture uncaught exceptions and unhandled rejections
    if (this.config.enabled) {
      if (this.config.captureUncaught) {
        this.setupUncaughtExceptionHandler();
      }
      if (this.config.captureUnhandled) {
        this.setupUnhandledRejectionHandler();
      }
    }
  }


    // Capture an error
  async captureError(error, context = {}) {
    if (!this.config.enabled) return null;

    try {
      const payload = await this.buildPayload('error', error.message, {
        error,
        ...context
      });

      return await this.send(payload);
    } catch (err) {
      console.error('ErrorTracker: Failed to capture error', err);
      return null;
    }
  }


    // Log a message (info, warn, debug)

  async log(level, message, context = {}) {
    if (!this.config.enabled) return null;

    try {
      const payload = await this.buildPayload(level, message, context);
      return await this.send(payload);
    } catch (err) {
      console.error('ErrorTracker: Failed to log message', err);
      return null;
    }
  }

//   Convenience methods

  info(message, context) {
    return this.log('info', message, context);
  }

  warn(message, context) {
    return this.log('warn', message, context);
  }

  debug(message, context) {
    return this.log('debug', message, context);
  }

  fatal(error, context) {
    return this.captureError(error, { ...context, level: 'fatal' });
  }

//    Express.js middleware

  middleware() {
    return (err, req, res, next) => {
      // Capture error with request context
      this.captureError(err, {
        request: {
          http_method: req.method,
          http_url: req.originalUrl,
          user_ip: req.ip,
          user_agent: req.get('user-agent'),
          request_id: req.id,
          http_status: res.statusCode
        },
        user_id: req.user?.id || req.session?.userId
      });

      next(err);
    };
  }

//    Build payload for API
  async buildPayload(level, message, context = {}) {
    const payload = {
      level: context.level || level,
      message,
      source: context.source || this.config.source,
      environment: context.environment || this.config.environment,
      timestamp: new Date().toISOString(),
      tags: [...this.config.tags, ...(context.tags || [])],
      metadata: {
        ...this.config.metadata,
        ...context.metadata,
        hostname: os.hostname(),
        platform: process.platform,
        node_version: process.version,
        pid: process.pid,
        memory_usage: process.memoryUsage(),
        uptime: process.uptime()
      }
    };

    // Add error details if present
    if (context.error) {
      const error = context.error;
      payload.error = {
        name: error.name,
        message: error.message,
        code: error.code,
        stack: error.stack
      };
      payload.stack = error.stack;
    }

    // Add request context if present
    if (context.request) {
      payload.request = context.request;
    }

    // Add user context
    if (context.user_id) {
      payload.user_id = context.user_id;
    }

    // Call beforeSend hook
    if (this.config.beforeSend) {
      const modified = await this.config.beforeSend(payload);
      if (modified === false) {
        return null; // Don't send
      }
      if (modified) {
        return modified;
      }
    }

    return payload;
  }


    // Send payload to API

  async send(payload) {
    if (!payload) return null;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

      const response = await fetch(`${this.config.endpoint}/api/logs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.apiKey}`
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`API returned ${response.status}`);
      }

      return await response.json();
    } catch (err) {
      if (err.name === 'AbortError') {
        console.error('ErrorTracker: Request timeout');
      } else {
        console.error('ErrorTracker: Failed to send log', err.message);
      }
      return null;
    }
  }


    // Setup uncaught exception handler

  setupUncaughtExceptionHandler() {
    process.on('uncaughtException', (error) => {
      console.error('Uncaught Exception:', error);

      this.captureError(error, {
        level: 'fatal',
        tags: ['uncaught-exception']
      }).then(() => {
        // Give time to send before exiting
        setTimeout(() => {
          process.exit(1);
        }, 1000);
      });
    });
  }


    // Setup unhandled rejection handler

  setupUnhandledRejectionHandler() {
    process.on('unhandledRejection', (reason, promise) => {
      console.error('Unhandled Rejection:', reason);

      const error = reason instanceof Error ? reason : new Error(String(reason));

      this.captureError(error, {
        level: 'error',
        tags: ['unhandled-rejection'],
        metadata: { promise: promise.toString() }
      });
    });
  }


    // Wrap async function to auto-capture errors

  wrapAsync(fn, context = {}) {
    return async (...args) => {
      try {
        return await fn(...args);
      } catch (error) {
        await this.captureError(error, context);
        throw error;
      }
    };
  }


    // Create a child tracker with additional context
  child(context = {}) {
    return new ErrorTracker({
      ...this.config,
      source: context.source || this.config.source,
      tags: [...this.config.tags, ...(context.tags || [])],
      metadata: { ...this.config.metadata, ...context.metadata }
    });
  }
}
