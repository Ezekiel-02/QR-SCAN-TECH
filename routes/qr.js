const express = require('express');
const QRCode = require('qrcode');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { body, validationResult } = require('express-validator');
const QRCodeModel = require('../models/QRCode');
const { auth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Configure multer for logo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/logos');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|svg/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'));
    }
  }
});

// Generate QR code
router.post('/generate', optionalAuth, upload.single('logo'), [
  body('content').notEmpty().withMessage('Content is required'),
  body('contentType').isIn(['url', 'text', 'email', 'wifi']).withMessage('Invalid content type'),
  body('size').optional().isInt({ min: 128, max: 1024 }).withMessage('Size must be between 128 and 1024'),
  body('errorCorrection').optional().isIn(['L', 'M', 'Q', 'H']).withMessage('Invalid error correction level'),
  body('foregroundColor').optional().matches(/^#[0-9A-F]{6}$/i).withMessage('Invalid foreground color'),
  body('backgroundColor').optional().matches(/^#[0-9A-F]{6}$/i).withMessage('Invalid background color'),
  body('isPublic').optional().isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      content,
      contentType,
      size = 512,
      errorCorrection = 'M',
      foregroundColor = '#000000',
      backgroundColor = '#FFFFFF',
      isPublic = false,
      tags = []
    } = req.body;

    // Process content based on type
    let processedContent = content;
    if (contentType === 'email') {
      const { to, subject, body } = JSON.parse(content);
      processedContent = `mailto:${to}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}${body ? `${subject ? '&' : '?'}body=${encodeURIComponent(body)}` : ''}`;
    } else if (contentType === 'wifi') {
      const { ssid, password, security } = JSON.parse(content);
      processedContent = `WIFI:T:${security};S:${ssid};P:${password};;`;
    }

    // Generate QR code options
    const qrOptions = {
      width: parseInt(size),
      color: {
        dark: foregroundColor,
        light: backgroundColor
      },
      errorCorrectionLevel: errorCorrection
    };

    // Generate QR code as data URL
    const qrDataUrl = await QRCode.toDataURL(processedContent, qrOptions);

    // If user is authenticated, save to database
    let savedQR = null;
    if (req.user) {
      const qrDoc = new QRCodeModel({
        userId: req.user._id,
        content: processedContent,
        contentType,
        qrData: qrDataUrl,
        settings: {
          size: parseInt(size),
          errorCorrection,
          foregroundColor,
          backgroundColor,
          hasLogo: !!req.file
        },
        logoUrl: req.file ? `/uploads/logos/${req.file.filename}` : null,
        isPublic: isPublic === 'true' || isPublic === true,
        tags: Array.isArray(tags) ? tags : tags.split(',').map(tag => tag.trim()).filter(tag => tag)
      });

      savedQR = await qrDoc.save();
    }

    res.json({
      success: true,
      qrCode: qrDataUrl,
      id: savedQR?._id,
      metadata: {
        contentType,
        size: parseInt(size),
        errorCorrection,
        hasLogo: !!req.file,
        isPublic: isPublic === 'true' || isPublic === true,
        created: savedQR?.createdAt
      }
    });
  } catch (error) {
    console.error('QR generation error:', error);
    res.status(500).json({ error: 'Failed to generate QR code' });
  }
});

// Get user's QR codes
router.get('/my-codes', auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const query = { userId: req.user._id };
    if (req.query.type) {
      query.contentType = req.query.type;
    }
    if (req.query.search) {
      query.content = { $regex: req.query.search, $options: 'i' };
    }

    const qrCodes = await QRCodeModel.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-qrData'); // Exclude large data URL

    const total = await QRCodeModel.countDocuments(query);

    res.json({
      qrCodes,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Fetch QR codes error:', error);
    res.status(500).json({ error: 'Failed to fetch QR codes' });
  }
});

// Get specific QR code
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const qrCode = await QRCodeModel.findById(req.params.id);

    if (!qrCode) {
      return res.status(404).json({ error: 'QR code not found' });
    }

    // Check if user can access this QR code
    if (!qrCode.isPublic && (!req.user || qrCode.userId.toString() !== req.user._id.toString())) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Increment download count if this is a download request
    if (req.query.download === 'true') {
      qrCode.downloadCount += 1;
      await qrCode.save();
    }

    res.json({
      qrCode: {
        ...qrCode.toObject(),
        canEdit: req.user && qrCode.userId.toString() === req.user._id.toString()
      }
    });
  } catch (error) {
    console.error('Fetch QR code error:', error);
    res.status(500).json({ error: 'Failed to fetch QR code' });
  }
});

// Update QR code
router.put('/:id', auth, [
  body('isPublic').optional().isBoolean(),
  body('tags').optional().isArray()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const qrCode = await QRCodeModel.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!qrCode) {
      return res.status(404).json({ error: 'QR code not found or access denied' });
    }

    const { isPublic, tags } = req.body;

    if (isPublic !== undefined) qrCode.isPublic = isPublic;
    if (tags !== undefined) qrCode.tags = tags;

    await qrCode.save();

    res.json({
      message: 'QR code updated successfully',
      qrCode
    });
  } catch (error) {
    console.error('Update QR code error:', error);
    res.status(500).json({ error: 'Failed to update QR code' });
  }
});

// Delete QR code
router.delete('/:id', auth, async (req, res) => {
  try {
    const qrCode = await QRCodeModel.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!qrCode) {
      return res.status(404).json({ error: 'QR code not found or access denied' });
    }

    // Delete associated logo file if exists
    if (qrCode.logoUrl) {
      const logoPath = path.join(__dirname, '..', qrCode.logoUrl);
      if (fs.existsSync(logoPath)) {
        fs.unlinkSync(logoPath);
      }
    }

    res.json({ message: 'QR code deleted successfully' });
  } catch (error) {
    console.error('Delete QR code error:', error);
    res.status(500).json({ error: 'Failed to delete QR code' });
  }
});

// Get public QR codes
router.get('/public/list', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const qrCodes = await QRCodeModel.find({ isPublic: true })
      .populate('userId', 'username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-qrData -content'); // Exclude sensitive data

    const total = await QRCodeModel.countDocuments({ isPublic: true });

    res.json({
      qrCodes,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Fetch public QR codes error:', error);
    res.status(500).json({ error: 'Failed to fetch public QR codes' });
  }
});

module.exports = router;