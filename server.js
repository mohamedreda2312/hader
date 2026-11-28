require('dotenv').config();

const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');

const eventsRouter = require('./routes/events');
const adminRouter = require('./routes/admin');
const { isAuthenticatedAdmin } = require('./middleware/auth');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// Health check endpoint
app.get('/api/health', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'ok' : 'degraded',
    database: dbReady ? 'connected' : 'disconnected'
  });
});

// API routes
app.use('/api/events', eventsRouter);
app.use('/api/admin', adminRouter);

// Server-side guard for admin dashboard HTML before static serving
app.get(['/admin', '/admin.html'], (req, res) => {
  if (!isAuthenticatedAdmin(req)) {
    return res.redirect('/admin-login.html');
  }
  return res.sendFile(path.join(PUBLIC_DIR, 'admin.html'));
});

app.get('/admin/login', (req, res) => {
  return res.redirect('/admin-login.html');
});

// Serve static frontend files
app.use(express.static(PUBLIC_DIR));

// API 404 handler
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'المسار غير موجود.' });
});

// Global error handler
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'صيغة JSON غير صالحة.' });
  }
  console.error('Unhandled error:', err && err.message ? err.message : err);
  return res.status(500).json({ error: 'حدث خطأ داخلي في السيرفر.' });
});

async function startServer() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('Missing MONGODB_URI environment variable.');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB successfully.');

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Hader server is running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

startServer();
