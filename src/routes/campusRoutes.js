const express = require('express');
const { db } = require('../db');
const { requireAdmin } = require('../middleware/authMiddleware');
const { sanitizeUser } = require('../utils/auth');

const router = express.Router();

// ---------------- EVENTS ----------------
router.get('/events', async (req, res) => {
  try {
    const events = await db.listEvents();
    return res.json({ events });
  } catch {
    return res.status(500).json({ error: 'Failed to load events.' });
  }
});

router.post('/events', requireAdmin, async (req, res) => {
  try {
    const { title, description, event_date, event_time, venue, organizer, max_seats } = req.body || {};
    if (!title || !description || !event_date || !event_time || !venue || !organizer) {
      return res.status(400).json({ error: 'All event fields are required.' });
    }
    const event = await db.createEvent({ title, description, event_date, event_time, venue, organizer, max_seats });
    return res.status(201).json({ message: 'Event added!', event });
  } catch {
    return res.status(500).json({ error: 'Failed to create event.' });
  }
});

router.delete('/events/:id', requireAdmin, async (req, res) => {
  try {
    const ok = await db.deleteEvent(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Event not found.' });
    return res.json({ message: 'Event deleted.' });
  } catch {
    return res.status(500).json({ error: 'Failed to delete event.' });
  }
});

router.post('/events/:id/register', async (req, res) => {
  try {
    const event = await db.getEventById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found.' });
    if (event.registered_count >= event.max_seats) {
      return res.status(400).json({ error: 'Sorry, seats are full for this event.' });
    }

    const { full_name, prn_number, email, phone, branch, academic_year } = req.body || {};
    if (!full_name || !prn_number || !email || !phone || !branch || !academic_year) {
      return res.status(400).json({ error: 'Please fill in all fields.' });
    }
    if (!/^\d{10}$/.test(String(phone).trim())) {
      return res.status(400).json({ error: 'Phone number must be 10 digits.' });
    }

    const registration = await db.registerForEvent({
      event_id: event.id,
      user_id: req.user ? req.user.id : null,
      full_name: String(full_name).trim(),
      prn_number: String(prn_number).trim().toUpperCase(),
      email: String(email).trim(),
      phone: String(phone).trim(),
      branch,
      academic_year,
    });

    return res.status(201).json({
      message: 'Event registration successful!',
      registration: {
        ...registration,
        event_title: event.title,
        event_date: event.event_date,
        venue: event.venue,
      },
    });
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || 'Registration failed.' });
  }
});

router.get('/events/:id/registrations', requireAdmin, async (req, res) => {
  try {
    const registrations = await db.listEventRegistrations({ event_id: req.params.id });
    return res.json({ registrations });
  } catch {
    return res.status(500).json({ error: 'Failed to load registrations.' });
  }
});

// ---------------- CONTACT ----------------
router.post('/contact', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body || {};
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ error: 'All fields are required.' });
    }
    const created = await db.createContactMessage({ name, email, subject, message });
    return res.status(201).json({ message: 'Thank you! Your message has been sent.', inquiry: created });
  } catch {
    return res.status(500).json({ error: 'Failed to send message.' });
  }
});

// ---------------- ADMIN OVERVIEW ----------------
router.get('/admin/overview', requireAdmin, async (req, res) => {
  try {
    const [users, notices, events, registrations, messages] = await Promise.all([
      db.listUsers(),
      db.listNotices({}),
      db.listEvents(),
      db.listEventRegistrations({}),
      db.listContactMessages(),
    ]);
    return res.json({
      users: users.map(sanitizeUser),
      notices,
      events,
      registrations,
      messages,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to load admin data.' });
  }
});

module.exports = router;
