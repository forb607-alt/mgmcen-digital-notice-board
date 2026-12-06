const { db } = require('../db');
const { verifyToken, sanitizeUser } = require('../utils/auth');

async function attachUser(req, res, next) {
  try {
    let token = req.cookies?.mgmcen_token;
    if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.slice(7);
    }
    if (!token) {
      req.user = null;
      return next();
    }
    const decoded = verifyToken(token);
    if (!decoded || !decoded.id) {
      req.user = null;
      return next();
    }
    const user = await db.findUserById(decoded.id);
    req.user = user ? sanitizeUser(user) : null;
    return next();
  } catch (err) {
    req.user = null;
    return next();
  }
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }
  return next();
}

function requireStaff(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (!['admin', 'faculty'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Access restricted to Faculty and Admin accounts.' });
  }
  if (!req.user.is_approved) {
    return res.status(403).json({ error: 'Your faculty account is pending admin approval.' });
  }
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator privileges required.' });
  }
  return next();
}

module.exports = {
  attachUser,
  requireAuth,
  requireStaff,
  requireAdmin,
};
