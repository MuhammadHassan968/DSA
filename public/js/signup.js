async function api(path, opts = {}) {
  const res = await fetch(path, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

document.getElementById('signupForm').onsubmit = async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = Object.fromEntries(fd.entries());

  try {
    await api('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    // Use custom dialog if available, otherwise fallback to alert
    if (typeof showDialog === 'function') {
      showDialog('Welcome to SmartCart!', 'Account created successfully! Please sign in.', () => {
        location.href = '/login.html';
      });
    } else {
      alert('Account created successfully! Please sign in.');
      location.href = '/login.html';
    }
  } catch (err) {
    // Use custom dialog if available, otherwise fallback to alert
    if (typeof showDialog === 'function') {
      showDialog('Signup Failed', err.message);
    } else {
      alert('Sign up failed: ' + err.message);
    }
  }
};
