const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const authRoutes = require('./routes/auth.routes');
const jobRoutes = require('./routes/job.routes');
const uploadRoutes = require('./routes/upload.routes');

const origins = require('./config/origins');
const app = express();
app.disable('x-powered-by');

// Middlewares
app.use(cors({
  origin: origins,
  credentials: true // Crucial for sending/receiving HTTP-Only cookies
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
// Reject cross-origin cookie-auth mutations from untrusted browser origins.
app.use('/api/auth', (req, res, next) => {
  if (req.method === 'POST' && req.get('origin') && !origins.includes(req.get('origin'))) {
    return res.status(403).json({ error: 'Origin not allowed.' });
  }
  next();
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/interviews', require('./routes/interview.routes'));

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Backend is running smoothly' });
});

// Separate database readiness from basic HTTP liveness.
app.get('/health/ready', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try { await require('./config/db').query('SELECT 1'); return res.json({ status: 'ready' }); }
  catch { return res.status(503).json({ status: 'not_ready', database: 'unavailable' }); }
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : err.status === 415 ? 415 : err.name === 'MulterError' || err.status === 400 ? 400 : 500;
  res.status(status).json({ error: status === 413 ? 'PDF exceeds 5 MB.' : status === 415 ? 'Only PDF files are accepted.' : status === 400 ? 'Invalid request.' : 'Unexpected server error.' });
});
module.exports = app;