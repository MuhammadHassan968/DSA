// --- Utility Functions ---
async function api(path, opts = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...opts
  });
  if (!res.ok) throw new Error((await res.json()).error || 'Request failed');
  return res.json();
}

function handleError(error, context = '') {
  console.error(`${context} error:`, error);
  return error.message || 'An error occurred';
}

// --- Constants & Cache ---
const MAX_QUANTITY = 5;
const QUANTITY_LIMIT_MESSAGE = 'If you would like to purchase more than 5 units of this item, please email us at <a href="mailto:buymore@smartcart.com" class="text-brand-gold hover:underline font-semibold">buymore@smartcart.com</a>';

const els = {
  navbar: document.getElementById('navbar'),
  cartPanel: document.getElementById('cartPanel'),
  cartOverlay: document.getElementById('cartOverlay'),
  chatPanel: document.getElementById('chatPanel'),
  chatToggle: document.getElementById('chatToggle'),
  cartItems: document.getElementById('cartItems'),
  cartTotal: document.getElementById('cartTotal'),
  cartCount: document.getElementById('cartCount'),
  checkoutBtn: document.getElementById('checkoutBtn'),
  products: document.getElementById('products'),
  search: document.getElementById('search'),
  searchBtn: document.getElementById('searchBtn'),
  chatLog: document.getElementById('chatLog'),
  chatInput: document.getElementById('chatInput'),
  chatSend: document.getElementById('chatSend'),
  authLinks: document.getElementById('authLinks'),
  productModal: document.getElementById('productModal'),
  productModalBackdrop: document.getElementById('productModalBackdrop'),
  productModalContent: document.getElementById('productModalContent'),
  modalProductImage: document.getElementById('modalProductImage'),
  modalProductTitle: document.getElementById('modalProductTitle'),
  modalProductPrice: document.getElementById('modalProductPrice'),
  modalProductCategory: document.getElementById('modalProductCategory'),
  modalProductDescription: document.getElementById('modalProductDescription'),
  modalAddToCart: document.getElementById('modalAddToCart')
};

// --- Dialog System ---
function showDialog(title, message, onConfirm = null) {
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
        ${onConfirm ? `<button id="dialogCancel" class="px-6 py-3 text-xs uppercase tracking-widest font-bold text-gray-500 hover:text-black transition-colors">Cancel</button>` : ''}
        <button id="dialogOk" class="bg-brand-dark text-white px-8 py-3 text-xs uppercase tracking-widest font-bold hover:bg-brand-gold transition-colors shadow-lg">
          ${onConfirm ? 'Confirm' : 'Close'}
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(dialog);

  requestAnimationFrame(() => {
    document.getElementById('dialogBackdrop').classList.remove('opacity-0');
    document.getElementById('dialogContent').classList.remove('scale-95', 'opacity-0');
  });

  const closeDialog = () => {
    document.getElementById('dialogBackdrop').classList.add('opacity-0');
    document.getElementById('dialogContent').classList.add('scale-95', 'opacity-0');
    setTimeout(() => dialog.remove(), 300);
  };

  document.getElementById('dialogOk').onclick = () => {
    closeDialog();
    if (onConfirm) onConfirm();
  };

  if (onConfirm) {
    document.getElementById('dialogCancel').onclick = closeDialog;
  }
}

// --- Cart Panel Toggle ---
function toggleCart(show) {
  if (show) {
    els.cartPanel.classList.remove('translate-x-full');
    els.cartOverlay.classList.remove('hidden');
    setTimeout(() => els.cartOverlay.classList.remove('opacity-0'), 10);
  } else {
    els.cartPanel.classList.add('translate-x-full');
    els.cartOverlay.classList.add('opacity-0');
    setTimeout(() => els.cartOverlay.classList.add('hidden'), 500);
  }
}

// --- Product Modal ---
let currentModalProduct = null;

