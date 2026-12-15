const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

// Ensure local uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const err = new Error('Only JPEG, PNG, and WebP images are allowed');
    err.statusCode = 400;
    cb(err, false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
  },
});

/**
 * Uploads the image buffer to Cloudinary if configured, otherwise writes it to local /uploads.
 * Returns the public URL or relative path (/uploads/...).
 */
const persistUploadedPhoto = async (file) => {
  if (!file) return '';

  if (isCloudinaryConfigured()) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'bengaluru-civic-connect',
          resource_type: 'image',
        },
        (error, result) => {
          if (error) return reject(error);
          resolve(result.secure_url);
        }
      );
      stream.end(file.buffer);
    });
  }

  const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
  const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
  const filename = `complaint-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`;
  const targetPath = path.join(UPLOADS_DIR, filename);

  await fs.promises.writeFile(targetPath, file.buffer);
  return `/uploads/${filename}`;
};

module.exports = {
  upload,
  persistUploadedPhoto,
};

