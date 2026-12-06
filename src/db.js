const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { buildInitialSeedData } = require('./seedData');

const DATA_DIR = path.join(__dirname, '..', 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const SCHEMA_PATH = path.join(__dirname, '..', 'database', 'schema.sql');

let mode = 'json';
let pool = null;

function formatDateOnly(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return val.toISOString().slice(0, 10);
  }
  return String(val).slice(0, 10);
}

function readJsonStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const seed = buildInitialSeedData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  const raw = fs.readFileSync(STORE_PATH, 'utf8');
  return JSON.parse(raw);
}

function writeJsonStore(store) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

function nextId(rows) {
  if (!rows || rows.length === 0) return 1;
  return Math.max(...rows.map((r) => Number(r.id) || 0)) + 1;
}

async function seedMysqlIfEmpty(conn) {
  const [rows] = await conn.query('SELECT COUNT(*) AS cnt FROM users');
  if (rows[0].cnt > 0) return;

  const seed = buildInitialSeedData();
  for (const u of seed.users) {
    await conn.query(
      `INSERT INTO users (id, full_name, email, prn_number, phone, branch, academic_year, division, role, is_approved, password_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [u.id, u.full_name, u.email, u.prn_number, u.phone, u.branch, u.academic_year, u.division, u.role, u.is_approved, u.password_hash]
    );
  }
  for (const n of seed.notices) {
    await conn.query(
      `INSERT INTO notices (id, title, summary, content, category, branch, target_year, priority, is_pinned, attachment_url, attachment_name, notice_date, posted_by, posted_by_name, views)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [n.id, n.title, n.summary, n.content, n.category, n.branch, n.target_year, n.priority, n.is_pinned, n.attachment_url, n.attachment_name, n.notice_date, n.posted_by, n.posted_by_name, n.views]
    );
  }
  for (const b of seed.bookmarks) {
    await conn.query('INSERT INTO bookmarks (id, user_id, notice_id) VALUES (?, ?, ?)', [b.id, b.user_id, b.notice_id]);
  }
  for (const ev of seed.events) {
    await conn.query(
      `INSERT INTO events (id, title, description, category, branch, event_date, event_time, venue, organizer, max_seats, registration_deadline, team_allowed, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [ev.id, ev.title, ev.description, ev.category, ev.branch, ev.event_date, ev.event_time, ev.venue, ev.organizer, ev.max_seats, ev.registration_deadline, ev.team_allowed, ev.status, ev.created_by]
    );
  }
  for (const er of seed.event_registrations) {
    await conn.query(
      `INSERT INTO event_registrations (id, ticket_code, event_id, user_id, full_name, prn_number, email, phone, branch, academic_year, team_name, remarks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [er.id, er.ticket_code, er.event_id, er.user_id, er.full_name, er.prn_number, er.email, er.phone, er.branch, er.academic_year, er.team_name, er.remarks]
    );
  }
  for (const ex of seed.exams) {
    await conn.query(
      `INSERT INTO exams (id, exam_name, subject_code, subject_name, branch, academic_year, semester, exam_date, exam_time, room_no, instructions)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [ex.id, ex.exam_name, ex.subject_code, ex.subject_name, ex.branch, ex.academic_year, ex.semester, ex.exam_date, ex.exam_time, ex.room_no, ex.instructions]
    );
  }
  for (const pl of seed.placements) {
    await conn.query(
      `INSERT INTO placements (id, company_name, role_title, package_lpa, eligible_branches, min_cgpa, drive_date, deadline_date, location, description, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [pl.id, pl.company_name, pl.role_title, pl.package_lpa, pl.eligible_branches, pl.min_cgpa, pl.drive_date, pl.deadline_date, pl.location, pl.description, pl.status]
    );
  }
  for (const cm of seed.contact_messages) {
    await conn.query(
      `INSERT INTO contact_messages (id, name, email, branch, subject, message, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [cm.id, cm.name, cm.email, cm.branch, cm.subject, cm.message, cm.status]
    );
  }
}

async function initDatabase() {
  const requestedMode = (process.env.STORAGE_MODE || 'auto').toLowerCase();
  if (requestedMode === 'json') {
    mode = 'json';
    readJsonStore();
    return { mode };
  }

  const host = process.env.DB_HOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT || 3306);
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'mgmcen_notice_board';

  try {
    const bootstrapConn = await mysql.createConnection({
      host,
      port,
      user,
      password,
      multipleStatements: true,
      connectTimeout: 2500,
      allowPublicKeyRetrieval: true,
    });
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    await bootstrapConn.query(schemaSql);
    await bootstrapConn.end();

    pool = mysql.createPool({
      host,
      port,
      user,
      password,
      database: dbName,
      waitForConnections: true,
      connectionLimit: 10,
      allowPublicKeyRetrieval: true,
    });

    const conn = await pool.getConnection();
    try {
      await seedMysqlIfEmpty(conn);
    } finally {
      conn.release();
    }
    mode = 'mysql';
    return { mode };
  } catch (err) {
    if (requestedMode === 'mysql') {
      throw err;
    }
    console.warn(`[DB] MySQL unavailable (${err.message}). Using local JSON store at data/store.json.`);
    mode = 'json';
    readJsonStore();
    return { mode };
  }
}

function getStorageMode() {
  return mode;
}

const db = {
  // ---------------- USERS ----------------
  async findUserByEmail(email) {
    const clean = String(email || '').trim().toLowerCase();
    if (mode === 'mysql') {
      const [rows] = await pool.query('SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1', [clean]);
      return rows[0] || null;
    }
    const store = readJsonStore();
    return store.users.find((u) => u.email.toLowerCase() === clean) || null;
  },

  async findUserByPrn(prn) {
    if (!prn) return null;
    const clean = String(prn).trim().toUpperCase();
    if (mode === 'mysql') {
      const [rows] = await pool.query('SELECT * FROM users WHERE UPPER(prn_number) = ? LIMIT 1', [clean]);
      return rows[0] || null;
    }
    const store = readJsonStore();
    return store.users.find((u) => (u.prn_number || '').toUpperCase() === clean) || null;
  },

  async findUserById(id) {
    if (mode === 'mysql') {
      const [rows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
      return rows[0] || null;
    }
    const store = readJsonStore();
    return store.users.find((u) => Number(u.id) === Number(id)) || null;
  },

  async createUser(data) {
    if (mode === 'mysql') {
      const [result] = await pool.query(
        `INSERT INTO users (full_name, email, prn_number, phone, branch, academic_year, division, role, is_approved, password_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.full_name,
          data.email.toLowerCase(),
          data.prn_number || null,
          data.phone,
          data.branch,
          data.academic_year,
          data.division || 'A',
          data.role || 'student',
          data.is_approved ?? 1,
          data.password_hash,
        ]
      );
      return this.findUserById(result.insertId);
    }
    const store = readJsonStore();
    const user = {
      id: nextId(store.users),
      full_name: data.full_name,
      email: data.email.toLowerCase(),
      prn_number: data.prn_number || null,
      phone: data.phone,
      branch: data.branch,
      academic_year: data.academic_year,
      division: data.division || 'A',
      role: data.role || 'student',
      is_approved: data.is_approved ?? 1,
      password_hash: data.password_hash,
      created_at: new Date().toISOString(),
    };
    store.users.push(user);
    writeJsonStore(store);
    return user;
  },

  async updateUser(id, updates) {
    if (mode === 'mysql') {
      const fields = [];
      const values = [];
      for (const [k, v] of Object.entries(updates)) {
        fields.push(`${k} = ?`);
        values.push(v);
      }
      if (!fields.length) return this.findUserById(id);
      values.push(id);
      await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
      return this.findUserById(id);
    }
    const store = readJsonStore();
    const idx = store.users.findIndex((u) => Number(u.id) === Number(id));
    if (idx === -1) return null;
    store.users[idx] = { ...store.users[idx], ...updates };
    writeJsonStore(store);
    return store.users[idx];
  },

  async listUsers({ branch, role } = {}) {
    if (mode === 'mysql') {
      const clauses = [];
      const params = [];
      if (branch && branch !== 'ALL') {
        clauses.push('branch = ?');
        params.push(branch);
      }
      if (role && role !== 'ALL') {
        clauses.push('role = ?');
        params.push(role);
      }
      const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
      const [rows] = await pool.query(`SELECT * FROM users ${where} ORDER BY created_at DESC`, params);
      return rows;
    }
    const store = readJsonStore();
    return store.users
      .filter((u) => (!branch || branch === 'ALL' || u.branch === branch) && (!role || role === 'ALL' || u.role === role))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  // ---------------- NOTICES ----------------
  async listNotices({ category, branch, target_year, priority, search, sort } = {}) {
    let list;
    if (mode === 'mysql') {
      const [rows] = await pool.query('SELECT * FROM notices');
      list = rows.map((r) => ({ ...r, notice_date: formatDateOnly(r.notice_date) }));
    } else {
      list = readJsonStore().notices.map((r) => ({ ...r, notice_date: formatDateOnly(r.notice_date) }));
    }

    if (category && category !== 'ALL') {
      list = list.filter((n) => n.category.toLowerCase() === category.toLowerCase());
    }
    if (branch && branch !== 'ALL') {
      list = list.filter((n) => n.branch === branch || n.branch === 'ALL');
    }
    if (target_year && target_year !== 'ALL') {
      list = list.filter((n) => n.target_year === target_year || n.target_year === 'ALL');
    }
    if (priority && priority !== 'ALL') {
      list = list.filter((n) => n.priority === priority);
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.summary.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.category.toLowerCase().includes(q) ||
          n.branch.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      if (sort === 'oldest') {
        return new Date(a.notice_date) - new Date(b.notice_date) || a.id - b.id;
      }
      if (Number(b.is_pinned) !== Number(a.is_pinned)) {
        return Number(b.is_pinned) - Number(a.is_pinned);
      }
      return new Date(b.notice_date) - new Date(a.notice_date) || b.id - a.id;
    });

    return list;
  },

  async getNoticeById(id, incrementViews = false) {
    if (mode === 'mysql') {
      if (incrementViews) {
        await pool.query('UPDATE notices SET views = views + 1 WHERE id = ?', [id]);
      }
      const [rows] = await pool.query('SELECT * FROM notices WHERE id = ? LIMIT 1', [id]);
      if (!rows[0]) return null;
      return { ...rows[0], notice_date: formatDateOnly(rows[0].notice_date) };
    }
    const store = readJsonStore();
    const notice = store.notices.find((n) => Number(n.id) === Number(id));
    if (!notice) return null;
    if (incrementViews) {
      notice.views = (notice.views || 0) + 1;
      writeJsonStore(store);
    }
    return { ...notice, notice_date: formatDateOnly(notice.notice_date) };
  },

  async createNotice(data) {
    const noticeDate = formatDateOnly(data.notice_date || new Date());
    if (mode === 'mysql') {
      const [res] = await pool.query(
        `INSERT INTO notices (title, summary, content, category, branch, target_year, priority, is_pinned, attachment_url, attachment_name, notice_date, posted_by, posted_by_name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.title,
          data.summary,
          data.content,
          data.category,
          data.branch || 'ALL',
          data.target_year || 'ALL',
          data.priority || 'normal',
          data.is_pinned ? 1 : 0,
          data.attachment_url || null,
          data.attachment_name || null,
          noticeDate,
          data.posted_by || null,
          data.posted_by_name || 'Faculty',
        ]
      );
      return this.getNoticeById(res.insertId);
    }
    const store = readJsonStore();
    const item = {
      id: nextId(store.notices),
      title: data.title,
      summary: data.summary,
      content: data.content,
      category: data.category,
      branch: data.branch || 'ALL',
      target_year: data.target_year || 'ALL',
      priority: data.priority || 'normal',
      is_pinned: data.is_pinned ? 1 : 0,
      attachment_url: data.attachment_url || null,
      attachment_name: data.attachment_name || null,
      notice_date: noticeDate,
      posted_by: data.posted_by || null,
      posted_by_name: data.posted_by_name || 'Faculty',
      views: 0,
      created_at: new Date().toISOString(),
    };
    store.notices.push(item);
    writeJsonStore(store);
    return item;
  },

  async updateNotice(id, updates) {
    if (mode === 'mysql') {
      const allowed = ['title', 'summary', 'content', 'category', 'branch', 'target_year', 'priority', 'is_pinned', 'notice_date'];
      const fields = [];
      const values = [];
      for (const k of allowed) {
        if (updates[k] !== undefined) {
          fields.push(`${k} = ?`);
          values.push(k === 'is_pinned' ? (updates[k] ? 1 : 0) : updates[k]);
        }
      }
      if (!fields.length) return this.getNoticeById(id);
      values.push(id);
      await pool.query(`UPDATE notices SET ${fields.join(', ')} WHERE id = ?`, values);
      return this.getNoticeById(id);
    }
    const store = readJsonStore();
    const idx = store.notices.findIndex((n) => Number(n.id) === Number(id));
    if (idx === -1) return null;
    store.notices[idx] = { ...store.notices[idx], ...updates };
    writeJsonStore(store);
    return store.notices[idx];
  },

  async deleteNotice(id) {
    if (mode === 'mysql') {
      const [res] = await pool.query('DELETE FROM notices WHERE id = ?', [id]);
      return res.affectedRows > 0;
    }
    const store = readJsonStore();
    const before = store.notices.length;
    store.notices = store.notices.filter((n) => Number(n.id) !== Number(id));
    store.bookmarks = store.bookmarks.filter((b) => Number(b.notice_id) !== Number(id));
    writeJsonStore(store);
    return store.notices.length < before;
  },

  async getNoticeStats() {
    const notices = await this.listNotices({});
    const counts = {
      Academic: 0,
      Examination: 0,
      Events: 0,
      Placements: 0,
      General: 0,
      total: notices.length,
    };
    const branchCounts = { CSE: 0, CS_AIML: 0, IT: 0, ENTC: 0, MECH: 0, CIVIL: 0, ALL: 0 };
    for (const n of notices) {
      if (counts[n.category] !== undefined) counts[n.category] += 1;
      if (branchCounts[n.branch] !== undefined) branchCounts[n.branch] += 1;
    }
    const latestDate = notices.length
      ? notices.reduce((max, n) => (n.notice_date > max ? n.notice_date : max), notices[0].notice_date)
      : formatDateOnly(new Date());
    return { counts, branchCounts, latestDate };
  },

  // ---------------- BOOKMARKS ----------------
  async listBookmarksForUser(userId) {
    if (mode === 'mysql') {
      const [rows] = await pool.query(
        `SELECT n.* FROM bookmarks b JOIN notices n ON b.notice_id = n.id WHERE b.user_id = ? ORDER BY b.created_at DESC`,
        [userId]
      );
      return rows.map((r) => ({ ...r, notice_date: formatDateOnly(r.notice_date) }));
    }
    const store = readJsonStore();
    const ids = new Set(store.bookmarks.filter((b) => Number(b.user_id) === Number(userId)).map((b) => Number(b.notice_id)));
    return store.notices.filter((n) => ids.has(Number(n.id)));
  },

  async toggleBookmark(userId, noticeId) {
    if (mode === 'mysql') {
      const [existing] = await pool.query('SELECT id FROM bookmarks WHERE user_id = ? AND notice_id = ?', [userId, noticeId]);
      if (existing.length) {
        await pool.query('DELETE FROM bookmarks WHERE user_id = ? AND notice_id = ?', [userId, noticeId]);
        return { bookmarked: false };
      }
      await pool.query('INSERT INTO bookmarks (user_id, notice_id) VALUES (?, ?)', [userId, noticeId]);
      return { bookmarked: true };
    }
    const store = readJsonStore();
    const idx = store.bookmarks.findIndex((b) => Number(b.user_id) === Number(userId) && Number(b.notice_id) === Number(noticeId));
    if (idx !== -1) {
      store.bookmarks.splice(idx, 1);
      writeJsonStore(store);
      return { bookmarked: false };
    }
    store.bookmarks.push({ id: nextId(store.bookmarks), user_id: Number(userId), notice_id: Number(noticeId), created_at: new Date().toISOString() });
    writeJsonStore(store);
    return { bookmarked: true };
  },

  // ---------------- EVENTS ----------------
  async listEvents() {
    if (mode === 'mysql') {
      const [rows] = await pool.query(
        `SELECT e.*, COUNT(r.id) AS registered_count
         FROM events e LEFT JOIN event_registrations r ON e.id = r.event_id
         GROUP BY e.id ORDER BY e.event_date ASC`
      );
      return rows.map((e) => ({
        ...e,
        event_date: formatDateOnly(e.event_date),
        registration_deadline: formatDateOnly(e.registration_deadline),
        registered_count: Number(e.registered_count || 0),
      }));
    }
    const store = readJsonStore();
    return store.events
      .map((e) => ({
        ...e,
        event_date: formatDateOnly(e.event_date),
        registration_deadline: formatDateOnly(e.registration_deadline),
        registered_count: store.event_registrations.filter((r) => Number(r.event_id) === Number(e.id)).length,
      }))
      .sort((a, b) => new Date(a.event_date) - new Date(b.event_date));
  },

  async getEventById(id) {
    const events = await this.listEvents();
    return events.find((e) => Number(e.id) === Number(id)) || null;
  },

  async createEvent(data) {
    if (mode === 'mysql') {
      const [res] = await pool.query(
        `INSERT INTO events (title, description, category, branch, event_date, event_time, venue, organizer, max_seats, registration_deadline, team_allowed, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.title,
          data.description,
          data.category || 'Technical',
          data.branch || 'ALL',
          formatDateOnly(data.event_date),
          data.event_time,
          data.venue,
          data.organizer,
          Number(data.max_seats || 100),
          formatDateOnly(data.registration_deadline || data.event_date),
          data.team_allowed ? 1 : 0,
          data.status || 'open',
          data.created_by || null,
        ]
      );
      return this.getEventById(res.insertId);
    }
    const store = readJsonStore();
    const item = {
      id: nextId(store.events),
      title: data.title,
      description: data.description,
      category: data.category || 'Technical',
      branch: data.branch || 'ALL',
      event_date: formatDateOnly(data.event_date),
      event_time: data.event_time,
      venue: data.venue,
      organizer: data.organizer,
      max_seats: Number(data.max_seats || 100),
      registration_deadline: formatDateOnly(data.registration_deadline || data.event_date),
      team_allowed: data.team_allowed ? 1 : 0,
      status: data.status || 'open',
      created_by: data.created_by || null,
      created_at: new Date().toISOString(),
    };
    store.events.push(item);
    writeJsonStore(store);
    return { ...item, registered_count: 0 };
  },

  async deleteEvent(id) {
    if (mode === 'mysql') {
      const [res] = await pool.query('DELETE FROM events WHERE id = ?', [id]);
      return res.affectedRows > 0;
    }
    const store = readJsonStore();
    const before = store.events.length;
    store.events = store.events.filter((e) => Number(e.id) !== Number(id));
    store.event_registrations = store.event_registrations.filter((r) => Number(r.event_id) !== Number(id));
    writeJsonStore(store);
    return store.events.length < before;
  },

  async registerForEvent(data) {
    const cleanPrn = String(data.prn_number).trim().toUpperCase();
    if (mode === 'mysql') {
      const [existing] = await pool.query(
        'SELECT * FROM event_registrations WHERE event_id = ? AND UPPER(prn_number) = ? LIMIT 1',
        [data.event_id, cleanPrn]
      );
      if (existing.length) {
        const err = new Error('This PRN is already registered for this event.');
        err.status = 409;
        throw err;
      }
      const ticketCode = `MGMCEN-EVT-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;
      const [res] = await pool.query(
        `INSERT INTO event_registrations (ticket_code, event_id, user_id, full_name, prn_number, email, phone, branch, academic_year, team_name, remarks)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          ticketCode,
          data.event_id,
          data.user_id || null,
          data.full_name,
          cleanPrn,
          data.email.toLowerCase(),
          data.phone,
          data.branch,
          data.academic_year,
          data.team_name || null,
          data.remarks || null,
        ]
      );
      const [rows] = await pool.query('SELECT * FROM event_registrations WHERE id = ?', [res.insertId]);
      return rows[0];
    }
    const store = readJsonStore();
    const dup = store.event_registrations.find(
      (r) => Number(r.event_id) === Number(data.event_id) && r.prn_number.toUpperCase() === cleanPrn
    );
    if (dup) {
      const err = new Error('This PRN is already registered for this event.');
      err.status = 409;
      throw err;
    }
    const id = nextId(store.event_registrations);
    const ticketCode = `MGMCEN-EVT-2026-${String(1000 + id)}`;
    const reg = {
      id,
      ticket_code: ticketCode,
      event_id: Number(data.event_id),
      user_id: data.user_id || null,
      full_name: data.full_name,
      prn_number: cleanPrn,
      email: data.email.toLowerCase(),
      phone: data.phone,
      branch: data.branch,
      academic_year: data.academic_year,
      team_name: data.team_name || null,
      remarks: data.remarks || null,
      registered_at: new Date().toISOString(),
    };
    store.event_registrations.push(reg);
    writeJsonStore(store);
    return reg;
  },

  async listEventRegistrations({ event_id, user_id } = {}) {
    if (mode === 'mysql') {
      const clauses = [];
      const params = [];
      if (event_id) {
        clauses.push('r.event_id = ?');
        params.push(event_id);
      }
      if (user_id) {
        clauses.push('r.user_id = ?');
        params.push(user_id);
      }
      const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
      const [rows] = await pool.query(
        `SELECT r.*, e.title AS event_title, e.event_date, e.venue, e.event_time
         FROM event_registrations r JOIN events e ON r.event_id = e.id ${where}
         ORDER BY r.registered_at DESC`,
        params
      );
      return rows.map((r) => ({ ...r, event_date: formatDateOnly(r.event_date) }));
    }
    const store = readJsonStore();
    return store.event_registrations
      .filter((r) => (!event_id || Number(r.event_id) === Number(event_id)) && (!user_id || Number(r.user_id) === Number(user_id)))
      .map((r) => {
        const ev = store.events.find((e) => Number(e.id) === Number(r.event_id));
        return {
          ...r,
          event_title: ev ? ev.title : 'Event',
          event_date: ev ? formatDateOnly(ev.event_date) : '',
          venue: ev ? ev.venue : '',
          event_time: ev ? ev.event_time : '',
        };
      })
      .sort((a, b) => new Date(b.registered_at) - new Date(a.registered_at));
  },

  // ---------------- EXAMS ----------------
  async listExams({ branch, academic_year } = {}) {
    let rows;
    if (mode === 'mysql') {
      const [res] = await pool.query('SELECT * FROM exams ORDER BY exam_date ASC');
      rows = res.map((r) => ({ ...r, exam_date: formatDateOnly(r.exam_date) }));
    } else {
      rows = readJsonStore().exams
        .map((r) => ({ ...r, exam_date: formatDateOnly(r.exam_date) }))
        .sort((a, b) => new Date(a.exam_date) - new Date(b.exam_date));
    }
    if (branch && branch !== 'ALL') rows = rows.filter((r) => r.branch === branch);
    if (academic_year && academic_year !== 'ALL') rows = rows.filter((r) => r.academic_year === academic_year);
    return rows;
  },

  async createExam(data) {
    if (mode === 'mysql') {
      const [res] = await pool.query(
        `INSERT INTO exams (exam_name, subject_code, subject_name, branch, academic_year, semester, exam_date, exam_time, room_no, instructions)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.exam_name,
          data.subject_code,
          data.subject_name,
          data.branch,
          data.academic_year,
          data.semester,
          formatDateOnly(data.exam_date),
          data.exam_time,
          data.room_no,
          data.instructions || null,
        ]
      );
      const [rows] = await pool.query('SELECT * FROM exams WHERE id = ?', [res.insertId]);
      return { ...rows[0], exam_date: formatDateOnly(rows[0].exam_date) };
    }
    const store = readJsonStore();
    const item = {
      id: nextId(store.exams),
      exam_name: data.exam_name,
      subject_code: data.subject_code,
      subject_name: data.subject_name,
      branch: data.branch,
      academic_year: data.academic_year,
      semester: data.semester,
      exam_date: formatDateOnly(data.exam_date),
      exam_time: data.exam_time,
      room_no: data.room_no,
      instructions: data.instructions || null,
      created_at: new Date().toISOString(),
    };
    store.exams.push(item);
    writeJsonStore(store);
    return item;
  },

  async deleteExam(id) {
    if (mode === 'mysql') {
      const [res] = await pool.query('DELETE FROM exams WHERE id = ?', [id]);
      return res.affectedRows > 0;
    }
    const store = readJsonStore();
    const before = store.exams.length;
    store.exams = store.exams.filter((e) => Number(e.id) !== Number(id));
    writeJsonStore(store);
    return store.exams.length < before;
  },

  // ---------------- PLACEMENTS ----------------
  async listPlacements() {
    if (mode === 'mysql') {
      const [rows] = await pool.query(
        `SELECT p.*, COUNT(a.id) AS applicant_count
         FROM placements p LEFT JOIN placement_applications a ON p.id = a.placement_id
         GROUP BY p.id ORDER BY p.drive_date ASC`
      );
      return rows.map((p) => ({
        ...p,
        drive_date: formatDateOnly(p.drive_date),
        deadline_date: formatDateOnly(p.deadline_date),
        applicant_count: Number(p.applicant_count || 0),
      }));
    }
    const store = readJsonStore();
    return store.placements
      .map((p) => ({
        ...p,
        drive_date: formatDateOnly(p.drive_date),
        deadline_date: formatDateOnly(p.deadline_date),
        applicant_count: store.placement_applications.filter((a) => Number(a.placement_id) === Number(p.id)).length,
      }))
      .sort((a, b) => new Date(a.drive_date) - new Date(b.drive_date));
  },

  async createPlacement(data) {
    if (mode === 'mysql') {
      const [res] = await pool.query(
        `INSERT INTO placements (company_name, role_title, package_lpa, eligible_branches, min_cgpa, drive_date, deadline_date, location, description, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.company_name,
          data.role_title,
          data.package_lpa,
          data.eligible_branches,
          Number(data.min_cgpa || 6.0),
          formatDateOnly(data.drive_date),
          formatDateOnly(data.deadline_date || data.drive_date),
          data.location,
          data.description,
          data.status || 'open',
        ]
      );
      const list = await this.listPlacements();
      return list.find((x) => Number(x.id) === res.insertId);
    }
    const store = readJsonStore();
    const item = {
      id: nextId(store.placements),
      company_name: data.company_name,
      role_title: data.role_title,
      package_lpa: data.package_lpa,
      eligible_branches: data.eligible_branches,
      min_cgpa: Number(data.min_cgpa || 6.0),
      drive_date: formatDateOnly(data.drive_date),
      deadline_date: formatDateOnly(data.deadline_date || data.drive_date),
      location: data.location,
      description: data.description,
      status: data.status || 'open',
      created_at: new Date().toISOString(),
    };
    store.placements.push(item);
    writeJsonStore(store);
    return { ...item, applicant_count: 0 };
  },

  async deletePlacement(id) {
    if (mode === 'mysql') {
      const [res] = await pool.query('DELETE FROM placements WHERE id = ?', [id]);
      return res.affectedRows > 0;
    }
    const store = readJsonStore();
    const before = store.placements.length;
    store.placements = store.placements.filter((p) => Number(p.id) !== Number(id));
    store.placement_applications = store.placement_applications.filter((a) => Number(a.placement_id) !== Number(id));
    writeJsonStore(store);
    return store.placements.length < before;
  },

  async applyPlacement(data) {
    if (mode === 'mysql') {
      const [dup] = await pool.query(
        'SELECT id FROM placement_applications WHERE placement_id = ? AND user_id = ? LIMIT 1',
        [data.placement_id, data.user_id]
      );
      if (dup.length) {
        const err = new Error('You have already applied for this placement drive.');
        err.status = 409;
        throw err;
      }
      const [res] = await pool.query(
        `INSERT INTO placement_applications (placement_id, user_id, full_name, prn_number, email, branch, cgpa, skills)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [data.placement_id, data.user_id, data.full_name, data.prn_number, data.email, data.branch, Number(data.cgpa), data.skills || '']
      );
      const [rows] = await pool.query('SELECT * FROM placement_applications WHERE id = ?', [res.insertId]);
      return rows[0];
    }
    const store = readJsonStore();
    const dup = store.placement_applications.find(
      (a) => Number(a.placement_id) === Number(data.placement_id) && Number(a.user_id) === Number(data.user_id)
    );
    if (dup) {
      const err = new Error('You have already applied for this placement drive.');
      err.status = 409;
      throw err;
    }
    const app = {
      id: nextId(store.placement_applications),
      placement_id: Number(data.placement_id),
      user_id: Number(data.user_id),
      full_name: data.full_name,
      prn_number: data.prn_number,
      email: data.email,
      branch: data.branch,
      cgpa: Number(data.cgpa),
      skills: data.skills || '',
      applied_at: new Date().toISOString(),
    };
    store.placement_applications.push(app);
    writeJsonStore(store);
    return app;
  },

  async listPlacementApplications({ user_id, placement_id } = {}) {
    if (mode === 'mysql') {
      const clauses = [];
      const params = [];
      if (user_id) {
        clauses.push('a.user_id = ?');
        params.push(user_id);
      }
      if (placement_id) {
        clauses.push('a.placement_id = ?');
        params.push(placement_id);
      }
      const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
      const [rows] = await pool.query(
        `SELECT a.*, p.company_name, p.role_title, p.drive_date
         FROM placement_applications a JOIN placements p ON a.placement_id = p.id ${where}
         ORDER BY a.applied_at DESC`,
        params
      );
      return rows.map((r) => ({ ...r, drive_date: formatDateOnly(r.drive_date) }));
    }
    const store = readJsonStore();
    return store.placement_applications
      .filter((a) => (!user_id || Number(a.user_id) === Number(user_id)) && (!placement_id || Number(a.placement_id) === Number(placement_id)))
      .map((a) => {
        const pl = store.placements.find((p) => Number(p.id) === Number(a.placement_id));
        return {
          ...a,
          company_name: pl ? pl.company_name : 'Company',
          role_title: pl ? pl.role_title : '',
          drive_date: pl ? formatDateOnly(pl.drive_date) : '',
        };
      });
  },

  // ---------------- CONTACT MESSAGES ----------------
  async createContactMessage(data) {
    if (mode === 'mysql') {
      const [res] = await pool.query(
        'INSERT INTO contact_messages (name, email, branch, subject, message) VALUES (?, ?, ?, ?, ?)',
        [data.name, data.email, data.branch || 'GENERAL', data.subject, data.message]
      );
      const [rows] = await pool.query('SELECT * FROM contact_messages WHERE id = ?', [res.insertId]);
      return rows[0];
    }
    const store = readJsonStore();
    const item = {
      id: nextId(store.contact_messages),
      name: data.name,
      email: data.email,
      branch: data.branch || 'GENERAL',
      subject: data.subject,
      message: data.message,
      status: 'new',
      created_at: new Date().toISOString(),
    };
    store.contact_messages.push(item);
    writeJsonStore(store);
    return item;
  },

  async listContactMessages() {
    if (mode === 'mysql') {
      const [rows] = await pool.query('SELECT * FROM contact_messages ORDER BY created_at DESC');
      return rows;
    }
    return [...readJsonStore().contact_messages].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  async resolveContactMessage(id) {
    if (mode === 'mysql') {
      await pool.query("UPDATE contact_messages SET status = 'resolved' WHERE id = ?", [id]);
      const [rows] = await pool.query('SELECT * FROM contact_messages WHERE id = ?', [id]);
      return rows[0] || null;
    }
    const store = readJsonStore();
    const msg = store.contact_messages.find((m) => Number(m.id) === Number(id));
    if (!msg) return null;
    msg.status = 'resolved';
    writeJsonStore(store);
    return msg;
  },

  // ---------------- ADMIN OVERVIEW ----------------
  async getDashboardSummary() {
    const [notices, events, exams, placements, users, registrations, messages, applications] = await Promise.all([
      this.listNotices({}),
      this.listEvents(),
      this.listExams({}),
      this.listPlacements(),
      this.listUsers({}),
      this.listEventRegistrations({}),
      this.listContactMessages(),
      this.listPlacementApplications({}),
    ]);

    return {
      storageMode: mode,
      totalNotices: notices.length,
      urgentNotices: notices.filter((n) => n.priority === 'urgent').length,
      totalEvents: events.length,
      totalEventRegistrations: registrations.length,
      totalExams: exams.length,
      totalPlacements: placements.length,
      totalPlacementApplications: applications.length,
      totalStudents: users.filter((u) => u.role === 'student').length,
      pendingFaculty: users.filter((u) => u.role === 'faculty' && !u.is_approved).length,
      unreadMessages: messages.filter((m) => m.status === 'new').length,
    };
  },
};

module.exports = {
  initDatabase,
  getStorageMode,
  db,
};
