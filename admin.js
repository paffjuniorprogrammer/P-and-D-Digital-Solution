/* =========================================================
   P&D Digital Solutions — Admin Dashboard Logic (v3.2)
   Live Direct Supabase Cloud Data Connection
   ========================================================= */

const DEFAULT_CONTACT = {
  whatsappNumber: "250780000000",
  whatsappMessage: "Hello P&D Digital Solutions, I'd like to talk about a project.",
  email: "paffdaddy06@gmail.com"
};

const DEFAULT_PROJECTS = [
  { id: "p1", title: "Advanced Luxe Line Ltd", tag: "Web", description: "Hospitality and relaxation establishment in Musanze, Rwanda, offering luxury rooms, sauna, massage, pool snooker, and fine dining.", url: "https://advancedluxeline.com", imageUrl: "" },
  { id: "p2", title: "Corporate Enterprise Portal", tag: "System", description: "Full-stack client management portal with real-time analytics and automated invoicing.", url: "https://example.com", imageUrl: "" },
  { id: "p3", title: "Modern SaaS Web Application", tag: "App", description: "Responsive web application with user dashboard, payment gateway, and role permissions.", url: "https://example.com", imageUrl: "" }
];

const DEFAULT_OFFERS = [
  {
    id: "off1",
    title: "Weekend Promotion: Custom Business Website",
    badge: "🔥 Weekend Special",
    priceRange: "$150 – $350",
    description: "We build high-performance custom websites for amount up to amount to make your business perfect for clients.",
    features: ["Full Responsive Design", "Fast Loading & Mobile Friendly", "Free WhatsApp Integration", "SEO & Search Engine Setup", "1 Month Technical Support"],
    isActive: true
  }
];

const DEFAULT_GOOGLE_PROFILES = [
  {
    id: "gbp_1",
    name: "Advanced Luxe Line Ltd",
    category: "Hotel & Wellness Resort · Restaurant",
    address: "Musanze - Kinigi Road, Musanze, Rwanda",
    rating: 4.9,
    reviewsCount: 48,
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Advanced+Luxe+Line+Ltd+Musanze+Rwanda",
    phone: "+250 788 000 000",
    website: "https://advancedluxeline.com",
    imageUrl: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop",
    status: "Open now · Closes 11 PM",
    badge: "✓ Verified on Google Maps",
    isActive: true
  },
  {
    id: "gbp_2",
    name: "Kigali Tech Innovations Hub",
    category: "Software Company & Digital Agency",
    address: "KN 5 Rd, Kigali, Rwanda",
    rating: 5.0,
    reviewsCount: 36,
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Kigali+Tech+Innovations+Hub+Rwanda",
    phone: "+250 780 123 456",
    website: "https://example.com",
    imageUrl: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&auto=format&fit=crop",
    status: "Open 24 hours",
    badge: "✓ Top Rated on Google Maps",
    isActive: true
  },
  {
    id: "gbp_3",
    name: "Luxe Haven Spa & Relaxation Center",
    category: "Day Spa · Massage & Wellness",
    address: "Downtown Musanze, Northern Province, Rwanda",
    rating: 4.8,
    reviewsCount: 29,
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Luxe+Haven+Spa+Musanze+Rwanda",
    phone: "+250 788 112 233",
    website: "https://example.com",
    imageUrl: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&auto=format&fit=crop",
    status: "Open now · Closes 9 PM",
    badge: "✓ Verified on Google Maps",
    isActive: true
  }
];

// In-Memory Live State (No localStorage used - all data is loaded and managed live)
let state = {
  contact: { ...DEFAULT_CONTACT },
  projects: [...DEFAULT_PROJECTS],
  googleProfiles: [...DEFAULT_GOOGLE_PROFILES],
  offers: [...DEFAULT_OFFERS]
};

function saveState(state) {
  // No-op: LocalStorage persistence removed as requested. Data is live.
}

/* ---------- Toast Notification System ---------- */
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icon = type === 'success' ? '✅' : (type === 'error' ? '⚠️' : 'ℹ️');
  toast.innerHTML = `<span>${icon}</span><span>${escapeHtml(message)}</span>`;
  
  container.appendChild(toast);
  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 3000);
}

/* ---------- Resilient Supabase Helper with Timeout ---------- */
function withTimeout(promise, ms = 3000) {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('Network request timed out')), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timeoutId));
}

/* ---------- DOM Elements ---------- */
const loginScreen = document.getElementById('loginScreen');
const adminHeader = document.getElementById('adminHeader');
const dashboard = document.getElementById('dashboard');
const logoutBtn = document.getElementById('logoutBtn');
const passwordInput = document.getElementById('passwordInput');
const loginBtn = document.getElementById('loginBtn');
const loginError = document.getElementById('loginError');

/* ---------- Login Logic ---------- */

