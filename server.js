require('dotenv').config();
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');

const { initDatabase, getStorageMode } = require('./src/db');
const { attachUser } = require('./src/middleware/authMiddleware');
const authRoutes = require('./src/routes/authRoutes');
const noticeRoutes = require('./src/routes/noticeRoutes');
const campusRoutes = require('./src/routes/campusRoutes');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(attachUser);

// Static files & uploads
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    college: 'MGM College of Engineering, Nanded',
    storageMode: getStorageMode(),
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/notices', noticeRoutes);
app.use('/api', campusRoutes);

// Multer & API error handler
app.use((err, req, res, next) => {
  console.error('Server Error:', err.message);
  if (req.path.startsWith('/api')) {
    return res.status(err.status || 400).json({ error: err.message || 'Request failed.' });
  }
  return res.status(500).send('Internal Server Error');
});

async function startServer() {
  const { mode } = await initDatabase();
  app.listen(PORT, () => {
    console.log('=======================================================');
    console.log('  MGMCEN Digital Notice Board - Full Stack Server');
    console.log(`  URL          : http://localhost:${PORT}`);
    console.log(`  Storage Mode : ${mode.toUpperCase()}`);
    console.log('=======================================================');
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
