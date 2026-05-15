const mongoose = require('mongoose');

const activeQueueSchema = new mongoose.Schema(
  {
    socketId: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    isGuest: {
      type: Boolean,
      required: true,
      default: false,
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'guest'],
      required: true,
    },
    preferredGender: {
      type: String,
      enum: ['male', 'female', 'both'],
      required: true,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

activeQueueSchema.index({ gender: 1, preferredGender: 1, socketId: 1 });

module.exports = mongoose.model('ActiveQueue', activeQueueSchema);