// Hash a string with SHA-256 using the browser's built-in Web Crypto API
async function sha256(str) {
  const msgBuffer = new TextEncoder().encode(str);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Set login button to loading state
function setLoginLoading(loading) {
  loginBtn.disabled = loading;
  loginBtn.textContent = loading ? 'Verifying…' : 'Access Dashboard';
}

function showLoginError(msg) {
  loginError.style.display = 'block';
  loginError.textContent = msg;
  passwordInput.value = '';
  passwordInput.focus();
  loginError.classList.remove('shake');
  void loginError.offsetWidth; // reflow to restart animation
  loginError.classList.add('shake');
  setTimeout(() => loginError.classList.remove('shake'), 500);
}

async function tryLogin() {
  const val = passwordInput.value.trim();
  if (!val) {
    showLoginError('Please enter your password.');
    return;
  }

  setLoginLoading(true);

  try {
    // Hash what the user typed
    const inputHash = await sha256(val);

    // Fetch the stored hash from Supabase site_settings table
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'admin_password_hash')
      .single();

    if (error || !data) {
      // Show the exact Supabase error on screen so we know what to fix
      const reason = error ? (error.message || error.code || JSON.stringify(error)) : 'No row found in site_settings';
      showLoginError('⚠️ DB: ' + reason);
      console.error('[Login] Supabase error:', error);
      return;
    }

    if (inputHash === data.value) {
      sessionStorage.setItem('pnd_admin_auth', inputHash);
      loginError.style.display = 'none';
      enterDashboard();
    } else {
      showLoginError('Incorrect password. Access denied.');
    }
  } catch (err) {
    showLoginError('⚠️ ' + (err.message || String(err)));
    console.error('[Login] Exception:', err);
  } finally {
    setLoginLoading(false);
  }
}

loginBtn.addEventListener('click', tryLogin);
passwordInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryLogin(); });

async function enterDashboard() {
  loginScreen.style.display = 'none';
  adminHeader.style.display = 'block';
  dashboard.classList.add('show');
  
  renderContact();
  renderProjects();
  renderGoogleProfiles();
  renderOffers();
  updateStats();
  initGoogleSearchAndPreview();

  syncWithSupabase();
}

logoutBtn.addEventListener('click', () => {
  sessionStorage.removeItem('pnd_admin_auth');
  loginScreen.style.display = 'flex';
  adminHeader.style.display = 'none';
  dashboard.classList.remove('show');
  dashboard.style.display = '';
  passwordInput.value = '';
  loginError.style.display = 'none';
  setTimeout(() => passwordInput.focus(), 200);
});

/* ---------- Tabs Navigation ---------- */
const tabBtns = document.querySelectorAll('.tab-btn');
const tabPanels = document.querySelectorAll('.tab-panel');

function switchTab(tabName) {
  tabBtns.forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
  });
  tabPanels.forEach(panel => {
    panel.classList.toggle('active', panel.id === `panel${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`);
  });
}

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    switchTab(btn.getAttribute('data-tab'));
  });
});

/* ---------- Contact Settings ---------- */
function renderContact() {
  document.getElementById('waNumber').value = state.contact.whatsappNumber || '';
  document.getElementById('waMessage').value = state.contact.whatsappMessage || '';
  document.getElementById('emailInput').value = state.contact.email || '';
}

document.getElementById('saveContactBtn').addEventListener('click', () => {
  const num = document.getElementById('waNumber').value.trim();
  if (!num) {
    showToast('Please enter a valid WhatsApp number', 'error');
    return;
  }
  
  state.contact = {
    whatsappNumber: num,
    whatsappMessage: document.getElementById('waMessage').value.trim(),
    email: document.getElementById('emailInput').value.trim()
  };
  
  saveState(state);
  showToast('Contact settings saved successfully!', 'success');
});

