const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const authMiddleware = require('../middleware/auth.middleware');
const {
  normalizePublicImageUrl,
  runTryOnWorkflow,
} = require('../services/vfr.service');

const uploadDir = path.join(__dirname, '..', '..', 'uploads', 'vfr-inputs');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext)
      ? ext
      : '.jpg';

    cb(null, `body-${req.user.id}-${Date.now()}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 15 * 1024 * 1024,
  },
});

router.post(
  '/try-on',
  authMiddleware,
  upload.single('bodyPhoto'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Body photo is required',
        });
      }

      const topImageUrl = (req.body.topImageUrl || '').toString().trim();
      const bottomImageUrl = (req.body.bottomImageUrl || '').toString().trim();
      const onePieceImageUrl = (req.body.onePieceImageUrl || '')
        .toString()
        .trim();

      if (!topImageUrl && !bottomImageUrl && !onePieceImageUrl) {
        return res.status(400).json({
          success: false,
          message: 'At least one garment image URL is required',
        });
      }

      const localBodyPhotoUrl = `/uploads/vfr-inputs/${req.file.filename}`;
      const publicBodyPhotoUrl = normalizePublicImageUrl(localBodyPhotoUrl);

      const workflowResult = await runTryOnWorkflow({
        bodyImageUrl: publicBodyPhotoUrl,
        topImageUrl,
        bottomImageUrl,
        onePieceImageUrl,
      });

      return res.json({
        success: true,
        message: 'Try-on completed successfully',
        resultImageUrl: workflowResult.resultImageUrl,
        usedBackgroundRemoval: workflowResult.usedBackgroundRemoval,
        fallbackToOriginal: workflowResult.fallbackToOriginal,
        input: {
          bodyImageUrl: publicBodyPhotoUrl,
          topImageUrl: normalizePublicImageUrl(topImageUrl),
          bottomImageUrl: normalizePublicImageUrl(bottomImageUrl),
          onePieceImageUrl: normalizePublicImageUrl(onePieceImageUrl),
        },
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message || 'Try-on failed',
        error: error.message,
      });
    }
  }
);

module.exports = router;
