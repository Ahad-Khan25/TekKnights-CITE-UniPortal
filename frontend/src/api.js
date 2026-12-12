const TOKEN_KEY = 'uc_token';
const USER_KEY = 'uc_user';

export const storage = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  getUser: () => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  save: (token, user) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

export async function api(path, { method = 'GET', body, headers = {}, skipAuthRedirect = false } = {}) {
  const token = storage.getToken();
  const reqHeaders = { ...headers };
  if (token) reqHeaders.Authorization = `Bearer ${token}`;
  if (body !== undefined) reqHeaders['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: reqHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    const err = new Error('Something went wrong. Please try again.');
    err.status = 0;
    err.code = 'NETWORK_ERROR';
    throw err;
  }

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && !skipAuthRedirect && !path.startsWith('/auth/login')) {
      storage.clear();
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }
    const errObj = (data && data.error) || {};
    const message =
      res.status >= 500
        ? 'Something went wrong. Please try again.'
        : errObj.message || 'Something went wrong. Please try again.';
    const err = new Error(message);
    err.status = res.status;
    err.code = errObj.code || 'ERROR';
    err.data = errObj;
    throw err;
  }

  return data;
}

export async function downloadCsv(path, fallbackFilename = 'export.csv') {
  const token = storage.getToken();
  const res = await fetch(`/api${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    let msg = 'Could not download CSV.';
    try {
      const j = await res.json();
      if (j?.error?.message) msg = j.error.message;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  const blob = await res.blob();
  const cd = res.headers.get('Content-Disposition') || '';
  const match = cd.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : fallbackFilename;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function fmtDateTime(val) {
  if (!val) return '—';
  return new Date(val).toLocaleString('en-GB', {
    timeZone: 'Asia/Karachi',
    dateStyle: 'medium',
    timeStyle: 'short',
  }) + ' PKT';
}

export function fmtDate(val) {
  if (!val) return '—';
  // If YYYY-MM-DD, format cleanly in Asia/Karachi
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(val))
    ? new Date(`${val}T00:00:00+05:00`)
    : new Date(val);
  return d.toLocaleDateString('en-GB', {
    timeZone: 'Asia/Karachi',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function fmtRs(amount) {
  if (amount == null) return '—';
  return `Rs. ${Number(amount).toLocaleString('en-PK')}`;
}
