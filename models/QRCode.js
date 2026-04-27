const mongoose = require('mongoose');

const qrCodeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: true,
    maxlength: 2048
  },
  contentType: {
    type: String,
    enum: ['url', 'text', 'email', 'wifi'],
    required: true
  },
  qrData: {
    type: String,
    required: true // Base64 encoded QR code image
  },
  settings: {
    size: {
      type: Number,
      default: 512,
      min: 128,
      max: 1024
    },
    errorCorrection: {
      type: String,
      enum: ['L', 'M', 'Q', 'H'],
      default: 'M'
    },
    foregroundColor: {
      type: String,
      default: '#000000'
    },
    backgroundColor: {
      type: String,
      default: '#FFFFFF'
    },
    hasLogo: {
      type: Boolean,
      default: false
    }
  },
  logoUrl: {
    type: String // URL to logo image if uploaded
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  tags: [{
    type: String,
    trim: true
  }],
  downloadCount: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
qrCodeSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Index for better query performance
qrCodeSchema.index({ userId: 1, createdAt: -1 });
qrCodeSchema.index({ contentType: 1 });
qrCodeSchema.index({ isPublic: 1 });

module.exports = mongoose.model('QRCode', qrCodeSchema);