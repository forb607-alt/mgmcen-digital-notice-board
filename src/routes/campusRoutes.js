const express = require('express');
const { db } = require('../db');
const { requireAuth, requireStaff, requireAdmin } = require('../middleware/authMiddleware');
const { sanitizeUser } = require('../utils/auth');

const router = express.Router();

// ---------------- EVENTS ----------------
router.get('/events', async (req, res) => {
  try {
    const events = await db.listEvents();
    return res.json({ events });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load events.' });
  }
});

router.post('/events', requireStaff, async (req, res) => {
  try {
    const { title, description, category, branch, event_date, event_time, venue, organizer, max_seats, registration_deadline, team_allowed } =
      req.body || {};
    if (!title || !description || !event_date || !event_time || !venue || !organizer) {
      return res.status(400).json({ error: 'All required event fields must be provided.' });
    }
    const event = await db.createEvent({
      title,
      description,
      category,
      branch,
      event_date,
      event_time,
      venue,
      organizer,
      max_seats,
      registration_deadline,
      team_allowed,
      created_by: req.user.id,
    });
    return res.status(201).json({ message: 'Event created successfully!', event });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create event.' });
  }
});

router.delete('/events/:id', requireStaff, async (req, res) => {
  try {
    const ok = await db.deleteEvent(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Event not found.' });
    return res.json({ message: 'Event deleted.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete event.' });
  }
});

router.post('/events/:id/register', async (req, res) => {
  try {
    const event = await db.getEventById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found.' });
    if (event.status !== 'open') return res.status(400).json({ error: 'Registration is closed for this event.' });
    if (event.registered_count >= event.max_seats) {
      return res.status(400).json({ error: 'All seats for this event are full.' });
    }

    const { full_name, prn_number, email, phone, branch, academic_year, team_name, remarks } = req.body || {};
    if (!full_name || !prn_number || !email || !phone || !branch || !academic_year) {
      return res.status(400).json({ error: 'Please fill in all required registration fields.' });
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
      team_name: team_name ? String(team_name).trim() : null,
      remarks: remarks ? String(remarks).trim() : null,
    });

    return res.status(201).json({
      message: 'Event registration confirmed!',
      registration: {
        ...registration,
        event_title: event.title,
        event_date: event.event_date,
        event_time: event.event_time,
        venue: event.venue,
      },
    });
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || 'Failed to register for event.' });
  }
});

