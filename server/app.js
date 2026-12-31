const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const authRoutes = require('./routes/auth.routes');
const jobRoutes = require('./routes/job.routes');
const uploadRoutes = require('./routes/upload.routes');

const origins = require('./config/origins');
const app = express();
app.disable('x-powered-by');
app.use((req,res,next)=>{
  res.set('X-Content-Type-Options','nosniff');
  res.set('X-Frame-Options','DENY');
  res.set('Referrer-Policy','strict-origin-when-cross-origin');
  next();
});
app.use('/api',(req,res,next)=>{res.set('Cache-Control','no-store');next();});

// Middlewares
app.use(cors({
  origin: origins,
  credentials: true // Crucial for sending/receiving HTTP-Only cookies
}));
// Reject cross-origin cookie-auth mutations from untrusted browser origins.
app.use('/api/auth', (req, res, next) => {
  if (req.method === 'POST' && req.get('origin') && !origins.includes(req.get('origin'))) {
    return res.status(403).json({ error: 'Origin not allowed.' });
  }
  next();
});
app.use(express.json({limit:'32kb'}));
app.use(express.urlencoded({extended:false,limit:'32kb',parameterLimit:30}));
app.use(cookieParser());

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
  const status = err.code === 'LIMIT_FILE_SIZE' || err.status===413 ? 413 : err.status === 415 ? 415 : err.name === 'MulterError' || err.status === 400 ? 400 : 500;
  res.status(status).json({ error: status === 413 ? err.code==='LIMIT_FILE_SIZE'?'PDF exceeds 5 MB.':'Request body is too large.' : status === 415 ? 'Only PDF files are accepted.' : status === 400 ? 'Invalid request.' : 'Unexpected server error.' });
});
module.exports = app;