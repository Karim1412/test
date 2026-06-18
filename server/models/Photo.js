const mongoose = require('mongoose');

const photoSchema = new mongoose.Schema({
  imageData: {
    type: String,
    required: [true, 'بيانات الصورة مطلوبة'],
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
