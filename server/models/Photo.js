const mongoose = require('mongoose');

const photoSchema = new mongoose.Schema({
  album: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Album',
    required: true,
  },
  originalFilename: {
    type: String,
    required: true,
  },
  originalPath: {
    type: String,
    required: true,
  },
  thumbnailPath: {
    type: String,
    required: true,
  },
  previewPath: {
    type: String,
    required: true,
  },
  originalSize: {
    type: Number,
  },
  width: {
    type: Number,
  },
  height: {
    type: Number,
  },
  mimeType: {
    type: String,
  },
  status: {
    type: String,
    enum: ['unselected', 'selected', 'rejected', 'needs-editing'],
    default: 'unselected',
  },
  comments: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Comment',
    },
  ],
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Photo', photoSchema);
