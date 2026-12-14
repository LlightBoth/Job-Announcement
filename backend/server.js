require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const { checkDatabase, pool } = require('./services/db.service');

const authRoutes = require('./routes/auth.routes');
const jobsRoutes = require('./routes/jobs.routes');
const categoriesRoutes = require('./routes/categories.routes');
const companiesRoutes = require('./routes/companies.routes');
const usersRoutes = require('./routes/users.routes');
const applicationsRoutes = require('./routes/applications.routes');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5500,http://127.0.0.1:5500,http://localhost:5501,http://127.0.0.1:5501,http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000')
  .split(',').map(origin => origin.trim()).filter(Boolean);

app.disable('x-powered-by');
if (isProduction) app.set('trust proxy', 1);

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false, // Frontend may be hosted separately.
}));
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS.'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(morgan(isProduction ? 'combined' : 'dev'));

app.get('/api/health', async (req, res, next) => {
  try {
    await checkDatabase();
    res.status(200).json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/companies', companiesRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/applications', applicationsRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ message: `API route not found: ${req.method} ${req.originalUrl}` });
});

// Optional frontend hosting for a single-container deployment.
const frontendDir = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendDir));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = Number(err.status || (err.message === 'Origin is not allowed by CORS.' ? 403 : 500));
  if (status >= 500) console.error('[Server Error]', err);
  else console.warn(`[Request Error ${status}]`, err.message);
  res.status(status).json({
    message: status < 500 ? err.message : 'Internal Server Error',
    ...(process.env.NODE_ENV !== 'production' && status >= 500 ? { detail: err.message } : {}),
  });
});

let server;
async function start() {
  await checkDatabase();
  server = app.listen(PORT, () => {
    console.log(`API listening on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
  });
}
async function shutdown(signal) {
  console.log(`${signal} received. Closing server...`);
  if (server) await new Promise(resolve => server.close(resolve));
  await pool.end();
  process.exit(0);
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start().catch(async error => {
  console.error('Unable to start server:', error.message);
  await pool.end();
  process.exit(1);
});

module.exports = app;
