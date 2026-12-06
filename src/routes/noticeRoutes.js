const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { db } = require('../db');
const { requireAuth, requireStaff } = require('../middleware/authMiddleware');

const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}_${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.png', '.jpg', '.jpeg', '.doc', '.docx', '.txt'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext)) {
      return cb(new Error('Only PDF, image, DOC, or TXT attachments are allowed.'));
    }
    return cb(null, true);
  },
});

router.get('/', async (req, res) => {
  try {
    const { category, branch, target_year, priority, search, sort, limit } = req.query;
    let notices = await db.listNotices({ category, branch, target_year, priority, search, sort });
    const stats = await db.getNoticeStats();
    if (limit && Number(limit) > 0) {
      notices = notices.slice(0, Number(limit));
    }
    return res.json({ notices, stats });
  } catch (err) {
    console.error('List notices error:', err);
    return res.status(500).json({ error: 'Failed to load notices.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const notice = await db.getNoticeById(req.params.id, true);
    if (!notice) {
      return res.status(404).json({ error: 'Notice not found.' });
    }
    return res.json({ notice });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch notice.' });
  }
});

router.post('/', requireStaff, upload.single('attachment'), async (req, res) => {
  try {
    const { title, summary, content, category, branch, target_year, priority, is_pinned, notice_date } = req.body || {};
    if (!title || !summary || !content) {
      return res.status(400).json({ error: 'Title, summary, and content are required.' });
    }
    const validCategories = ['Academic', 'Examination', 'Events', 'Placements', 'General'];
    if (!validCategories.includes(category)) {
      return res.status(400).json({ error: 'Invalid notice category.' });
    }

    const attachmentUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const attachmentName = req.file ? req.file.originalname : null;

    const created = await db.createNotice({
      title: String(title).trim(),
      summary: String(summary).trim(),
      content: String(content).trim(),
      category,
      branch: branch || 'ALL',
      target_year: target_year || 'ALL',
      priority: priority === 'urgent' ? 'urgent' : 'normal',
      is_pinned: is_pinned === true || is_pinned === 'true' || is_pinned === '1' || is_pinned === 1,
      attachment_url: attachmentUrl,
      attachment_name: attachmentName,
      notice_date: notice_date || new Date().toISOString().slice(0, 10),
      posted_by: req.user.id,
      posted_by_name: req.user.full_name,
    });

    return res.status(201).json({ message: 'Notice published successfully!', notice: created });
  } catch (err) {
    console.error('Create notice error:', err);
    return res.status(500).json({ error: err.message || 'Failed to create notice.' });
  }
});

router.put('/:id', requireStaff, async (req, res) => {
  try {
    const updated = await db.updateNotice(req.params.id, req.body || {});
    if (!updated) {
      return res.status(404).json({ error: 'Notice not found.' });
    }
    return res.json({ message: 'Notice updated.', notice: updated });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update notice.' });
  }
});

router.delete('/:id', requireStaff, async (req, res) => {
  try {
    const deleted = await db.deleteNotice(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Notice not found.' });
    }
    return res.json({ message: 'Notice deleted.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete notice.' });
  }
});

router.post('/:id/bookmark', requireAuth, async (req, res) => {
  try {
    const notice = await db.getNoticeById(req.params.id, false);
    if (!notice) {
      return res.status(404).json({ error: 'Notice not found.' });
    }
    const result = await db.toggleBookmark(req.user.id, req.params.id);
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update bookmark.' });
  }
});

module.exports = router;
