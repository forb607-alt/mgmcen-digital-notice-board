const express = require('express');
const { db } = require('../db');
const { hashPassword, verifyPassword, signToken, sanitizeUser } = require('../utils/auth');

const router = express.Router();

const VALID_BRANCHES = ['CSE', 'CS_AIML', 'IT', 'ENTC', 'MECH', 'CIVIL'];
const VALID_YEARS = ['FY', 'SY', 'TY', 'FINAL'];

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
    const { full_name, email, prn_number, phone, branch, academic_year, password } = req.body || {};

    if (!full_name || String(full_name).trim().length < 2) {
      return res.status(400).json({ error: 'Full name is required.' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!prn_number || String(prn_number).trim().length < 4) {
      return res.status(400).json({ error: 'PRN / Roll Number is required.' });
    }
    if (!phone || !/^\d{10}$/.test(String(phone).trim())) {
      return res.status(400).json({ error: 'Phone number must be 10 digits.' });
    }
    if (!VALID_BRANCHES.includes(branch)) {
      return res.status(400).json({ error: 'Please select a valid branch.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const cleanPrn = String(prn_number).trim().toUpperCase();
    if (await db.findUserByEmail(email)) {
      return res.status(409).json({ error: 'Email is already registered.' });
    }
    if (await db.findUserByPrn(cleanPrn)) {
      return res.status(409).json({ error: 'PRN / Roll Number is already registered.' });
    }

    const user = await db.createUser({
      full_name: String(full_name).trim(),
      email: String(email).trim().toLowerCase(),
      prn_number: cleanPrn,
      phone: String(phone).trim(),
      branch,
      academic_year: VALID_YEARS.includes(academic_year) ? academic_year : 'SY',
      role: 'student',
      password_hash: hashPassword(String(password)),
    });

    const token = signToken({ id: user.id, role: user.role });
    setAuthCookie(res, token);

    return res.status(201).json({
      message: 'Registration successful! Welcome to MGMCEN Digital Notice Board.',
      user: sanitizeUser(user),
      token,
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Registration failed.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { identifier, email, password } = req.body || {};
    const loginKey = String(identifier || email || '').trim();
    if (!loginKey || !password) {
      return res.status(400).json({ error: 'Login ID and password are required.' });
    }

    let user = await db.findUserByEmail(loginKey);
    if (!user) user = await db.findUserByPrn(loginKey);
    if (!user || !verifyPassword(String(password), user.password_hash)) {
      return res.status(401).json({ error: 'Invalid login ID or password.' });
    }

    const token = signToken({ id: user.id, role: user.role });
    setAuthCookie(res, token);

    return res.json({
      message: `Welcome, ${user.full_name}!`,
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
  return res.json({ message: 'Logged out.' });
});

router.get('/me', async (req, res) => {
  if (!req.user) {
    return res.json({ authenticated: false, user: null });
  }
  const eventRegistrations = await db.listEventRegistrations({ user_id: req.user.id });
  return res.json({ authenticated: true, user: req.user, eventRegistrations });
});

module.exports = router;
