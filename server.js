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
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    college: 'MGM College of Engineering, Nanded',
    storageMode: getStorageMode(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/notices', noticeRoutes);
app.use('/api', campusRoutes);

initDatabase()
  .then(({ mode }) => {
    app.listen(PORT, () => {
      console.log('==============================================');
      console.log('  MGMCEN Digital Notice Board');
      console.log(`  URL          : http://localhost:${PORT}`);
      console.log(`  Storage Mode : ${mode.toUpperCase()}`);
      console.log('==============================================');
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
