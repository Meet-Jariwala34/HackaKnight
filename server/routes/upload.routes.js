const router = require('express').Router();
const upload = require('../middleware/multer');
const controller = require('../controllers/upload.controller');
const requireAuth = require('../middleware/requireAuth');
router.get('/history', requireAuth, controller.history);
router.post('/', requireAuth, upload.single('resume'), controller.uploadResume);
module.exports = router;
