const express = require('express');
const { db } = require('../db');
const { hashPassword, verifyPassword, signToken, sanitizeUser } = require('../utils/auth');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

const VALID_BRANCHES = ['CSE', 'CS_AIML', 'IT', 'ENTC', 'MECH', 'CIVIL'];
const VALID_YEARS = ['FY', 'SY', 'TY', 'FINAL', 'FACULTY'];
const FACULTY_INVITE_CODE = 'MGMCEN-FAC-2026';

function setAuthCookie(res, token) {
  res.cookie('mgmcen_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

router.post('/register', async (req, res) => {
  try {
    const {
      full_name,
      email,
      prn_number,
      phone,
      branch,
      academic_year,
      division,
      role,
      faculty_code,
      password,
    } = req.body || {};

    if (!full_name || String(full_name).trim().length < 2) {
      return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (!phone || !/^\d{10}$/.test(String(phone).trim())) {
      return res.status(400).json({ error: 'Phone number must be a 10-digit mobile number.' });
    }
    if (!VALID_BRANCHES.includes(branch)) {
      return res.status(400).json({ error: 'Please select a valid engineering branch.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const chosenRole = role === 'faculty' ? 'faculty' : 'student';
    const cleanYear = chosenRole === 'faculty' ? 'FACULTY' : (VALID_YEARS.includes(academic_year) ? academic_year : 'SY');
    const cleanPrn = prn_number ? String(prn_number).trim().toUpperCase() : '';

    if (chosenRole === 'student' && cleanPrn.length < 4) {
      return res.status(400).json({ error: 'Student PRN / Roll Number is required.' });
    }

    const existingEmail = await db.findUserByEmail(email);
    if (existingEmail) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    if (cleanPrn) {
      const existingPrn = await db.findUserByPrn(cleanPrn);
      if (existingPrn) {
        return res.status(409).json({ error: 'An account with this PRN / ID already exists.' });
      }
    }

    const isApproved =
      chosenRole === 'student' ? 1 : String(faculty_code || '').trim() === FACULTY_INVITE_CODE ? 1 : 0;

    const user = await db.createUser({
      full_name: String(full_name).trim(),
      email: String(email).trim().toLowerCase(),
      prn_number: cleanPrn || null,
      phone: String(phone).trim(),
      branch,
      academic_year: cleanYear,
      division: String(division || 'A').trim().toUpperCase().slice(0, 6),
      role: chosenRole,
      is_approved: isApproved,
      password_hash: hashPassword(String(password)),
    });

    const token = signToken({ id: user.id, role: user.role });
    setAuthCookie(res, token);

    return res.status(201).json({
      message:
        chosenRole === 'faculty' && !isApproved
          ? 'Faculty registration submitted! Awaiting Admin approval to publish notices.'
          : 'Registration successful! Welcome to MGMCEN Digital Notice Board.',
      user: sanitizeUser(user),
      token,
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { identifier, email, password } = req.body || {};
    const loginKey = String(identifier || email || '').trim();
    if (!loginKey || !password) {
      return res.status(400).json({ error: 'Email/PRN and password are required.' });
    }

    let user = await db.findUserByEmail(loginKey);
    if (!user) {
      user = await db.findUserByPrn(loginKey);
    }
    if (!user || !verifyPassword(String(password), user.password_hash)) {
      return res.status(401).json({ error: 'Invalid credentials. Please check your email/PRN and password.' });
    }

    const token = signToken({ id: user.id, role: user.role });
    setAuthCookie(res, token);

    return res.json({
      message: `Welcome back, ${user.full_name}!`,
      user: sanitizeUser(user),
      token,
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Login failed.' });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('mgmcen_token', { path: '/' });
  return res.json({ message: 'Logged out successfully.' });
});

router.get('/me', async (req, res) => {
  if (!req.user) {
    return res.json({ authenticated: false, user: null });
  }
  const [bookmarks, eventRegistrations, placementApplications] = await Promise.all([
    db.listBookmarksForUser(req.user.id),
    db.listEventRegistrations({ user_id: req.user.id }),
    db.listPlacementApplications({ user_id: req.user.id }),
  ]);
  return res.json({
    authenticated: true,
    user: req.user,
    bookmarks,
    eventRegistrations,
    placementApplications,
  });
});

router.put('/profile', requireAuth, async (req, res) => {
  try {
    const { full_name, phone, branch, academic_year, division } = req.body || {};
    const updates = {};
    if (full_name && String(full_name).trim().length >= 2) updates.full_name = String(full_name).trim();
    if (phone && /^\d{10}$/.test(String(phone).trim())) updates.phone = String(phone).trim();
    if (VALID_BRANCHES.includes(branch)) updates.branch = branch;
    if (VALID_YEARS.includes(academic_year)) updates.academic_year = academic_year;
    if (division) updates.division = String(division).trim().toUpperCase().slice(0, 6);

    const updated = await db.updateUser(req.user.id, updates);
    return res.json({ message: 'Profile updated successfully.', user: sanitizeUser(updated) });
  } catch (err) {
    console.error('Profile update error:', err);
    return res.status(500).json({ error: 'Failed to update profile.' });
  }
});

router.put('/password', requireAuth, async (req, res) => {
  try {
    const { current_password, new_password } = req.body || {};
    if (!current_password || !new_password || String(new_password).length < 6) {
      return res.status(400).json({ error: 'Current password and a new password (min 6 chars) are required.' });
    }
    const fullUser = await db.findUserById(req.user.id);
    if (!fullUser || !verifyPassword(String(current_password), fullUser.password_hash)) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
    await db.updateUser(req.user.id, { password_hash: hashPassword(String(new_password)) });
    return res.json({ message: 'Password updated successfully!' });
  } catch (err) {
    console.error('Password change error:', err);
    return res.status(500).json({ error: 'Failed to update password.' });
  }
});

module.exports = router;
