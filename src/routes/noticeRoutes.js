const express = require('express');
const { db } = require('../db');
const { requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { category, limit } = req.query;
    let notices = await db.listNotices({ category });
    const stats = await db.getNoticeStats();
    if (limit && Number(limit) > 0) {
      notices = notices.slice(0, Number(limit));
    }
    return res.json({ notices, stats });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load notices.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const notice = await db.getNoticeById(req.params.id);
    if (!notice) return res.status(404).json({ error: 'Notice not found.' });
    return res.json({ notice });
  } catch {
    return res.status(500).json({ error: 'Failed to load notice.' });
  }
});

router.post('/', requireAdmin, async (req, res) => {
  try {
    const { title, summary, content, category, branch, notice_date } = req.body || {};
    if (!title || !summary || !content) {
      return res.status(400).json({ error: 'Title, summary, and content are required.' });
    }
    const validCategories = ['Academic', 'Examination', 'Events', 'General'];
    if (!validCategories.includes(category)) {
      return res.status(400).json({ error: 'Invalid category.' });
    }
    const created = await db.createNotice({
      title: String(title).trim(),
      summary: String(summary).trim(),
      content: String(content).trim(),
      category,
      branch: branch || 'ALL',
      notice_date: notice_date || new Date().toISOString().slice(0, 10),
      posted_by_name: req.user.full_name,
    });
    return res.status(201).json({ message: 'Notice added successfully!', notice: created });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to add notice.' });
  }
});

router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const ok = await db.deleteNotice(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Notice not found.' });
    return res.json({ message: 'Notice deleted.' });
  } catch {
    return res.status(500).json({ error: 'Failed to delete notice.' });
  }
});

module.exports = router;
