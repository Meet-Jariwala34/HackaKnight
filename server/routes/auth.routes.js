const router = require('express').Router();
const auth = require('../controllers/auth.controller');
const requireAuth = require('../middleware/requireAuth');

const {rateLimit,concurrencyGate,emailKey}=require('../middleware/limits');
const bcryptGate=concurrencyGate(6);
const loginLimit=rateLimit({limit:10,windowMs:5*60*1000},emailKey);
const signupLimit=rateLimit({limit:5,windowMs:5*60*1000},emailKey);
router.post('/signup',signupLimit,bcryptGate,auth.signup);
router.post('/login',loginLimit,bcryptGate,auth.login);
router.post('/refresh', auth.refreshToken);
router.get('/me', requireAuth, auth.me);
router.post('/logout', auth.logout);
router.post('/demo-login', (req,res) => res.status(403).json({ error: 'Shared demo login is disabled. Create an individual account.' }));
module.exports = router;