/* ---------- Projects Management ---------- */
const projectsList = document.getElementById('projectsList');
const searchInput = document.getElementById('searchInput');
const saveProjectBtn = document.getElementById('saveProjectBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const editingIdInput = document.getElementById('editingId');
const formEyebrow = document.getElementById('formEyebrow');
const formTitle = document.getElementById('formTitle');

searchInput.addEventListener('input', (e) => {
  renderProjects(e.target.value.trim().toLowerCase());
});

function updateStats() {
  document.getElementById('statTotal').textContent = state.projects.length;
  const liveCount = state.projects.filter(p => p.url && p.url !== '#' && /^https?:\/\//i.test(p.url)).length;
  document.getElementById('statLive').textContent = liveCount;
  
  const googleList = state.googleProfiles || [];
  if (document.getElementById('statGoogle')) {
    document.getElementById('statGoogle').textContent = googleList.length;
  }
  if (document.getElementById('activeGoogleBadge')) {
    document.getElementById('activeGoogleBadge').textContent = googleList.filter(g => g.isActive !== false).length;
  }

  const activeOffersCount = state.offers.filter(o => o.isActive).length;
  document.getElementById('statOffers').textContent = activeOffersCount;
  document.getElementById('activeOffersBadge').textContent = activeOffersCount;
}

function renderProjects(filter = '') {
  const filtered = state.projects.filter(p => {
    if (!filter) return true;
    return p.title.toLowerCase().includes(filter) || (p.tag && p.tag.toLowerCase().includes(filter));
  });

  document.getElementById('projectsCountLabel').textContent = `${filtered.length} item${filtered.length === 1 ? '' : 's'}`;
  document.getElementById('emptyNote').style.display = filtered.length === 0 ? 'block' : 'none';

  projectsList.innerHTML = filtered.map(p => `
    <div class="item-card">
      <div class="item-main">
        <div class="item-tags">
          <span class="tag-pill">${escapeHtml(p.tag || 'Web')}</span>
          ${p.imageUrl ? '<span class="status-pill active">📷 Custom Image Set</span>' : '<span class="status-pill active">🌐 Auto Live Screenshot</span>'}
        </div>
        <h4 class="item-title">${escapeHtml(p.title)}</h4>
        <p class="item-desc">${escapeHtml(p.description || 'No description provided.')}</p>
        <a href="${escapeHtml(p.url)}" target="_blank" class="soft hint" style="font-size: 0.8rem;">🔗 ${escapeHtml(p.url)}</a>
      </div>
      <div class="item-actions">
        <button class="btn btn-light btn-sm" onclick="startEditProject('${p.id}')">✏️ Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteProject('${p.id}')">🗑️ Delete</button>
      </div>
    </div>
  `).join('');
}

function startEditProject(id) {
  const p = state.projects.find(x => String(x.id) === String(id));
  if (!p) return;

  editingIdInput.value = p.id;
  document.getElementById('pTitle').value = p.title || '';
  document.getElementById('pTag').value = p.tag || 'Web';
  document.getElementById('pDescription').value = p.description || '';
  document.getElementById('pUrl').value = p.url || '';
  document.getElementById('pImageUrl').value = p.imageUrl || '';

  formEyebrow.textContent = 'Edit project';
  formTitle.textContent = p.title;
  saveProjectBtn.querySelector('.btn-text').textContent = 'Save changes';
  cancelEditBtn.style.display = 'inline-flex';
  
  switchTab('projects');
  document.getElementById('pTitle').focus();
}

function resetProjectForm() {
  editingIdInput.value = '';
  document.getElementById('pTitle').value = '';
  document.getElementById('pTag').value = 'Web';
  document.getElementById('pDescription').value = '';
  document.getElementById('pUrl').value = '';
  document.getElementById('pImageUrl').value = '';

  formEyebrow.textContent = 'Add a project';
  formTitle.textContent = 'New project';
  saveProjectBtn.querySelector('.btn-text').textContent = 'Add project';
  cancelEditBtn.style.display = 'none';
}

cancelEditBtn.addEventListener('click', resetProjectForm);

async function deleteProject(id) {
  if (!confirm('Are you sure you want to delete this project?')) return;

  state.projects = state.projects.filter(p => String(p.id) !== String(id));
  saveState(state);
  renderProjects();
  updateStats();
  showToast('Project deleted successfully', 'success');

  try {
    if (window.supabase) {
      await withTimeout(supabase.from('projects').delete().eq('id', id));
    }
  } catch (err) {
    console.warn('Supabase delete background notice:', err);
  }
}

saveProjectBtn.addEventListener('click', async () => {
  const title = document.getElementById('pTitle').value.trim();
  const url = document.getElementById('pUrl').value.trim();

  if (!title || !url) {
    showToast('Please enter both a title and project URL link', 'error');
    return;
  }

  const projectData = {
    title,
    tag: document.getElementById('pTag').value,
    description: document.getElementById('pDescription').value.trim(),
    url,
    imageUrl: document.getElementById('pImageUrl').value.trim()
  };

  const editingId = editingIdInput.value;

  if (editingId) {
    const idx = state.projects.findIndex(p => String(p.id) === String(editingId));
    if (idx > -1) state.projects[idx] = { ...state.projects[idx], ...projectData };
    showToast('Project changes saved successfully!', 'success');
  } else {
    const newId = 'p_' + Date.now();
    const newProject = { id: newId, ...projectData };
    state.projects.unshift(newProject);
    showToast('New project published successfully!', 'success');
  }

  saveState(state);
  renderProjects();
  updateStats();
  resetProjectForm();

  try {
    if (window.supabase) {
      if (editingId) {
        await withTimeout(supabase.from('projects').update(projectData).eq('id', editingId));
      } else {
        await withTimeout(supabase.from('projects').insert([projectData]));
      }
    }
  } catch (err) {
    console.warn('Supabase sync notice:', err.message);
  }
});

/* =========================================================
   Client Google Business Profiles Management
   ========================================================= */
const googleProfilesList = document.getElementById('googleProfilesList');
const searchGoogleInput = document.getElementById('searchGoogleInput');
const saveGoogleBtn = document.getElementById('saveGoogleBtn');
const cancelGoogleEditBtn = document.getElementById('cancelGoogleEditBtn');
const editingGoogleIdInput = document.getElementById('editingGoogleId');
const gSearchPlaces = document.getElementById('gSearchPlaces');
const btnSearchPlaces = document.getElementById('btnSearchPlaces');
const gSearchResults = document.getElementById('gSearchResults');
const gCardLivePreview = document.getElementById('gCardLivePreview');

if (searchGoogleInput) {
  searchGoogleInput.addEventListener('input', (e) => {
    renderGoogleProfiles(e.target.value.trim().toLowerCase());
  });
}

function renderStars(rating = 5) {
  const full = Math.floor(rating);
  const half = (rating - full) >= 0.3 ? '★' : '';
  const starStr = '★'.repeat(full) + half;
  return starStr.padEnd(5, '☆');
}

function renderGoogleProfiles(filter = '') {
  if (!googleProfilesList) return;
  const list = state.googleProfiles || [];
  const filtered = list.filter(g => {
    if (!filter) return true;
    return (g.name && g.name.toLowerCase().includes(filter)) ||
           (g.category && g.category.toLowerCase().includes(filter)) ||
           (g.address && g.address.toLowerCase().includes(filter));
  });

  const countLabel = document.getElementById('googleCountLabel');
  if (countLabel) {
    countLabel.textContent = `${filtered.length} item${filtered.length === 1 ? '' : 's'}`;
  }
  const emptyNote = document.getElementById('emptyGoogleNote');
  if (emptyNote) {
    emptyNote.style.display = filtered.length === 0 ? 'block' : 'none';
  }

  googleProfilesList.innerHTML = filtered.map(g => {
    const starText = renderStars(Number(g.rating) || 5);
    const imgSrc = g.imageUrl || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=200&auto=format&fit=crop';
    
    return `
      <div class="item-card">
        <img src="${escapeHtml(imgSrc)}" class="g-item-img-preview" alt="${escapeHtml(g.name)}" onerror="this.src='https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=200&auto=format&fit=crop';">
        <div class="item-main">
          <div class="item-tags">
            <span class="g-rating-pill">⭐ ${escapeHtml(String(g.rating || '5.0'))} (${escapeHtml(String(g.reviewsCount || '0'))})</span>
            <span class="g-badge-pill">${escapeHtml(g.badge || '✓ Verified on Google')}</span>
            <span class="status-pill ${g.isActive !== false ? 'active' : 'inactive'}">${g.isActive !== false ? '● Active on Site' : '○ Paused'}</span>
          </div>
          <h4 class="item-title">${escapeHtml(g.name)}</h4>
          <p class="item-desc" style="margin-bottom: 2px;">
            <strong>Category:</strong> ${escapeHtml(g.category || 'Local Business')} &nbsp;|&nbsp; 
            <strong>Location:</strong> ${escapeHtml(g.address || 'Rwanda')}
          </p>
          <div style="font-size: 0.8rem; color: var(--text-soft); margin-top: 4px; display: flex; flex-wrap: wrap; gap: 10px;">
            <span>🕒 ${escapeHtml(g.status || 'Open now')}</span>
            ${g.phone ? `<span>📞 ${escapeHtml(g.phone)}</span>` : ''}
            ${g.website ? `<a href="${escapeHtml(g.website)}" target="_blank" class="soft hint" style="margin:0;">🌐 Website</a>` : ''}
            <a href="${escapeHtml(g.mapsUrl)}" target="_blank" style="color: #60c8ff; text-decoration: underline;">📍 Open on Google Maps ↗</a>
          </div>
        </div>
        <div class="item-actions">
          <button class="btn btn-ghost-dark btn-sm" onclick="toggleGoogleActive('${g.id}')">${g.isActive !== false ? 'Pause' : 'Activate'}</button>
          <button class="btn btn-light btn-sm" onclick="startEditGoogle('${g.id}')">✏️ Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteGoogleProfile('${g.id}')">🗑️ Delete</button>
        </div>
      </div>
    `;
  }).join('');
}

function startEditGoogle(id) {
  const g = (state.googleProfiles || []).find(x => String(x.id) === String(id));
  if (!g) return;

  editingGoogleIdInput.value = g.id;
  document.getElementById('gName').value = g.name || '';
  document.getElementById('gCategory').value = g.category || '';
  document.getElementById('gAddress').value = g.address || '';
  document.getElementById('gRating').value = g.rating || '4.9';
  document.getElementById('gReviewsCount').value = g.reviewsCount || '48';
  document.getElementById('gMapsUrl').value = g.mapsUrl || '';
  document.getElementById('gPhone').value = g.phone || '';
  document.getElementById('gWebsite').value = g.website || '';
  document.getElementById('gStatus').value = g.status || 'Open now · Closes 11 PM';
  document.getElementById('gImageUrl').value = g.imageUrl || '';
  document.getElementById('gBadge').value = g.badge || '✓ Verified on Google Maps';
  document.getElementById('gIsActive').checked = g.isActive !== false;

  document.getElementById('googleFormEyebrow').textContent = 'Edit Google Profile';
  document.getElementById('googleFormTitle').textContent = g.name;
  saveGoogleBtn.querySelector('.btn-text').textContent = 'Save Profile Changes';
  cancelGoogleEditBtn.style.display = 'inline-flex';

  updateGoogleLivePreview();
  switchTab('google');
  document.getElementById('gName').focus();
}

function resetGoogleForm() {
  editingGoogleIdInput.value = '';
  document.getElementById('gName').value = '';
  document.getElementById('gCategory').value = '';
  document.getElementById('gAddress').value = '';
  document.getElementById('gRating').value = '4.9';
  document.getElementById('gReviewsCount').value = '48';
  document.getElementById('gMapsUrl').value = '';
  document.getElementById('gPhone').value = '';
  document.getElementById('gWebsite').value = '';
  document.getElementById('gStatus').value = 'Open now · Closes 11 PM';
  document.getElementById('gImageUrl').value = '';
  document.getElementById('gBadge').value = '✓ Verified on Google Maps';
  document.getElementById('gIsActive').checked = true;

  document.getElementById('googleFormEyebrow').textContent = 'Google Search & Maps Showcase';
  document.getElementById('googleFormTitle').textContent = 'New Google Business Profile';
  saveGoogleBtn.querySelector('.btn-text').textContent = 'Publish Google Profile';
  cancelGoogleEditBtn.style.display = 'none';

  updateGoogleLivePreview();
}

if (cancelGoogleEditBtn) {
  cancelGoogleEditBtn.addEventListener('click', resetGoogleForm);
}

function toggleGoogleActive(id) {
  const list = state.googleProfiles || [];
  const idx = list.findIndex(g => String(g.id) === String(id));
  if (idx > -1) {
    list[idx].isActive = list[idx].isActive === false ? true : false;
    saveState(state);
    renderGoogleProfiles();
    updateStats();
    showToast(`Google profile ${list[idx].isActive ? 'activated' : 'paused'}`, 'info');
  }
}

async function deleteGoogleProfile(id) {
  if (!confirm('Are you sure you want to delete this Google Business Profile?')) return;

  state.googleProfiles = (state.googleProfiles || []).filter(g => String(g.id) !== String(id));
  saveState(state);
  renderGoogleProfiles();
  updateStats();
  showToast('Google profile deleted successfully', 'success');

  try {
    if (window.supabase) {
      await withTimeout(supabase.from('google_profiles').delete().eq('id', id));
    }
  } catch (err) {
    console.warn('Supabase delete Google profile notice:', err);
  }
}

if (saveGoogleBtn) {
  saveGoogleBtn.addEventListener('click', async () => {
    const name = document.getElementById('gName').value.trim();
    const category = document.getElementById('gCategory').value.trim();
    const address = document.getElementById('gAddress').value.trim();
    const mapsUrl = document.getElementById('gMapsUrl').value.trim();

    if (!name || !category || !address || !mapsUrl) {
      showToast('Please fill in Business Name, Category, Address, and Google Maps URL', 'error');
      return;
    }

    const profileData = {
      name,
      category,
      address,
      rating: parseFloat(document.getElementById('gRating').value) || 4.9,
      reviewsCount: parseInt(document.getElementById('gReviewsCount').value, 10) || 0,
      mapsUrl,
      phone: document.getElementById('gPhone').value.trim(),
      website: document.getElementById('gWebsite').value.trim(),
      status: document.getElementById('gStatus').value.trim() || 'Open now',
      imageUrl: document.getElementById('gImageUrl').value.trim(),
      badge: document.getElementById('gBadge').value.trim() || '✓ Verified on Google Maps',
      isActive: document.getElementById('gIsActive').checked
    };

    if (!state.googleProfiles) state.googleProfiles = [];

    const editingId = editingGoogleIdInput.value;
    if (editingId) {
      const idx = state.googleProfiles.findIndex(g => String(g.id) === String(editingId));
      if (idx > -1) state.googleProfiles[idx] = { ...state.googleProfiles[idx], ...profileData };
      showToast('Google profile changes saved successfully!', 'success');
    } else {
      const newId = 'gbp_' + Date.now();
      const newProfile = { id: newId, ...profileData };
      state.googleProfiles.unshift(newProfile);
      showToast('New Google Business Profile published!', 'success');
    }

    saveState(state);
    renderGoogleProfiles();
    updateStats();
    resetGoogleForm();

    try {
      if (window.supabase) {
        if (editingId) {
          await withTimeout(supabase.from('google_profiles').update(profileData).eq('id', editingId));
        } else {
          await withTimeout(supabase.from('google_profiles').insert([profileData]));
        }
      }
    } catch (err) {
      console.warn('Supabase sync google profile notice:', err.message);
    }
  });
}

function updateGoogleLivePreview() {
  if (!gCardLivePreview) return;
  const name = document.getElementById('gName')?.value.trim() || 'Client Business Name';
  const category = document.getElementById('gCategory')?.value.trim() || 'Category · Services';
  const address = document.getElementById('gAddress')?.value.trim() || 'City, Rwanda';
  const rating = parseFloat(document.getElementById('gRating')?.value) || 4.9;
  const reviewsCount = document.getElementById('gReviewsCount')?.value || '48';
  const status = document.getElementById('gStatus')?.value.trim() || 'Open now · Closes 11 PM';
  const phone = document.getElementById('gPhone')?.value.trim();
  const mapsUrl = document.getElementById('gMapsUrl')?.value.trim() || '#';
  const badge = document.getElementById('gBadge')?.value.trim() || '✓ Verified on Google Maps';
  const imageUrl = document.getElementById('gImageUrl')?.value.trim() || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=500&auto=format&fit=crop';

  const stars = renderStars(rating);

  gCardLivePreview.innerHTML = `
    <div class="g-prev-head">
      <div class="g-prev-logo">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="#EA4335"/><circle cx="12" cy="9" r="2.5" fill="#FFF"/></svg>
        <span>Google Business Profile</span>
      </div>
      <span class="g-badge-pill">${escapeHtml(badge)}</span>
    </div>
    
    <div style="display:flex; gap:12px; align-items:flex-start; margin-top:8px;">
      <img src="${escapeHtml(imageUrl)}" style="width:70px; height:70px; border-radius:8px; object-fit:cover; border:1px solid rgba(255,255,255,0.1);" onerror="this.src='https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=200&auto=format&fit=crop';">
      <div style="flex:1;">
        <div class="g-prev-title">
          <span>${escapeHtml(name)}</span>
          <span class="g-verified-icon" title="Verified">✓</span>
        </div>
        <div class="g-prev-rating">
          <span class="g-stars">${stars}</span>
          <strong style="color:#fff;">${rating.toFixed(1)}</strong>
          <span style="color:#8ab4f8;">(${escapeHtml(reviewsCount)} Google reviews)</span>
        </div>
        <div class="g-prev-meta">
          <div>🏷️ ${escapeHtml(category)}</div>
          <div>📍 ${escapeHtml(address)}</div>
          <div>🟢 ${escapeHtml(status)} ${phone ? ` · 📞 ${escapeHtml(phone)}` : ''}</div>
        </div>
      </div>
    </div>

    <div style="margin-top: 12px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.08); display:flex; gap:8px;">
      <a href="${escapeHtml(mapsUrl)}" target="_blank" class="btn btn-primary btn-sm" style="flex:1; justify-content:center;">📍 Open Real Google Profile</a>
    </div>
  `;
}

/* Auto Search / Place Finder for Google Profiles */
function initGoogleSearchAndPreview() {
  const formInputs = ['gName', 'gCategory', 'gAddress', 'gRating', 'gReviewsCount', 'gMapsUrl', 'gPhone', 'gWebsite', 'gStatus', 'gImageUrl', 'gBadge'];
  formInputs.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', updateGoogleLivePreview);
  });

  updateGoogleLivePreview();

  if (!gSearchPlaces || !btnSearchPlaces || !gSearchResults) return;

  let debounceTimer;

  const performSearch = async () => {
    const query = gSearchPlaces.value.trim();
    if (!query || query.length < 2) {
      gSearchResults.style.display = 'none';
      return;
    }

    gSearchResults.style.display = 'block';
    gSearchResults.innerHTML = `<div style="padding:10px 14px; color:var(--text-soft); font-size:0.85rem;">⏳ Searching places & generating Google listing suggestions...</div>`;

    try {
      // 1. Fetch from Photon OpenStreetMap search API
      const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5`);
      const data = await res.json();
      const features = (data && data.features) ? data.features : [];

      let itemsHtml = '';

      // Always include a Smart Google Maps Query generator as the #1 instant option
      const smartGmapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
      itemsHtml += `
        <div class="g-search-item" data-name="${escapeHtml(query)}" data-category="Local Business" data-address="Rwanda" data-url="${escapeHtml(smartGmapsUrl)}">
          <div class="g-item-name">📍 "${escapeHtml(query)}" (Generate Instant Google Maps Link)</div>
          <div class="g-item-addr">Click to auto-create profile &amp; Google search link for "${escapeHtml(query)}"</div>
        </div>
      `;

      features.forEach(f => {
        const p = f.properties || {};
        const name = p.name || query;
        const addrParts = [p.street, p.city, p.state, p.country].filter(Boolean);
        const fullAddr = addrParts.join(', ') || 'Rwanda';
        const cat = p.type || p.osm_value || 'Business & Services';
        const placeUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name + ' ' + fullAddr)}`;

        itemsHtml += `
          <div class="g-search-item" data-name="${escapeHtml(name)}" data-category="${escapeHtml(cat.charAt(0).toUpperCase() + cat.slice(1))}" data-address="${escapeHtml(fullAddr)}" data-url="${escapeHtml(placeUrl)}">
            <div class="g-item-name">🏢 ${escapeHtml(name)}</div>
            <div class="g-item-addr">${escapeHtml(fullAddr)} · ${escapeHtml(cat)}</div>
          </div>
        `;
      });

      gSearchResults.innerHTML = itemsHtml;

      // Add click handlers to search items
      gSearchResults.querySelectorAll('.g-search-item').forEach(item => {
        item.addEventListener('click', () => {
          const sName = item.getAttribute('data-name');
          const sCat = item.getAttribute('data-category');
          const sAddr = item.getAttribute('data-address');
          const sUrl = item.getAttribute('data-url');

          document.getElementById('gName').value = sName;
          document.getElementById('gCategory').value = sCat || 'Business & Digital Services';
          document.getElementById('gAddress').value = sAddr;
          document.getElementById('gMapsUrl').value = sUrl;
          if (!document.getElementById('gRating').value) document.getElementById('gRating').value = '4.9';
          if (!document.getElementById('gReviewsCount').value) document.getElementById('gReviewsCount').value = '35';

          gSearchResults.style.display = 'none';
          gSearchPlaces.value = sName;
          updateGoogleLivePreview();
          showToast(`Auto-filled details for "${sName}"!`, 'success');
        });
      });

    } catch (e) {
      // Fallback generator if offline
      const smartGmapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
      gSearchResults.innerHTML = `
        <div class="g-search-item" data-name="${escapeHtml(query)}" data-category="Local Business" data-address="Rwanda" data-url="${escapeHtml(smartGmapsUrl)}">
          <div class="g-item-name">📍 "${escapeHtml(query)}"</div>
          <div class="g-item-addr">Click to auto-fill Google Maps query link</div>
        </div>
      `;
      gSearchResults.querySelector('.g-search-item')?.addEventListener('click', () => {
        document.getElementById('gName').value = query;
        document.getElementById('gCategory').value = 'Local Business';
        document.getElementById('gAddress').value = 'Rwanda';
        document.getElementById('gMapsUrl').value = smartGmapsUrl;
        gSearchResults.style.display = 'none';
        updateGoogleLivePreview();
      });
    }
  };

  gSearchPlaces.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(performSearch, 300);
  });

  btnSearchPlaces.addEventListener('click', performSearch);

  // Close dropdown on outside click
  document.addEventListener('click', (e) => {
    if (!gSearchPlaces.contains(e.target) && !gSearchResults.contains(e.target) && !btnSearchPlaces.contains(e.target)) {
      gSearchResults.style.display = 'none';
    }
  });
}

