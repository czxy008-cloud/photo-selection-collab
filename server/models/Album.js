const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const albumSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
  },
  photographer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  clientName: {
    type: String,
    required: true,
  },
  clientEmail: {
    type: String,
  },
  accessCode: {
    type: String,
    unique: true,
    required: true,
  },
  password: {
    type: String,
  },
  expiryDate: {
    type: Date,
  },
  photos: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Photo',
    },
  ],
  status: {
    type: String,
    enum: ['active', 'expired', 'completed'],
    default: 'active',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

albumSchema.pre('save', async function (next) {
  if (!this.accessCode) {
    this.accessCode = crypto.randomBytes(8).toString('hex');
  }
  if (this.isModified('password') && this.password) {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }
  next();
});

albumSchema.methods.comparePassword = async function (enteredPassword) {
  if (!this.password) return true;
  return await bcrypt.compare(enteredPassword, this.password);
};

albumSchema.methods.isExpired = function () {
  return this.expiryDate && new Date() > this.expiryDate;
};

module.exports = mongoose.model('Album', albumSchema);
