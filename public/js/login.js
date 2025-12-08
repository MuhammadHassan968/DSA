async function api(path, opts = {}) {
  const res = await fetch(path, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

document.getElementById('loginForm').onsubmit = async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = Object.fromEntries(fd.entries());
  try {
    const user = await api('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) });
    if (user.role === 'admin') location.href = '/admin.html';
    else location.href = '/';
  } catch (err) {
    // Use custom dialog if available, otherwise fallback to alert
    if (typeof showDialog === 'function') {
      showDialog('Login Failed', err.message);
    } else {
      alert('Login failed: ' + err.message);
    }
  }
};