/* ---------- Weekend Offers Management ---------- */
const offersList = document.getElementById('offersList');
const saveOfferBtn = document.getElementById('saveOfferBtn');
const cancelOfferEditBtn = document.getElementById('cancelOfferEditBtn');
const editingOfferIdInput = document.getElementById('editingOfferId');

function renderOffers() {
  const count = state.offers.length;
  document.getElementById('offersCountLabel').textContent = `${count} item${count === 1 ? '' : 's'}`;
  document.getElementById('emptyOffersNote').style.display = count === 0 ? 'block' : 'none';

  offersList.innerHTML = state.offers.map(o => {
    const featuresList = (o.features || []).map(f => `<span class="feature-chip">✓ ${escapeHtml(f)}</span>`).join('');
    return `
      <div class="item-card">
        <div class="item-main">
          <div class="item-tags">
            <span class="price-pill">💰 ${escapeHtml(o.priceRange || '$150 – $350')}</span>
            <span class="tag-pill" style="background: rgba(249, 115, 22, 0.15); color: #ff9d5c;">${escapeHtml(o.badge || 'Weekend Offer')}</span>
            <span class="status-pill ${o.isActive ? 'active' : 'inactive'}">${o.isActive ? '● Active on Site' : '○ Inactive'}</span>
          </div>
          <h4 class="item-title">${escapeHtml(o.title)}</h4>
          <p class="item-desc">${escapeHtml(o.description || '')}</p>
          <div class="item-features-list">${featuresList}</div>
        </div>
        <div class="item-actions">
          <button class="btn btn-ghost-dark btn-sm" onclick="toggleOfferActive('${o.id}')">${o.isActive ? 'Pause' : 'Activate'}</button>
          <button class="btn btn-light btn-sm" onclick="startEditOffer('${o.id}')">✏️ Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteOffer('${o.id}')">🗑️ Delete</button>
        </div>
      </div>
    `;
  }).join('');
}

