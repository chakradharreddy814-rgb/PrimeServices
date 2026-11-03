const multer = require('multer');
const path = require('path');

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const makeName = (file) =>
  Date.now() + '-' + Math.round(Math.random() * 1e9) + path.extname(file.originalname);

const imageFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'));
  }
};

// Public images (completion photos)
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, makeName(file))
  }),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: imageFilter
});

// Provider registration: public photo + private verification document
const providerFiles = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, file.fieldname === 'verificationDoc' ? 'private-uploads/' : 'uploads/');
    },
    filename: (req, file, cb) => cb(null, makeName(file))
  }),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'verificationDoc') {
      const ok = file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf';
      return ok ? cb(null, true) : cb(new Error('Verification document must be an image or PDF'));
    }
    return imageFilter(req, file, cb);
  }
}).fields([
  { name: 'photo', maxCount: 1 },
  { name: 'verificationDoc', maxCount: 1 }
]);

module.exports = upload;
module.exports.providerFiles = providerFiles;