function openProductModal(product) {
  currentModalProduct = product;

  // Populate modal content
  els.modalProductImage.src = product.image_url || 'https://via.placeholder.com/600x600';
  els.modalProductImage.alt = product.name;
  els.modalProductTitle.textContent = product.name;
  els.modalProductPrice.textContent = `$${Number(product.price).toFixed(2)}`;
  els.modalProductCategory.textContent = product.category_name || product.category || 'Luxury Item';
  els.modalProductDescription.textContent = product.description || 'This exquisite item represents the pinnacle of luxury and craftsmanship. Carefully curated for discerning clients who appreciate quality and timeless elegance.';

  // Show modal with animation
  els.productModal.classList.remove('hidden');
  els.productModal.classList.add('flex');
  requestAnimationFrame(() => {
    els.productModalBackdrop.classList.remove('opacity-0');
    els.productModalContent.classList.remove('scale-95', 'opacity-0');
  });

  // Prevent body scroll
  document.body.style.overflow = 'hidden';
}

function closeProductModal() {
  els.productModalBackdrop.classList.add('opacity-0');
  els.productModalContent.classList.add('scale-95', 'opacity-0');

  setTimeout(() => {
    els.productModal.classList.add('hidden');
    els.productModal.classList.remove('flex');
    currentModalProduct = null;
    document.body.style.overflow = '';
  }, 300);
}

// --- Cart Logic ---
function getCart() {
  try {
    return JSON.parse(localStorage.getItem('cart') || '[]');
  } catch {
    return [];
  }
}

function setCart(items) {
  localStorage.setItem('cart', JSON.stringify(items));
  renderCart();
}

function validateQuantity(currentQty, addQty = 0) {
  const newQty = currentQty + addQty;
  if (newQty > MAX_QUANTITY) {
    showDialog('Maximum Quantity Reached', QUANTITY_LIMIT_MESSAGE);
    return false;
  }
  return true;
}

function addToCart(item) {
  const cart = getCart();
  const existing = cart.find(x => x.id === item.id);

  if (existing) {
    if (!validateQuantity(existing.qty, item.qty)) return;
    existing.qty += item.qty;
  } else {
    if (!validateQuantity(0, item.qty)) return;
    cart.push(item);
  }

  setCart(cart);
  toggleCart(true);
}

function removeFromCart(id) {
  setCart(getCart().filter(x => x.id !== id));
}

function updateQty(id, newQty) {
  const cart = getCart();
  const item = cart.find(x => x.id === id);
  if (item) {
    item.qty = Math.max(1, Math.min(MAX_QUANTITY, newQty | 0));
    setCart(cart);
  }
}

