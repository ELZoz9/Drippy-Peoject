const multer = require('multer');
const path = require('path');
const fs = require('fs');

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

const productsRoot = path.join(__dirname, '..', '..', 'uploads', 'products');
const categoriesRoot = path.join(__dirname, '..', '..', 'uploads', 'categories');

ensureDir(productsRoot);
ensureDir(categoriesRoot);

function makeStorage(destinationPath) {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, destinationPath);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '');
      const safeName = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, `${safeName}${ext}`);
    },
  });
}

const fileFilter = (req, file, cb) => {
  if (file.mimetype && file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'));
  }
};

const productImagesUpload = multer({
  storage: makeStorage(productsRoot),
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 10,
  },
});

const categoryImageUpload = multer({
  storage: makeStorage(categoriesRoot),
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
});

const bannersRoot = path.join(__dirname, '..', '..', 'uploads', 'banners');
ensureDir(bannersRoot);

const bannerMediaUpload = multer({
  storage: makeStorage(bannersRoot),
  fileFilter: (req, file, cb) => {
    const mime = file.mimetype || '';
    const isImage = mime.startsWith('image/');
    const isVideo = mime.startsWith('video/');

    if (isImage || isVideo) {
      cb(null, true);
    } else {
      cb(new Error('Only image or video files are allowed'));
    }
  },
  limits: {
    fileSize: 40 * 1024 * 1024,
    files: 1,
  },
});

module.exports = {
  productImagesUpload,
  categoryImageUpload,
  bannerMediaUpload,
};