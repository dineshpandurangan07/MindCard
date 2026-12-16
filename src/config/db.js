const mongoose = require('mongoose');

let cached = global.__mindcareMongoose;
if (!cached) {
  cached = global.__mindcareMongoose = { conn: null, promise: null };
}

async function connectDB(uri) {
  if (!uri) {
    const err = new Error('MONGODB_URI is required to connect to MongoDB.');
    err.code = 'MISSING_MONGODB_URI';
    throw err;
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (mongoose.connection.readyState === 0) {
    cached.conn = null;
    cached.promise = null;
  }

  if (!cached.promise) {
    mongoose.set('strictQuery', true);
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10000
      })
      .then((mongooseInstance) => mongooseInstance)
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

function getDbStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };
  const state = mongoose.connection.readyState;
  return {
    readyState: state,
    status: states[state] || 'unknown'
  };
}

module.exports = { connectDB, getDbStatus };