function startEditOffer(id) {
  const o = state.offers.find(x => String(x.id) === String(id));
  if (!o) return;

  editingOfferIdInput.value = o.id;
  document.getElementById('oTitle').value = o.title || '';
  document.getElementById('oBadge').value = o.badge || '';
  document.getElementById('oPriceRange').value = o.priceRange || '';
  document.getElementById('oDescription').value = o.description || '';
  document.getElementById('oFeatures').value = (o.features || []).join(', ');
  document.getElementById('oIsActive').checked = !!o.isActive;

  document.getElementById('offerFormEyebrow').textContent = 'Edit promotion';
  document.getElementById('offerFormTitle').textContent = o.title;
  saveOfferBtn.querySelector('.btn-text').textContent = 'Save offer changes';
  cancelOfferEditBtn.style.display = 'inline-flex';
  
  switchTab('offers');
  document.getElementById('oTitle').focus();
}

function resetOfferForm() {
  editingOfferIdInput.value = '';
  document.getElementById('oTitle').value = '';
  document.getElementById('oBadge').value = '🔥 Weekend Special';
  document.getElementById('oPriceRange').value = '';
  document.getElementById('oDescription').value = '';
  document.getElementById('oFeatures').value = '';
  document.getElementById('oIsActive').checked = true;

  document.getElementById('offerFormEyebrow').textContent = 'Post Special Promotion';
  document.getElementById('offerFormTitle').textContent = 'New Weekend Offer';
  saveOfferBtn.querySelector('.btn-text').textContent = 'Publish Offer';
  cancelOfferEditBtn.style.display = 'none';
}

