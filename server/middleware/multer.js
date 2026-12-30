const multer = require('multer');
module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 3, fieldSize: 1024 },
  fileFilter(req, file, cb) {
    if (file.mimetype !== 'application/pdf') return cb(Object.assign(new Error('Only PDF files accepted'), { status: 415 }));
    cb(null, true);
  }
});
