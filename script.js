// ═══════════════════════════════════════════
//  CONFIG — change this password!
// ═══════════════════════════════════════════
const ADMIN_PASSWORD = 'Rohit@2005';   // <-- change this before use
const STORAGE_KEY    = 'productdrop_links';
const SESSION_KEY    = 'productdrop_admin';

// ── NAVBAR SCROLL EFFECT ──
window.addEventListener('scroll', () => {
  document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 40);
});

// ── INIT ──
window.addEventListener('DOMContentLoaded', () => {
  // Restore admin session (tab stays logged in)
  if (sessionStorage.getItem(SESSION_KEY) === 'true') {
    activateAdmin();
  }
  // Load saved links for everyone to see
  loadLinks().forEach(item => renderLinkCard(item.url, item.id, false));
  toggleEmpty();

  // Password field keyboard shortcuts
  document.getElementById('admin-password').addEventListener('keydown', e => {
    if (e.key === 'Enter') submitLogin();
    if (e.key === 'Escape') closeLogin();
  });

  // Close modal when clicking the dark overlay
  document.getElementById('login-modal').addEventListener('click', e => {
    if (e.target.id === 'login-modal') closeLogin();
  });

  // Link input enter key
  const li = document.getElementById('link-input');
  if (li) li.addEventListener('keydown', e => { if (e.key === 'Enter') addLink(); });
});

// ═══════════════════════════════════════════
//  LOGIN / LOGOUT
// ═══════════════════════════════════════════
function openLogin() {
  document.getElementById('login-modal').classList.add('active');
  setTimeout(() => document.getElementById('admin-password').focus(), 200);
}

function closeLogin() {
  document.getElementById('login-modal').classList.remove('active');
  document.getElementById('admin-password').value = '';
  document.getElementById('login-error').textContent = '';
}

function submitLogin() {
  const val = document.getElementById('admin-password').value;
  if (val === ADMIN_PASSWORD) {
    sessionStorage.setItem(SESSION_KEY, 'true');
    activateAdmin();
    closeLogin();
    showToast('Welcome back, Admin');
  } else {
    document.getElementById('login-error').textContent = 'Incorrect password.';
    document.getElementById('admin-password').value = '';
    document.getElementById('admin-password').focus();
  }
}

function activateAdmin() {
  // Show all admin-only elements
  document.querySelectorAll('.admin-only').forEach(el => el.style.display = '');
  // Hide visitor elements
  document.getElementById('visitor-hint').style.display = 'none';
  document.getElementById('nav-login-btn').style.display = 'none';
  // Show delete buttons on any already-rendered cards
  document.querySelectorAll('.link-delete').forEach(btn => btn.style.display = '');
  // Update subheadings for admin context
  document.getElementById('links-subheading').textContent = 'Admin mode — add & remove links';
  document.getElementById('empty-text').textContent = 'No links yet — paste one above!';
}

function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  showToast('Logged out');
  setTimeout(() => location.reload(), 800);
}

// ═══════════════════════════════════════════
//  ADD LINK (admin only)
// ═══════════════════════════════════════════
function addLink() {
  const input = document.getElementById('link-input');
  const raw   = input.value.trim();
  if (!raw) { shakeInput(input); return; }

  const url = raw.startsWith('http://') || raw.startsWith('https://')
    ? raw : 'https://' + raw;

  try { new URL(url); }
  catch { shakeInput(input); showToast('Please enter a valid URL'); return; }

  const id = 'link_' + Date.now();
  saveLink({ url, id });
  renderLinkCard(url, id, true);
  toggleEmpty();
  input.value = '';
  document.getElementById('links').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ═══════════════════════════════════════════
//  RENDER LINK CARD (visible to everyone)
// ═══════════════════════════════════════════
function renderLinkCard(url, id, animate) {
  const grid    = document.getElementById('link-grid');
  const empty   = document.getElementById('empty-state');
  const isAdmin = sessionStorage.getItem(SESSION_KEY) === 'true';

  const parsed     = new URL(url);
  const domain     = parsed.hostname.replace(/^www\./, '');
  const faviconSrc = `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;

  const card = document.createElement('div');
  card.className = 'link-card';
  card.dataset.id = id;
  if (!animate) card.style.animation = 'none';

  card.innerHTML = `
    <div class="link-card-meta">
      <div class="link-favicon">
        <img src="${faviconSrc}" alt="${domain}" onerror="this.parentElement.innerHTML='🔗'" />
      </div>
      <span class="link-domain">${domain}</span>
    </div>
    <p class="link-url-text">${url}</p>
    <a class="link-btn" href="${url}" target="_blank" rel="noopener noreferrer">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
        <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
      </svg>
      Visit ${domain}
    </a>
    <button class="link-delete" style="${isAdmin ? '' : 'display:none'}" onclick="deleteLink('${id}')">✕ Remove</button>
  `;

  grid.insertBefore(card, empty);
}

// ═══════════════════════════════════════════
//  DELETE LINK (admin only)
// ═══════════════════════════════════════════
function deleteLink(id) {
  const card = document.querySelector(`.link-card[data-id="${id}"]`);
  if (card) {
    card.style.transition = 'opacity 0.25s, transform 0.25s';
    card.style.opacity = '0';
    card.style.transform = 'scale(0.9)';
    setTimeout(() => { card.remove(); toggleEmpty(); }, 280);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(loadLinks().filter(l => l.id !== id)));
}

// ═══════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════
function toggleEmpty() {
  const hasCards = document.querySelectorAll('.link-card').length > 0;
  document.getElementById('empty-state').style.display = hasCards ? 'none' : 'block';
}

function saveLink(item) {
  const links = loadLinks();
  links.push(item);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
}

function loadLinks() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}

function shakeInput(el) {
  el.style.animation = 'none';
  el.offsetHeight;
  el.style.animation = 'shake 0.4s ease';
  if (!document.getElementById('shake-style')) {
    const s = document.createElement('style');
    s.id = 'shake-style';
    s.textContent = `@keyframes shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}`;
    document.head.appendChild(s);
  }
  setTimeout(() => el.style.animation = '', 400);
}

function showToast(msg) {
  const old = document.getElementById('toast');
  if (old) old.remove();
  const t = document.createElement('div');
  t.id = 'toast';
  t.textContent = msg;
  Object.assign(t.style, {
    position:'fixed', bottom:'28px', left:'50%',
    transform:'translateX(-50%) translateY(20px)',
    background:'rgba(30,30,50,0.95)', backdropFilter:'blur(12px)',
    border:'1px solid rgba(255,255,255,0.1)', color:'#fff',
    padding:'10px 22px', borderRadius:'999px', fontSize:'0.875rem',
    fontFamily:'DM Sans,sans-serif', fontWeight:'500',
    zIndex:'9999', transition:'opacity 0.3s, transform 0.3s', opacity:'0'
  });
  document.body.appendChild(t);
  requestAnimationFrame(() => { t.style.opacity = '1'; t.style.transform = 'translateX(-50%) translateY(0)'; });
  setTimeout(() => {
    t.style.opacity = '0'; t.style.transform = 'translateX(-50%) translateY(10px)';
    setTimeout(() => t.remove(), 300);
  }, 2600);
}