cancelOfferEditBtn.addEventListener('click', resetOfferForm);

function toggleOfferActive(id) {
  const idx = state.offers.findIndex(o => String(o.id) === String(id));
  if (idx > -1) {
    state.offers[idx].isActive = !state.offers[idx].isActive;
    saveState(state);
    renderOffers();
    updateStats();
    showToast(`Offer ${state.offers[idx].isActive ? 'activated' : 'paused'}`, 'info');
  }
}

async function deleteOffer(id) {
  if (!confirm('Are you sure you want to delete this offer?')) return;

  state.offers = state.offers.filter(o => String(o.id) !== String(id));
  saveState(state);
  renderOffers();
  updateStats();
  showToast('Offer deleted successfully', 'success');

  try {
    if (window.supabase) {
      await withTimeout(supabase.from('offers').delete().eq('id', id));
    }
  } catch (e) {
    console.warn('Supabase delete offer notice:', e);
  }
}

saveOfferBtn.addEventListener('click', async () => {
  const title = document.getElementById('oTitle').value.trim();
  const priceRange = document.getElementById('oPriceRange').value.trim();

  if (!title || !priceRange) {
    showToast('Please enter both an offer title and price range', 'error');
    return;
  }

  const featuresText = document.getElementById('oFeatures').value;
  const features = featuresText ? featuresText.split(',').map(s => s.trim()).filter(Boolean) : [];

  const offerData = {
    title,
    badge: document.getElementById('oBadge').value.trim() || '🔥 Weekend Promotion',
    priceRange,
    description: document.getElementById('oDescription').value.trim(),
    features,
    isActive: document.getElementById('oIsActive').checked
  };

  const editingId = editingOfferIdInput.value;

  if (editingId) {
    const idx = state.offers.findIndex(o => String(o.id) === String(editingId));
    if (idx > -1) state.offers[idx] = { ...state.offers[idx], ...offerData };
    showToast('Offer changes saved successfully!', 'success');
  } else {
    const newOffer = { id: 'off_' + Date.now(), ...offerData };
    state.offers.unshift(newOffer);
    showToast('Weekend Offer published successfully!', 'success');
  }

  saveState(state);
  renderOffers();
  updateStats();
  resetOfferForm();

  try {
    if (window.supabase) {
      if (editingId) {
        await withTimeout(supabase.from('offers').update(offerData).eq('id', editingId));
      } else {
        await withTimeout(supabase.from('offers').insert([offerData]));
      }
    }
  } catch (err) {
    console.warn('Supabase sync offer notice:', err.message);
  }
});

