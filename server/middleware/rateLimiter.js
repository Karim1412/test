const rateLimit = require('express-rate-limit');

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    message: 'لقد تجاوزت الحد المسموح من المحاولات. الرجاء المحاولة بعد 15 دقيقة.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    message: 'لقد تجاوزت الحد المسموح من الطلبات.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { uploadLimiter, generalLimiter };
