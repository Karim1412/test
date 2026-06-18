const express = require('express');
const Photo = require('../models/Photo');
const { uploadLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.post(
  '/upload',
  uploadLimiter,
  async (req, res) => {
    try {
      const { imageData, deviceInfo } = req.body;

      if (!imageData) {
        return res.status(400).json({
          success: false,
          message: 'بيانات الصورة مطلوبة.',
        });
      }

      const ipAddress = req.ip || req.connection.remoteAddress || '';

      const photo = await Photo.create({
        imageData,
        deviceInfo: deviceInfo || '',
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

module.exports = router;
