const configured = (process.env.CLIENT_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
const origins = configured.length ? configured : ['http://localhost:5173', 'http://localhost:3000'];
module.exports = origins;
