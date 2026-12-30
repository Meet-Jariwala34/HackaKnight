const express = require('express');
const router = express.Router();
const upload = require('../middleware/multer');
const uploadController = require('../controllers/upload.controller');

const requireAuth = require('../middleware/requireAuth');
router.post('/', requireAuth, upload.single('resume'), uploadController.uploadResume);

module.exports = router;