const mongoose = require('mongoose');
const { env } = require('./index');

const connectDatabase = async () => {
  if (!env.MONGO_URI) {
    throw new Error('MONGO_URI is required in environment variables.');
  }

  const options = {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  };

  try {
    await mongoose.connect(env.MONGO_URI, options);
    console.log('MongoDB connected');
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }
};

module.exports = { connectDatabase };
