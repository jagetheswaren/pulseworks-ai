const mongoose = require('mongoose');
const env = require('./env');
const logger = require('../utils/logger');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.mongoUri);
    logger.info('MongoDB connected', {
      action: 'db_connect',
      host: conn.connection.host,
      db: conn.connection.name,
    });
    return conn;
  } catch (error) {
    logger.error('MongoDB connection failed', {
      action: 'db_connect_error',
      message: error.message,
    });
    throw error;
  }
};

module.exports = connectDB;
