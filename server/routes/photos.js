const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Photo = require('../models/Photo');
const { uploadLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'photo-' + uniqueSuffix + path.extname(file.originalname || '.jpg'));
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('صيغة الملف غير مدعومة. الرجاء استخدام JPG أو PNG أو WEBP.'), false);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760 },
  fileFilter,
});

router.post(
  '/upload',
  uploadLimiter,
  upload.single('photo'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'الرجاء اختيار صورة للرفع.',
        });
      }

      const photoUrl = '/uploads/' + req.file.filename;
      const deviceInfo = req.body.deviceInfo || '';
      const ipAddress = req.ip || req.connection.remoteAddress || '';

      const photo = await Photo.create({
        photoUrl,
        originalName: req.file.originalname,
        deviceInfo,
        ipAddress,
      });

      res.status(201).json({
        success: true,
        message: 'تم استلام الصورة بنجاح. شكراً لك!',
        photo: {
          id: photo._id,
          uploadedAt: photo.uploadedAt,
        },
      });
    } catch (error) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'حجم الملف كبير جداً. الحد الأقصى هو 10 ميجابايت.',
        });
      }
      res.status(500).json({
        success: false,
        message: 'حدث خطأ أثناء رفع الصورة. الرجاء المحاولة مرة أخرى.',
      });
    }
  }
);

router.get('/', async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { originalName: { $regex: search, $options: 'i' } },
        { deviceInfo: { $regex: search, $options: 'i' } },
      ];
    }

    const total = await Photo.countDocuments(query);
    const photos = await Photo.find(query)
      .sort({ uploadedAt: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      count: photos.length,
      total,
      totalPages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page),
      photos,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء جلب الصور.',
    });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const photo = await Photo.findById(req.params.id);
    if (!photo) {
      return res.status(404).json({
        success: false,
        message: 'الصورة غير موجودة.',
      });
    }

    const filePath = path.join(__dirname, '..', photo.photoUrl);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await Photo.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'تم حذف الصورة بنجاح.',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء حذف الصورة.',
    });
  }
});

router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'حجم الملف كبير جداً. الحد الأقصى هو 10 ميجابايت.',
      });
    }
    return res.status(400).json({
      success: false,
      message: 'حدث خطأ في رفع الملف.',
    });
  }
  if (err.message) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
  next(err);
});

module.exports = router;
