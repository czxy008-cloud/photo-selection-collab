const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  photo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Photo',
    required: true,
  },
  author: {
    type: String,
    required: true,
  },
  authorRole: {
    type: String,
    enum: ['photographer', 'client'],
    default: 'client',
  },
  content: {
    type: String,
    required: true,
  },
  position: {
    x: {
      type: Number,
      required: true,
    },
    y: {
      type: Number,
      required: true,
    },
  },
  isEditingRequest: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Comment', commentSchema);
