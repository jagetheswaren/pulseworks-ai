const fs = require('fs');
const path = require('path');
const winston = require('winston');

const logsDir = path.resolve(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

const transports = [
  new winston.transports.File({
    filename: path.join(logsDir, 'error.log'),
    level: 'error',
    maxsize: 5 * 1024 * 1024,
    maxFiles: 3,
  }),
  new winston.transports.File({
    filename: path.join(logsDir, 'combined.log'),
    maxsize: 5 * 1024 * 1024,
    maxFiles: 5,
  }),
];

if (process.env.NODE_ENV !== 'test') {
  transports.push(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, action, userId, endpoint }) => {
          const meta = [action && `action=${action}`, userId && `user=${userId}`, endpoint && `endpoint=${endpoint}`]
            .filter(Boolean)
            .join(' ');
          return `${timestamp} [${level}] ${message}${meta ? ` (${meta})` : ''}`;
        })
      ),
    })
  );
}

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: logFormat,
  transports,
});

const logAudit = ({ level = 'info', action, message, userId = null, endpoint = null, entityType = null, entityId = null }) => {
  logger.log({
    level,
    message: message || action,
    action,
    userId: userId ? String(userId) : undefined,
    endpoint: endpoint || undefined,
    entityType: entityType || undefined,
    entityId: entityId ? String(entityId) : undefined,
    timestamp: new Date().toISOString(),
  });
};

module.exports = logger;
module.exports.logAudit = logAudit;
