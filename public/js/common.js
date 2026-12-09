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
  window.__toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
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
  const opts = { credentials: 'same-origin', cache: 'no-store', ...options };
  if (opts.body && typeof opts.body !== 'string') {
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
  try {
    const data = await apiFetch('/api/auth/me');
    window.currentUser = data.authenticated ? data.user : null;

    if (navAuth) {
      if (window.currentUser) {
        const isAdmin = window.currentUser.role === 'admin';
        navAuth.innerHTML = `
          ${isAdmin ? '<a href="/admin.html" class="nav-btn">Admin Panel</a>' : ''}
          <a href="/profile.html" class="nav-btn nav-btn-primary">${escapeHtml(window.currentUser.full_name.split(' ')[0])}</a>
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
    return data;
  } catch {
    return { authenticated: false, user: null };
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initAuthNav();
});
