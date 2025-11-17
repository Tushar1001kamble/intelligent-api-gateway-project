const winston = require('winston');
const { RequestLog, ApiKey } = require('../models');

/**
 * Request logging middleware
 * Logs all incoming requests with timing information and stores in database
 */
const requestLogger = (req, res, next) => {
  const startTime = Date.now();
  
  // Extract additional metadata
  const requestInfo = {
    method: req.method,
    url: req.url,
    originalUrl: req.originalUrl,
    path: req.path,
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.get('User-Agent'),
    referer: req.get('Referer'),
    contentType: req.get('Content-Type'),
    contentLength: req.get('Content-Length'),
    host: req.get('Host'),
    origin: req.get('Origin'),
    timestamp: new Date().toISOString(),
    requestId: generateRequestId(),
    query: req.query,
    params: req.params
  };

  // Add request ID to request object for correlation
  req.requestId = requestInfo.requestId;
  req.startTime = startTime;

  // Capture request body for logging (if not too large)
  let requestBody = null;
  if (req.body && Object.keys(req.body).length > 0) {
    const bodyString = JSON.stringify(req.body);
    // Only store request body if it's reasonable size (< 10KB)
    if (bodyString.length < 10240) {
      requestBody = bodyString;
    } else {
      requestBody = '[Request body too large to log]';
    }
  }

  if (global.logger) {
    global.logger.info('Request started', {
      ...requestInfo,
      hasBody: !!requestBody
    });
  }

  // Override res.end to capture response information and log to database
  const originalEnd = res.end;
  res.end = function(chunk, encoding) {
    const endTime = Date.now();
    const duration = endTime - startTime;

    // Capture response body for logging (if not too large)
    let responseBody = null;
    if (chunk) {
      const chunkString = chunk.toString();
      // Only store response body if it's reasonable size (< 10KB)
      if (chunkString.length < 10240) {
        responseBody = chunkString;
      } else {
        responseBody = '[Response body too large to log]';
      }
    }

    // Log response information
    const responseInfo = {
      ...requestInfo,
      statusCode: res.statusCode,
      statusMessage: res.statusMessage,
      duration: `${duration}ms`,
      durationMs: duration,
      responseContentLength: res.get('Content-Length') || (chunk ? chunk.length : 0),
      responseContentType: res.get('Content-Type'),
      hasResponseBody: !!responseBody
    };

    if (global.logger) {
      if (res.statusCode >= 400) {
        global.logger.warn('Request completed with error', responseInfo);
      } else {
        global.logger.info('Request completed', responseInfo);
      }
    }

    // Store request log in database (async, don't block response)
    storeRequestLog({
      method: req.method,
      endpoint: req.originalUrl || req.url,
      status: res.statusCode,
      latency_ms: duration,
      timestamp: new Date(startTime),
      request_body: requestBody,
      response_body: responseBody,
      api_key: req.apiKey, // This will be set by auth middleware if present
      metadata: {
        ip: requestInfo.ip,
        userAgent: requestInfo.userAgent,
        referer: requestInfo.referer,
        contentType: requestInfo.contentType,
        host: requestInfo.host,
        origin: requestInfo.origin,
        requestId: requestInfo.requestId
      }
    }).catch(error => {
      if (global.logger) {
        global.logger.error('Failed to store request log:', error);
      }
    });

    // Call original end method
    originalEnd.call(this, chunk, encoding);
  };

  next();
};

/**
 * Store request log in database
 */
async function storeRequestLog(logData) {
  try {
    // Skip logging for health check and other system endpoints
    if (logData.endpoint === '/health' || 
        logData.endpoint.startsWith('/favicon') ||
        logData.endpoint.startsWith('/static')) {
      return;
    }

    let apiKeyId = null;
    
    // Try to find API key if provided
    if (logData.api_key) {
      const apiKey = await ApiKey.findOne({
        where: { api_key: logData.api_key },
        attributes: ['id']
      });
      if (apiKey) {
        apiKeyId = apiKey.id;
      }
    }

    // Create request log entry
    await RequestLog.create({
      api_key_id: apiKeyId,
      method: logData.method,
      endpoint: logData.endpoint,
      status: logData.status,
      latency_ms: logData.latency_ms,
      timestamp: logData.timestamp,
      request_body: logData.request_body,
      response_body: logData.response_body
    });

  } catch (error) {
    // Don't throw error to avoid breaking the request flow
    if (global.logger) {
      global.logger.error('Error storing request log:', error);
    }
  }
}

/**
 * Middleware to extract API key from request headers
 */
const extractApiKey = (req, res, next) => {
  // Try to extract API key from various sources
  const apiKey = req.headers['x-api-key'] || 
                 req.headers['authorization']?.replace('Bearer ', '') ||
                 req.query.api_key;
  
  if (apiKey) {
    req.apiKey = apiKey;
  }
  
  next();
};

/**
 * Generate a unique request ID for correlation
 */
function generateRequestId() {
  return Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
}

module.exports = {
  requestLogger,
  extractApiKey,
  storeRequestLog
};