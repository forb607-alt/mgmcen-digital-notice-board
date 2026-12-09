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
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

function readJsonStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_PATH)) {
    const seed = buildInitialSeedData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
}

function writeJsonStore(store) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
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
      `INSERT INTO users (id, full_name, email, prn_number, phone, branch, academic_year, role, password_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [u.id, u.full_name, u.email, u.prn_number, u.phone, u.branch, u.academic_year, u.role, u.password_hash]
    );
  }
  for (const n of seed.notices) {
    await conn.query(
      `INSERT INTO notices (id, title, summary, content, category, branch, notice_date, posted_by_name)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [n.id, n.title, n.summary, n.content, n.category, n.branch, n.notice_date, n.posted_by_name]
    );
  }
  for (const ev of seed.events) {
    await conn.query(
      `INSERT INTO events (id, title, description, event_date, event_time, venue, organizer, max_seats)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [ev.id, ev.title, ev.description, ev.event_date, ev.event_time, ev.venue, ev.organizer, ev.max_seats]
    );
  }
  for (const er of seed.event_registrations) {
    await conn.query(
      `INSERT INTO event_registrations (id, ticket_code, event_id, user_id, full_name, prn_number, email, phone, branch, academic_year)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [er.id, er.ticket_code, er.event_id, er.user_id, er.full_name, er.prn_number, er.email, er.phone, er.branch, er.academic_year]
    );
  }
  for (const cm of seed.contact_messages) {
    await conn.query(
      `INSERT INTO contact_messages (id, name, email, subject, message) VALUES (?, ?, ?, ?, ?)`,
      [cm.id, cm.name, cm.email, cm.subject, cm.message]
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
    if (requestedMode === 'mysql') throw err;
    console.warn(`[DB] MySQL unavailable (${err.message}). Using local JSON store.`);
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
    return readJsonStore().users.find((u) => u.email.toLowerCase() === clean) || null;
  },

  async findUserByPrn(prn) {
    if (!prn) return null;
    const clean = String(prn).trim().toUpperCase();
    if (mode === 'mysql') {
      const [rows] = await pool.query('SELECT * FROM users WHERE UPPER(prn_number) = ? LIMIT 1', [clean]);
      return rows[0] || null;
    }
    return readJsonStore().users.find((u) => (u.prn_number || '').toUpperCase() === clean) || null;
  },

  async findUserById(id) {
    if (mode === 'mysql') {
      const [rows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
      return rows[0] || null;
    }
    return readJsonStore().users.find((u) => Number(u.id) === Number(id)) || null;
  },

  async createUser(data) {
    if (mode === 'mysql') {
      const [res] = await pool.query(
        `INSERT INTO users (full_name, email, prn_number, phone, branch, academic_year, role, password_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [data.full_name, data.email.toLowerCase(), data.prn_number || null, data.phone, data.branch, data.academic_year, data.role || 'student', data.password_hash]
      );
      return this.findUserById(res.insertId);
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
      role: data.role || 'student',
      password_hash: data.password_hash,
      created_at: new Date().toISOString(),
    };
    store.users.push(user);
    writeJsonStore(store);
    return user;
  },

  async listUsers() {
    if (mode === 'mysql') {
      const [rows] = await pool.query('SELECT * FROM users ORDER BY created_at DESC');
      return rows;
    }
    return readJsonStore().users;
  },

  // ---------------- NOTICES ----------------
  async listNotices({ category } = {}) {
    let list;
    if (mode === 'mysql') {
      const [rows] = await pool.query('SELECT * FROM notices ORDER BY notice_date DESC, id DESC');
      list = rows.map((r) => ({ ...r, notice_date: formatDateOnly(r.notice_date) }));
    } else {
      list = readJsonStore().notices
        .map((r) => ({ ...r, notice_date: formatDateOnly(r.notice_date) }))
        .sort((a, b) => new Date(b.notice_date) - new Date(a.notice_date) || b.id - a.id);
    }
    if (category && category !== 'ALL') {
      list = list.filter((n) => n.category.toLowerCase() === category.toLowerCase());
    }
    return list;
  },

  async getNoticeById(id) {
    if (mode === 'mysql') {
      const [rows] = await pool.query('SELECT * FROM notices WHERE id = ? LIMIT 1', [id]);
      return rows[0] ? { ...rows[0], notice_date: formatDateOnly(rows[0].notice_date) } : null;
    }
    const notice = readJsonStore().notices.find((n) => Number(n.id) === Number(id));
    return notice ? { ...notice, notice_date: formatDateOnly(notice.notice_date) } : null;
  },

  async createNotice(data) {
    const noticeDate = formatDateOnly(data.notice_date || new Date());
    if (mode === 'mysql') {
      const [res] = await pool.query(
        `INSERT INTO notices (title, summary, content, category, branch, notice_date, posted_by_name)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [data.title, data.summary, data.content, data.category, data.branch || 'ALL', noticeDate, data.posted_by_name || 'Admin']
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
      notice_date: noticeDate,
      posted_by_name: data.posted_by_name || 'Admin',
      created_at: new Date().toISOString(),
    };
    store.notices.push(item);
    writeJsonStore(store);
    return item;
  },

  async deleteNotice(id) {
    if (mode === 'mysql') {
      const [res] = await pool.query('DELETE FROM notices WHERE id = ?', [id]);
      return res.affectedRows > 0;
    }
    const store = readJsonStore();
    const before = store.notices.length;
    store.notices = store.notices.filter((n) => Number(n.id) !== Number(id));
    writeJsonStore(store);
    return store.notices.length < before;
  },

  async getNoticeStats() {
    const notices = await this.listNotices({});
    const counts = { Academic: 0, Examination: 0, Events: 0, General: 0, total: notices.length };
    for (const n of notices) {
      if (counts[n.category] !== undefined) counts[n.category] += 1;
    }
    const latestDate = notices.length ? notices[0].notice_date : formatDateOnly(new Date());
    return { counts, latestDate };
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
        registered_count: Number(e.registered_count || 0),
      }));
    }
    const store = readJsonStore();
    return store.events
      .map((e) => ({
        ...e,
        event_date: formatDateOnly(e.event_date),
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
        `INSERT INTO events (title, description, event_date, event_time, venue, organizer, max_seats)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [data.title, data.description, formatDateOnly(data.event_date), data.event_time, data.venue, data.organizer, Number(data.max_seats || 100)]
      );
      return this.getEventById(res.insertId);
    }
    const store = readJsonStore();
    const item = {
      id: nextId(store.events),
      title: data.title,
      description: data.description,
      event_date: formatDateOnly(data.event_date),
      event_time: data.event_time,
      venue: data.venue,
      organizer: data.organizer,
      max_seats: Number(data.max_seats || 100),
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
        'SELECT id FROM event_registrations WHERE event_id = ? AND UPPER(prn_number) = ? LIMIT 1',
        [data.event_id, cleanPrn]
      );
      if (existing.length) {
        const err = new Error('This PRN is already registered for this event.');
        err.status = 409;
        throw err;
      }
      const ticketCode = `MGMCEN-EVT-${Math.floor(1000 + Math.random() * 9000)}`;
      const [res] = await pool.query(
        `INSERT INTO event_registrations (ticket_code, event_id, user_id, full_name, prn_number, email, phone, branch, academic_year)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [ticketCode, data.event_id, data.user_id || null, data.full_name, cleanPrn, data.email.toLowerCase(), data.phone, data.branch, data.academic_year]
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
    const reg = {
      id,
      ticket_code: `MGMCEN-EVT-${1000 + id}`,
      event_id: Number(data.event_id),
      user_id: data.user_id || null,
      full_name: data.full_name,
      prn_number: cleanPrn,
      email: data.email.toLowerCase(),
      phone: data.phone,
      branch: data.branch,
      academic_year: data.academic_year,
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
        `SELECT r.*, e.title AS event_title, e.event_date, e.venue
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
        return { ...r, event_title: ev ? ev.title : 'Event', event_date: ev ? formatDateOnly(ev.event_date) : '', venue: ev ? ev.venue : '' };
      });
  },

  // ---------------- CONTACT MESSAGES ----------------
  async createContactMessage(data) {
    if (mode === 'mysql') {
      const [res] = await pool.query(
        'INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
        [data.name, data.email, data.subject, data.message]
      );
      const [rows] = await pool.query('SELECT * FROM contact_messages WHERE id = ?', [res.insertId]);
      return rows[0];
    }
    const store = readJsonStore();
    const item = {
      id: nextId(store.contact_messages),
      name: data.name,
      email: data.email,
      subject: data.subject,
      message: data.message,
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
};

module.exports = { initDatabase, getStorageMode, db };
