const mongoose = require('mongoose');
const env = require('./env');

const connectDB = async (uriOverride) => {
  const uri = uriOverride || env.mongoUri;
  if (!uri) {
    throw new Error('MONGODB_URI is not configured. Please set it in your environment variables.');
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  if (!env.isTest) {
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  }
  return conn;
};

const disconnectDB = async () => {
  await mongoose.connection.close();
};

module.exports = { connectDB, disconnectDB };
