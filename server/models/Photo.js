const mongoose = require('mongoose');

const photoSchema = new mongoose.Schema({
  photoUrl: {
    type: String,
    required: [true, 'رابط الصورة مطلوب'],
  },
  originalName: {
    type: String,
    default: '',
  },
  deviceInfo: {
    type: String,
    default: '',
  },
  ipAddress: {
    type: String,
    default: '',
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
});

photoSchema.index({ uploadedAt: -1 });

module.exports = mongoose.model('Photo', photoSchema);
