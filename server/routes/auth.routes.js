const router = require('express').Router();
const auth = require('../controllers/auth.controller');
const requireAuth = require('../middleware/requireAuth');

router.post('/signup', auth.signup);
router.post('/login', auth.login);
router.post('/refresh', auth.refreshToken);
router.get('/me', requireAuth, auth.me);
router.post('/logout', auth.logout);
router.post('/demo-login', (req,res) => res.status(403).json({ error: 'Shared demo login is disabled. Create an individual account.' }));
module.exports = router;