router.get('/events/:id/registrations', requireStaff, async (req, res) => {
  try {
    const list = await db.listEventRegistrations({ event_id: req.params.id });
    if (req.query.format === 'csv') {
      const header = 'Ticket Code,Full Name,PRN,Branch,Year,Email,Phone,Team Name,Registered At\n';
      const rows = list
        .map((r) =>
          [r.ticket_code, r.full_name, r.prn_number, r.branch, r.academic_year, r.email, r.phone, r.team_name || '', r.registered_at]
            .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
            .join(',')
        )
        .join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="event-${req.params.id}-registrations.csv"`);
      return res.send(header + rows);
    }
    return res.json({ registrations: list });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load registrations.' });
  }
});

// ---------------- EXAMS ----------------
router.get('/exams', async (req, res) => {
  try {
    const { branch, academic_year } = req.query;
    const exams = await db.listExams({ branch, academic_year });
    return res.json({ exams });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load examination schedule.' });
  }
});

router.post('/exams', requireStaff, async (req, res) => {
  try {
    const { exam_name, subject_code, subject_name, branch, academic_year, semester, exam_date, exam_time, room_no, instructions } =
      req.body || {};
    if (!exam_name || !subject_code || !subject_name || !branch || !academic_year || !semester || !exam_date || !exam_time || !room_no) {
      return res.status(400).json({ error: 'All exam schedule fields are required.' });
    }
    const exam = await db.createExam({
      exam_name,
      subject_code,
      subject_name,
      branch,
      academic_year,
      semester,
      exam_date,
      exam_time,
      room_no,
      instructions,
    });
    return res.status(201).json({ message: 'Exam schedule added!', exam });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to add exam schedule.' });
  }
});

router.delete('/exams/:id', requireStaff, async (req, res) => {
  try {
    const ok = await db.deleteExam(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Exam record not found.' });
    return res.json({ message: 'Exam schedule removed.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to remove exam record.' });
  }
});

// ---------------- PLACEMENTS ----------------
router.get('/placements', async (req, res) => {
  try {
    const placements = await db.listPlacements();
    return res.json({ placements });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load placement drives.' });
  }
});

router.post('/placements', requireStaff, async (req, res) => {
  try {
    const { company_name, role_title, package_lpa, eligible_branches, min_cgpa, drive_date, deadline_date, location, description } =
      req.body || {};
    if (!company_name || !role_title || !package_lpa || !eligible_branches || !drive_date || !location || !description) {
      return res.status(400).json({ error: 'Please complete all required placement drive fields.' });
    }
    const placement = await db.createPlacement({
      company_name,
      role_title,
      package_lpa,
      eligible_branches,
      min_cgpa,
      drive_date,
      deadline_date,
      location,
      description,
    });
    return res.status(201).json({ message: 'Placement drive published!', placement });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to publish placement drive.' });
  }
});

router.delete('/placements/:id', requireStaff, async (req, res) => {
  try {
    const ok = await db.deletePlacement(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Placement drive not found.' });
    return res.json({ message: 'Placement drive deleted.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete placement drive.' });
  }
});

router.post('/placements/:id/apply', requireAuth, async (req, res) => {
  try {
    const placements = await db.listPlacements();
    const drive = placements.find((p) => Number(p.id) === Number(req.params.id));
    if (!drive) return res.status(404).json({ error: 'Placement drive not found.' });

    const { cgpa, skills, branch } = req.body || {};
    const numCgpa = Number(cgpa);
    if (Number.isNaN(numCgpa) || numCgpa < 0 || numCgpa > 10) {
      return res.status(400).json({ error: 'Please enter a valid CGPA between 0 and 10.' });
    }
    if (numCgpa < Number(drive.min_cgpa)) {
      return res.status(400).json({ error: `Minimum CGPA required for this drive is ${drive.min_cgpa}.` });
    }

    const chosenBranch = branch || req.user.branch;
    const app = await db.applyPlacement({
      placement_id: drive.id,
      user_id: req.user.id,
      full_name: req.user.full_name,
      prn_number: req.user.prn_number || `USER-${req.user.id}`,
      email: req.user.email,
      branch: chosenBranch === 'ADMIN' ? 'CSE' : chosenBranch,
      cgpa: numCgpa,
      skills: skills || '',
    });

    return res.status(201).json({ message: `Applied to ${drive.company_name} successfully!`, application: app });
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || 'Application failed.' });
  }
});

router.get('/placements/:id/applications', requireStaff, async (req, res) => {
  try {
    const applications = await db.listPlacementApplications({ placement_id: req.params.id });
    return res.json({ applications });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load placement applications.' });
  }
});

// ---------------- CONTACT ----------------
router.post('/contact', async (req, res) => {
  try {
    const { name, email, branch, subject, message } = req.body || {};
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ error: 'Name, email, subject, and message are required.' });
    }
    const created = await db.createContactMessage({ name, email, branch, subject, message });
    return res.status(201).json({ message: 'Thank you! Your inquiry has been sent to the MGMCEN office.', inquiry: created });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to submit inquiry.' });
  }
});

router.get('/contact', requireStaff, async (req, res) => {
  try {
    const messages = await db.listContactMessages();
    return res.json({ messages });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load inquiries.' });
  }
});

router.patch('/contact/:id/resolve', requireStaff, async (req, res) => {
  try {
    const msg = await db.resolveContactMessage(req.params.id);
    if (!msg) return res.status(404).json({ error: 'Message not found.' });
    return res.json({ message: 'Marked as resolved.', inquiry: msg });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update inquiry.' });
  }
});

// ---------------- ADMIN OVERVIEW ----------------
router.get('/admin/overview', requireStaff, async (req, res) => {
  try {
    const [summary, users, registrations, messages] = await Promise.all([
      db.getDashboardSummary(),
      db.listUsers({}),
      db.listEventRegistrations({}),
      db.listContactMessages(),
    ]);
    return res.json({
      summary,
      users: users.map(sanitizeUser),
      registrations,
      messages,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load dashboard overview.' });
  }
});

router.patch('/admin/users/:id/approve', requireAdmin, async (req, res) => {
  try {
    const updated = await db.updateUser(req.params.id, { is_approved: 1 });
    if (!updated) return res.status(404).json({ error: 'User not found.' });
    return res.json({ message: 'Faculty account approved!', user: sanitizeUser(updated) });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to approve user.' });
  }
});

module.exports = router;
