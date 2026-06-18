const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const { generalLimiter } = require('./middleware/rateLimiter');
const photoRoutes = require('./routes/photos');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const app = express();

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/hijab-platform';

app.set('trust proxy', 1);

process.on('SIGTERM', () => process.exit(0));

app.use(generalLimiter);

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'DELETE', 'PUT'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use(express.static(path.join(__dirname, '..', 'client')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'client', 'index.html'));
});

app.get('/admin', (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).send('غير موجود');
  }
  res.sendFile(path.join(__dirname, '..', 'client', 'admin.html'));
});

app.use('/api/photos', photoRoutes);

app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err);
  res.status(500).json({
    success: false,
    message: 'حدث خطأ داخلي في الخادم.',
  });
});

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log('✓ تم الاتصال بقاعدة البيانات بنجاح');
    app.listen(PORT, () => {
      console.log(`✓ الخادم يعمل على المنفذ ${PORT}`);
      console.log(`✓ رابط الموقع: http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('✗ فشل الاتصال بقاعدة البيانات:', err.message);
    process.exit(1);
  });

module.exports = app;
