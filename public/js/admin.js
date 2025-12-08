// --- Custom Dialog ---
function showDialog(title, message, onConfirm = null, showCancel = false) {
  const existing = document.getElementById('customDialog');
  if (existing) existing.remove();

  const dialog = document.createElement('div');
  dialog.id = 'customDialog';
  dialog.className = 'fixed inset-0 z-[100] flex items-center justify-center px-4';
  dialog.innerHTML = `
    <div class="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity opacity-0" id="dialogBackdrop"></div>
    <div class="bg-white p-8 md:p-10 shadow-2xl max-w-md w-full relative z-10 transform scale-95 opacity-0 transition-all duration-300 border border-gray-100" id="dialogContent">
      <h3 class="text-2xl font-serif font-bold mb-4 text-brand-dark">${title}</h3>
      <p class="text-gray-600 mb-8 leading-relaxed">${message}</p>
      <div class="flex justify-end gap-4">
        ${showCancel ? `<button id="dialogCancel" class="px-6 py-3 text-xs uppercase tracking-widest font-bold text-gray-500 hover:text-black transition-colors">Cancel</button>` : ''}
        <button id="dialogOk" class="bg-brand-dark text-white px-8 py-3 text-xs uppercase tracking-widest font-bold hover:bg-brand-gold transition-colors shadow-lg">
          ${showCancel ? 'Confirm' : 'Close'}
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(dialog);

  requestAnimationFrame(() => {
    document.getElementById('dialogBackdrop').classList.remove('opacity-0');
    document.getElementById('dialogContent').classList.remove('scale-95', 'opacity-0');
  });

  const close = () => {
    document.getElementById('dialogBackdrop').classList.add('opacity-0');
    document.getElementById('dialogContent').classList.add('scale-95', 'opacity-0');
    setTimeout(() => dialog.remove(), 300);
  };

  document.getElementById('dialogOk').onclick = () => {
    close();
    if (onConfirm) onConfirm();
  };

  if (showCancel) {
    document.getElementById('dialogCancel').onclick = close;
  }
}

function showPrompt(title, message, onConfirm) {
  const existing = document.getElementById('customDialog');
  if (existing) existing.remove();

  const dialog = document.createElement('div');
  dialog.id = 'customDialog';
  dialog.className = 'fixed inset-0 z-[100] flex items-center justify-center px-4';
  dialog.innerHTML = `
    <div class="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity opacity-0" id="dialogBackdrop"></div>
    <div class="bg-white p-8 md:p-10 shadow-2xl max-w-md w-full relative z-10 transform scale-95 opacity-0 transition-all duration-300 border border-gray-100" id="dialogContent">
      <h3 class="text-2xl font-serif font-bold mb-4 text-brand-dark">${title}</h3>
      <p class="text-gray-600 mb-4 leading-relaxed">${message}</p>
      <input type="text" id="promptInput" class="w-full border-b border-gray-300 py-2 outline-none focus:border-brand-gold transition-colors mb-8" autofocus />
      <div class="flex justify-end gap-4">
        <button id="dialogCancel" class="px-6 py-3 text-xs uppercase tracking-widest font-bold text-gray-500 hover:text-black transition-colors">Cancel</button>
        <button id="dialogOk" class="bg-brand-dark text-white px-8 py-3 text-xs uppercase tracking-widest font-bold hover:bg-brand-gold transition-colors shadow-lg">Confirm</button>
      </div>
    </div>
  `;
  document.body.appendChild(dialog);

  const input = document.getElementById('promptInput');
  input.focus();

  requestAnimationFrame(() => {
    document.getElementById('dialogBackdrop').classList.remove('opacity-0');
    document.getElementById('dialogContent').classList.remove('scale-95', 'opacity-0');
  });

  const close = () => {
    document.getElementById('dialogBackdrop').classList.add('opacity-0');
    document.getElementById('dialogContent').classList.add('scale-95', 'opacity-0');
    setTimeout(() => dialog.remove(), 300);
  };

  document.getElementById('dialogOk').onclick = () => {
    const val = input.value;
    if (val) {
      close();
      onConfirm(val);
    }
  };

  input.onkeypress = (e) => {
    if (e.key === 'Enter') document.getElementById('dialogOk').click();
  };

  document.getElementById('dialogCancel').onclick = close;
}

async function api(path, opts = {}) {
  const res = await fetch(path, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...opts });
  if (!res.ok) throw new Error((await res.json()).error || 'Request failed');
  return res.json();
}

// Check authentication on page load
async function checkAuth() {
  try {
    const { user } = await api('/api/auth/me');
    if (!user || user.role !== 'admin') {
      window.location.replace('/login.html');
    }
  } catch (e) {
    window.location.replace('/login.html');
  }
}
checkAuth();

async function loadProducts() {
  const list = document.getElementById('productList');
  const products = await api('/api/products');
  list.innerHTML = '';
  products.forEach(p => {
    const el = document.createElement('div');
    el.className = 'bg-white p-4 rounded shadow';
    el.innerHTML = `
      <div class='flex gap-3'>
        <img src='${p.image_url || 'https://via.placeholder.com/150x100'}' class='w-36 h-24 object-cover rounded'/>
        <div class='flex-1'>
          <div class='font-semibold'>${p.name}</div>
          <div class='text-sm text-gray-600'>${p.category || ''}</div>
          <div class='font-bold'>$${Number(p.price).toFixed(2)} · Stock: ${p.stock}</div>
          <div class='mt-2 flex gap-2'>
            <button data-id='${p.id}' class='edit px-2 py-1 bg-blue-600 text-white rounded text-sm'>Edit</button>
            <button data-id='${p.id}' class='reviews px-2 py-1 bg-gray-600 text-white rounded text-sm'>Reviews</button>
            <button data-id='${p.id}' class='del px-2 py-1 bg-red-600 text-white rounded text-sm'>Delete</button>
          </div>
        </div>
      </div>`;
    list.appendChild(el);
  });
  list.querySelectorAll('.del').forEach(btn => btn.onclick = async (e) => {
    const id = e.target.getAttribute('data-id');
    showDialog('Delete Product', 'Are you sure you want to delete this product?', async () => {
      await api(`/api/products/${id}`, { method: 'DELETE' });
      loadProducts();
    }, true);
  });
  list.querySelectorAll('.edit').forEach(btn => btn.onclick = async (e) => {
    const id = e.target.getAttribute('data-id');
    showPrompt('Update Price', 'Enter new price:', (price) => {
      showPrompt('Update Stock', 'Enter new stock:', async (stock) => {
        await api(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify({ price: Number(price), stock: Number(stock) }) });
        loadProducts();
      });
    });
  });
  list.querySelectorAll('.reviews').forEach(btn => btn.onclick = async (e) => {
    const id = e.target.getAttribute('data-id');
    await loadReviews(id);
  });
}

async function loadReviews(productId) {
  const modal = document.getElementById('reviewsModal');
  const container = document.getElementById('reviewsList');
  container.innerHTML = '<div class="text-center py-4">Loading...</div>';
  modal.classList.remove('hidden');
  modal.classList.add('flex');

  try {
    const reviews = await api(`/api/reviews/product/${productId}`);
    if (!reviews.length) {
      container.innerHTML = '<div class="text-center py-8 text-gray-500">No reviews yet.</div>';
      return;
    }

    container.innerHTML = reviews.map(r => `
      <div class="border-b border-gray-100 pb-4 last:border-0">
        <div class="flex justify-between items-start mb-2">
          <div>
            <div class="font-bold text-sm">${r.buyer_name}</div>
            <div class="text-xs text-gray-500">${new Date(r.created_at).toLocaleDateString()}</div>
          </div>
          <div class="flex text-brand-gold text-sm">
            ${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}
          </div>
        </div>
        <p class="text-gray-700 text-sm">${r.comment || ''}</p>
      </div>
    `).join('');
  } catch (e) {
    container.innerHTML = '<div class="text-red-600 text-center">Failed to load reviews.</div>';
  }
}

window.closeReviewsModal = () => {
  const modal = document.getElementById('reviewsModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
};

document.getElementById('createProduct').onsubmit = async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = Object.fromEntries(fd.entries());
  payload.price = Number(payload.price);
  payload.stock = Number(payload.stock);
  await api('/api/products', { method: 'POST', body: JSON.stringify(payload) });
  e.target.reset();
  loadProducts();
};

async function loadBest() {
  try {
    const rows = await api('/api/analytics/best-sellers');
    const c = document.getElementById('bestSellers');
    c.innerHTML = rows.map(r => `<div class='flex justify-between border-b py-1'><span>${r.name}</span><span>Sold: ${r.total_sold} · $${Number(r.revenue).toFixed(2)}</span></div>`).join('');
  } catch (e) {
    document.getElementById('bestSellers').innerHTML = '<div class="text-red-600">Login as admin to view.</div>';
  }
}

async function loadOrders() {
  const c = document.getElementById('orders');
  try {
    const rows = await api('/api/orders');
    c.innerHTML = rows.map(o => {
      const items = o.items || [];
      return `
      <div class='border-b py-2'>
        <div class='flex justify-between'>
          <div>
            <div class='font-semibold'>Order #${o.id} · ${o.status}</div>
            <div class='text-sm text-gray-600'>Buyer: ${o.buyer_name} (${o.buyer_email})</div>
            <div class='text-sm text-gray-600'>Total: $${Number(o.total).toFixed(2)}</div>
          </div>
          <div class='flex items-center gap-2'>
            <select class='border rounded px-2 py-1 status' data-id='${o.id}'>
              ${['pending', 'approved', 'delivered'].map(s => `<option ${s === o.status ? 'selected' : ''} value='${s}'>${s}</option>`).join('')}
            </select>
            <button class='save px-2 py-1 bg-blue-600 text-white rounded text-sm' data-id='${o.id}'>Save</button>
          </div>
        </div>
        <div class='mt-1 text-sm'>${items.map(it => `#${it.product_id} x ${it.quantity} @ $${Number(it.unit_price).toFixed(2)}`).join(' · ')}</div>
      </div>`;
    }).join('');

    // Save button handler
    c.querySelectorAll('.save').forEach(btn => btn.onclick = async (e) => {
      const id = Number(e.target.dataset.id);
      const status = c.querySelector(`.status[data-id='${id}']`).value;
      await api(`/api/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await loadOrders();
    });
  } catch (e) {
    c.innerHTML = '<div class="text-red-600">Failed to load orders.</div>';
  }
}

document.getElementById('logout').onclick = async () => {
  await api('/api/auth/logout', { method: 'POST' });
  showDialog('Logged Out', 'You have been logged out.', () => {
    window.location.replace('/'); // Redirect to index
  });
};

loadProducts();
loadBest();
loadOrders();