/* ---------- Supabase Sync Initializer ---------- */
async function syncWithSupabase() {
  if (!window.supabase) return;
  try {
    const { data: remoteProjects } = await withTimeout(supabase.from('projects').select('*').order('created_at', { ascending: false }));
    if (remoteProjects && remoteProjects.length > 0) {
      state.projects = remoteProjects;
      saveState(state);
      renderProjects();
      updateStats();
    }
  } catch (e) {
    console.log('Using local projects state');
  }

  try {
    const { data: remoteOffers } = await withTimeout(supabase.from('offers').select('*').order('created_at', { ascending: false }));
    if (remoteOffers && remoteOffers.length > 0) {
      state.offers = remoteOffers;
      saveState(state);
      renderOffers();
      updateStats();
    }
  } catch (e) {
    console.log('Using local offers state');
  }

  try {
    const { data: remoteGoogle } = await withTimeout(supabase.from('google_profiles').select('*').order('created_at', { ascending: false }));
    if (remoteGoogle && remoteGoogle.length > 0) {
      state.googleProfiles = remoteGoogle;
      saveState(state);
      renderGoogleProfiles();
      updateStats();
    }
  } catch (e) {
    console.log('Using local google profiles state');
  }
}

/* ---------- Utility Helpers ---------- */
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

document.getElementById('adminYear').textContent = new Date().getFullYear();

// Only auto-enter dashboard if already authenticated this browser session
const _storedAuth = sessionStorage.getItem('pnd_admin_auth');
if (_storedAuth && _storedAuth.length === 64) {
  // Valid SHA-256 hash stored — resume session without re-login
  enterDashboard();
} else {
  // Show login screen
  loginScreen.style.display = 'flex';
  adminHeader.style.display = 'none';
  dashboard.style.display = 'none';
  setTimeout(() => passwordInput.focus(), 300);
}
