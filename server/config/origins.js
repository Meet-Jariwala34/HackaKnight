const configured = (process.env.CLIENT_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
// Exact known production frontend; no wildcard credentialed CORS.
const origins = [...new Set(['https://hacka-knight-six.vercel.app', ...configured,
  ...(process.env.NODE_ENV !== 'production' ? ['http://localhost:5173', 'http://localhost:3000'] : [])
])];
module.exports = origins;