function renderCart() {
  const cart = getCart();

  if (cart.length === 0) {
    els.cartItems.innerHTML = '<div class="text-center text-gray-400 mt-10">Your bag is empty.</div>';
  } else {
    els.cartItems.innerHTML = cart.map(it => `
      <div class='flex gap-4'>
        <div class="w-20 h-24 bg-gray-100 flex-shrink-0 overflow-hidden">
           <img src="${it.image || 'https://via.placeholder.com/80x96?text=IMG'}" class="w-full h-full object-cover" />
        </div>
        <div class="flex-1 flex flex-col justify-between">
          <div>
            <h4 class='font-serif font-medium text-sm'>${it.name}</h4>
            <p class='text-xs text-gray-500 mt-1'>$${it.price.toFixed(2)}</p>
          </div>
          <div class='flex justify-between items-center'>
            <div class="flex items-center border border-gray-300">
              <button class="px-2 py-0.5 text-gray-500 hover:text-black qty-btn" data-id="${it.id}" data-action="dec">-</button>
              <span class="text-xs w-6 text-center">${it.qty}</span>
              <button class="px-2 py-0.5 text-gray-500 hover:text-black qty-btn" data-id="${it.id}" data-action="inc">+</button>
            </div>
            <button class='text-xs text-gray-400 hover:text-red-600 remove underline' data-id='${it.id}'>Remove</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  const total = cart.reduce((s, it) => s + it.qty * it.price, 0);
  els.cartTotal.textContent = `$${total.toFixed(2)}`;
  els.cartCount.textContent = cart.reduce((s, it) => s + it.qty, 0);

  // Attach event listeners
  els.cartItems.querySelectorAll('.remove').forEach(b =>
    b.onclick = () => removeFromCart(Number(b.dataset.id))
  );

  els.cartItems.querySelectorAll('.qty-btn').forEach(b => {
    b.onclick = () => {
      const id = Number(b.dataset.id);
      const item = getCart().find(x => x.id === id);
      if (!item) return;

      if (b.dataset.action === 'inc') {
        if (!validateQuantity(item.qty, 1)) return;
        updateQty(id, item.qty + 1);
      } else {
        updateQty(id, item.qty - 1);
      }
    };
  });
}

// --- Product Loading ---
async function loadProducts(category = '') {
  const query = els.search.value.trim();
  let url = `/api/products?`;
  if (query) url += `q=${encodeURIComponent(query)}&`;
  if (category) url += `category=${encodeURIComponent(category)}`;

  // Update dropdown text
  const dropdownBtn = document.getElementById('categoryDropdownBtn');
  if (dropdownBtn) {
    dropdownBtn.innerHTML = `
      ${category || 'View All'}
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>
    `;
  }

  try {
    const data = await api(url);

    if (data.length === 0) {
      els.products.innerHTML = '<div class="col-span-full text-center text-gray-500 py-12">No products found in this category.</div>';
      return;
    }

    els.products.innerHTML = data.map(p => `
      <div class="group cursor-pointer product-card" 
           data-product='${JSON.stringify(p).replace(/'/g, "&apos;")}'>
        <div class="relative overflow-hidden bg-gray-100 aspect-[3/4] mb-4">
          <img src="${p.image_url || 'https://via.placeholder.com/400x500'}" 
               class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
               alt="${p.name}"/>
          <button data-id="${p.id}" 
                  data-price="${p.price}" 
                  data-name="${p.name}" 
                  data-image="${p.image_url || 'https://via.placeholder.com/400x500'}" 
                  class="add-to-cart absolute bottom-0 left-0 w-full bg-white/90 backdrop-blur text-brand-dark py-3 uppercase text-xs font-bold tracking-widest translate-y-full group-hover:translate-y-0 transition-transform duration-300 hover:bg-brand-gold hover:text-white">
            Add to Bag - $${Number(p.price).toFixed(2)}
          </button>
        </div>
        <h3 class="text-lg font-serif font-medium group-hover:text-brand-gold transition-colors">${p.name}</h3>
        <p class="text-xs text-gray-500 uppercase tracking-wider mt-1">${p.category_name || p.category || 'Luxury Item'}</p>
      </div>
    `).join('');

    // Add to cart button handlers
    els.products.querySelectorAll('.add-to-cart').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        addToCart({
          id: Number(btn.dataset.id),
          name: btn.dataset.name,
          price: Number(btn.dataset.price),
          image: btn.dataset.image,
          qty: 1
        });
      };
    });

    // Product card click handlers
    els.products.querySelectorAll('.product-card').forEach(card => {
      card.onclick = (e) => {
        // Don't open modal if clicking the add to cart button
        if (e.target.closest('.add-to-cart')) return;

        const productData = card.dataset.product;
        if (productData) {
          const product = JSON.parse(productData);
          openProductModal(product);
        }
      };
    });
  } catch (e) {
    handleError(e, 'Failed to load products');
  }
}

// --- Event Listeners for Filtering ---
document.querySelectorAll('.category-filter').forEach(link => {
  link.onclick = (e) => {
    e.preventDefault();
    const category = link.dataset.category;
    loadProducts(category);
    document.getElementById('categoryDropdownMenu').classList.add('hidden');
  };
});

// Close dropdown when clicking outside
window.addEventListener('click', (e) => {
  const dropdown = document.getElementById('categoryDropdownMenu');
  const btn = document.getElementById('categoryDropdownBtn');
  if (dropdown && !dropdown.classList.contains('hidden') && !dropdown.contains(e.target) && !btn.contains(e.target)) {
    dropdown.classList.add('hidden');
  }
});

document.querySelectorAll('.collection-card').forEach(card => {
  card.onclick = () => {
    const category = card.dataset.category;
    document.getElementById('shop').scrollIntoView({ behavior: 'smooth' });
    loadProducts(category);
  };
});

// --- Chat Logic ---
async function sendChatMessage() {
  const msg = els.chatInput.value.trim();
  if (!msg) return;

  const userDiv = document.createElement('div');
  userDiv.className = 'flex justify-end';
  userDiv.innerHTML = `<div class="bg-brand-dark text-white p-3 rounded-tl-lg rounded-tr-lg rounded-bl-lg max-w-[85%] shadow-sm">${msg}</div>`;
  els.chatLog.appendChild(userDiv);
  els.chatInput.value = '';
  els.chatLog.scrollTop = els.chatLog.scrollHeight;

  try {
    const { reply } = await api('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message: msg })
    });

    const botDiv = document.createElement('div');
    botDiv.className = 'flex justify-start';
    botDiv.innerHTML = `<div class="bg-white border border-gray-200 p-3 rounded-tr-lg rounded-br-lg rounded-bl-lg max-w-[85%] shadow-sm">${reply}</div>`;
    els.chatLog.appendChild(botDiv);
    els.chatLog.scrollTop = els.chatLog.scrollHeight;
  } catch (e) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'text-center text-xs text-red-500 mt-2';
    errorDiv.textContent = 'Service unavailable';
    els.chatLog.appendChild(errorDiv);
  }
}

// --- Checkout Logic ---
const ERROR_HANDLERS = {
  'Unauthorized': () => showDialog('Unauthorized', 'Please login first', () => {
    window.location.href = '/login.html';
  }),
  'login': () => showDialog('Unauthorized', 'Please login first', () => {
    window.location.href = '/login.html';
  }),
  'Forbidden': () => showDialog('Action Forbidden', 'Admins cannot place orders. Please login as a buyer.')
};

async function handleCheckout() {
  const cart = getCart();
  if (!cart.length) return showDialog('Empty Bag', 'Your shopping bag is empty.');

  const items = cart.map(it => ({ product_id: it.id, quantity: it.qty }));

  try {
    await api('/api/orders', {
      method: 'POST',
      body: JSON.stringify({ items })
    });

    showDialog('Order Placed', 'Thank you for your purchase! Your order has been placed successfully.', () => {
      setCart([]);
      toggleCart(false);
    });
  } catch (e) {
    const errorKey = Object.keys(ERROR_HANDLERS).find(key => e.message.includes(key));
    if (errorKey) {
      ERROR_HANDLERS[errorKey]();
    } else {
      showDialog('Checkout Failed', e.message);
    }
  }
}

// --- Auth Logic ---
async function checkAuth() {
  try {
    const { user } = await api('/api/auth/me');

    if (user && els.authLinks) {
      els.authLinks.innerHTML = `
        <span class="hidden md:inline text-xs uppercase tracking-widest font-bold text-brand-gold">Hi, ${user.name || 'User'}</span>
        <a href="/orders.html" class="text-xs uppercase tracking-widest hover:text-brand-gold transition-colors">My Orders</a>
        <button id="logoutBtn" class="text-xs uppercase tracking-widest hover:text-brand-gold transition-colors">Logout</button>
      `;

      document.getElementById('logoutBtn').onclick = async () => {
        await api('/api/auth/logout', { method: 'POST' });
        localStorage.clear();
        window.location.replace('/');
      };
    }
  } catch (e) {
    handleError(e, 'Auth check failed');
  }
}

// --- Event Listeners ---
// Navbar scroll
window.addEventListener('scroll', () => {
  const scrolled = window.scrollY > 50;
  els.navbar.classList.toggle('shadow-sm', scrolled);
  els.navbar.classList.toggle('bg-white/95', scrolled);
  els.navbar.classList.toggle('glass', !scrolled);
});

// Cart toggles
document.getElementById('openCart').onclick = () => toggleCart(true);
document.getElementById('closeCart').onclick = () => toggleCart(false);
els.cartOverlay.onclick = () => toggleCart(false);

// Chat toggles
els.chatToggle.onclick = () => {
  els.chatPanel.classList.remove('hidden');
  els.chatToggle.classList.add('hidden');
};
document.getElementById('closeChat').onclick = () => {
  els.chatPanel.classList.add('hidden');
  els.chatToggle.classList.remove('hidden');
};

// Search
els.searchBtn.onclick = loadProducts;
els.search.onkeypress = (e) => { if (e.key === 'Enter') loadProducts(); };

// Chat
els.chatSend.onclick = sendChatMessage;
els.chatInput.onkeypress = (e) => { if (e.key === 'Enter') sendChatMessage(); };

// Checkout
els.checkoutBtn.onclick = handleCheckout;

// FAQ accordions
document.querySelectorAll('.faq-toggle').forEach(button => {
  button.addEventListener('click', () => {
    const content = button.nextElementSibling;
    const icon = button.querySelector('svg');
    const isOpen = !content.classList.contains('hidden');

    content.classList.toggle('hidden', isOpen);
    icon.classList.toggle('rotate-180', !isOpen);
  });
});

// Year in footer
document.getElementById('year').textContent = new Date().getFullYear();

// Product modal event listeners
document.getElementById('closeProductModal').onclick = closeProductModal;
els.productModalBackdrop.onclick = closeProductModal;

// Close modal on Escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !els.productModal.classList.contains('hidden')) {
    closeProductModal();
  }
});

// Modal Add to Cart button
els.modalAddToCart.onclick = () => {
  if (currentModalProduct) {
    addToCart({
      id: currentModalProduct.id,
      name: currentModalProduct.name,
      price: Number(currentModalProduct.price),
      image: currentModalProduct.image_url || 'https://via.placeholder.com/400x500',
      qty: 1
    });
    closeProductModal();
  }
};

// --- Recommendations Logic ---
async function loadRecommendations() {
  try {
    // Check auth first invisibly
    const { user } = await api('/api/auth/me');
    if (!user) return;

    // Fetch recommendations
    const recs = await api('/api/user/summary/recommendations');
    if (!recs || recs.length === 0) return;

    const container = document.getElementById('recommendationsContainer');
    if (!container) return;

    // Render using same card structure as main shop
    container.innerHTML = recs.map(p => `
      <div class="group cursor-pointer product-card" 
           data-product='${JSON.stringify(p).replace(/'/g, "&apos;")}'>
        <div class="relative overflow-hidden bg-gray-100 aspect-[3/4] mb-4">
          <img src="${p.image_url || 'https://via.placeholder.com/400x500'}" 
               class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
               alt="${p.name}"/>
          <div class="absolute top-2 right-2 bg-brand-gold text-white text-[10px] font-bold px-2 py-1 uppercase tracking-widest">
            Picked for You
          </div>
          <button data-id="${p.id}" 
                  data-price="${p.price}" 
                  data-name="${p.name}" 
                  data-image="${p.image_url || 'https://via.placeholder.com/400x500'}" 
                  class="add-to-cart absolute bottom-0 left-0 w-full bg-white/90 backdrop-blur text-brand-dark py-3 uppercase text-xs font-bold tracking-widest translate-y-full group-hover:translate-y-0 transition-transform duration-300 hover:bg-brand-gold hover:text-white">
            Add to Bag - $${Number(p.price).toFixed(2)}
          </button>
        </div>
        <h3 class="text-lg font-serif font-medium group-hover:text-brand-gold transition-colors">${p.name}</h3>
        <p class="text-xs text-gray-500 uppercase tracking-wider mt-1">${p.category_name || p.category || 'Luxury Item'}</p>
      </div>
    `).join('');

    // Attach event listeners for these new elements
    // We can reuse the same logic, but scoped to this container
    container.querySelectorAll('.add-to-cart').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        addToCart({
          id: Number(btn.dataset.id),
          name: btn.dataset.name,
          price: Number(btn.dataset.price),
          image: btn.dataset.image,
          qty: 1
        });
      };
    });

    container.querySelectorAll('.product-card').forEach(card => {
      card.onclick = (e) => {
        if (e.target.closest('.add-to-cart')) return;
        const productData = card.dataset.product;
        if (productData) {
          openProductModal(JSON.parse(productData));
        }
      };
    });

    document.getElementById('recommendationsSection').classList.remove('hidden');

  } catch (e) {
    // Silent fail for recommendations (e.g. not logged in or network error)
    console.log('Recommendations skipped', e);
  }
}

// --- Initialize ---
loadProducts();
renderCart();
checkAuth();
loadRecommendations();