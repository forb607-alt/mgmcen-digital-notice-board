const BRANCH_LABELS = {
  ALL: 'All Branches',
  CSE: 'Computer Science & Engineering (CSE)',
  CS_AIML: 'Computer Science & AIML',
  IT: 'Information Technology (IT)',
  ENTC: 'Electronics & Telecom (ENTC)',
  MECH: 'Mechanical Engineering',
  CIVIL: 'Civil Engineering',
  ADMIN: 'Administration',
};

const YEAR_LABELS = {
  ALL: 'All Years',
  FY: 'First Year (FY)',
  SY: 'Second Year (SY)',
  TY: 'Third Year (TY)',
  FINAL: 'Final Year (B.Tech)',
  FACULTY: 'Faculty / Staff',
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBranch(code) {
  return BRANCH_LABELS[code] || code || 'General';
}

function formatYear(code) {
  return YEAR_LABELS[code] || code || '';
}

function splitDateParts(dateStr) {
  if (!dateStr) return { day: '--', month: '---', full: '' };
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return { day: '--', month: '---', full: dateStr };
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return {
    day: String(d.getDate()).padStart(2, '0'),
    month: months[d.getMonth()],
    full: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
  };
}

function showToast(msg) {
  let toast = document.getElementById('global-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'global-toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 3200);
}

function showAlert(elId, message, type = 'error') {
  const el = document.getElementById(elId);
  if (!el) return;
  el.className = `alert show ${type === 'success' ? 'alert-success' : 'alert-error'}`;
  el.textContent = message;
}

function clearAlert(elId) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.className = 'alert';
  el.textContent = '';
}

async function apiFetch(url, options = {}) {
  const opts = { credentials: 'same-origin', ...options };
  if (opts.body && !(opts.body instanceof FormData) && typeof opts.body !== 'string') {
    opts.headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    opts.body = JSON.stringify(opts.body);
  }
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

window.currentUser = null;

async function initAuthNav() {
  const navAuth = document.getElementById('nav-auth-controls');
  const topStatus = document.getElementById('top-user-status');
  try {
    const data = await apiFetch('/api/auth/me');
    window.currentUser = data.authenticated ? data.user : null;

    if (navAuth) {
      if (window.currentUser) {
        const isStaff = ['admin', 'faculty'].includes(window.currentUser.role) && window.currentUser.is_approved;
        navAuth.innerHTML = `
          ${isStaff ? '<a href="/admin.html" class="nav-btn">Dashboard</a>' : ''}
          <a href="/profile.html" class="nav-btn nav-btn-primary">${escapeHtml(window.currentUser.full_name.split(' ')[0])} (${escapeHtml(window.currentUser.role.toUpperCase())})</a>
          <button type="button" class="nav-btn" id="logout-btn">Logout</button>
        `;
        document.getElementById('logout-btn')?.addEventListener('click', async () => {
          await apiFetch('/api/auth/logout', { method: 'POST' });
          window.location.href = '/';
        });
      } else {
        navAuth.innerHTML = `
          <a href="/login.html" class="nav-btn">Login</a>
          <a href="/register.html" class="nav-btn nav-btn-primary">Register</a>
        `;
      }
    }

    if (topStatus) {
      topStatus.textContent = window.currentUser
        ? `Signed in: ${window.currentUser.full_name} (${formatBranch(window.currentUser.branch)})`
        : 'Student & Faculty Portal';
    }
    return data;
  } catch {
    return { authenticated: false, user: null };
  }
}

async function initTicker() {
  const ticker = document.getElementById('urgent-ticker-text');
  if (!ticker) return;
  try {
    const { notices } = await apiFetch('/api/notices?priority=urgent&limit=3');
    if (notices && notices.length) {
      ticker.innerHTML = notices
        .map((n) => `<a href="/notices.html?id=${n.id}" style="color:inherit;margin-right:28px;">• [${escapeHtml(n.category)}] ${escapeHtml(n.title)} (${escapeHtml(n.notice_date)})</a>`)
        .join('');
    } else {
      ticker.textContent = 'Welcome to MGMCEN Digital Notice Board — Academic Year 2026-27.';
    }
  } catch {
    ticker.textContent = 'MGMCEN Digital Notice Board — Academic Year 2026-27.';
  }
}

function getBranchOptionsHtml(includeAll = false) {
  return `
    ${includeAll ? '<option value="ALL">All Branches</option>' : '<option value="">-- Select Branch --</option>'}
    <option value="CSE">Computer Science & Engineering (CSE)</option>
    <option value="CS_AIML">Computer Science & AIML (CS & AIML)</option>
    <option value="IT">Information Technology (IT)</option>
    <option value="ENTC">Electronics & Telecommunication (ENTC)</option>
    <option value="MECH">Mechanical Engineering</option>
    <option value="CIVIL">Civil Engineering</option>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  initAuthNav();
  initTicker();
});
