/*
   P&D Digital Solutions — Public Website Logic
   Database-only content hydration
   ========================================================= */

const DATA_LOAD_TIMEOUT = 10000;
const CONFIG = {
  whatsappNumber: '',
  whatsappMessage: '',
  email: ''
};
let PROJECTS = [];
let OFFERS = [];
let GOOGLE_PROFILES = [];
let contentStatus = 'loading';

const DEFAULT_PROJECTS = [
  { 
    id: "p1", 
    title: "Advanced Luxe Line Ltd", 
    tag: "Web", 
    description: "Advanced Luxe Line Ltd is a hospitality and relaxation establishment in Musanze, Rwanda, offering luxury rooms, a sauna and massage center, pool snooker, and a dining spot known for nyama choma and chilled drinks.", 
    url: "https://advancedluxeline.com", 
    imageUrl: "" 
  },
  { 
    id: "p2", 
    title: "Corporate Enterprise Portal", 
    tag: "System", 
    description: "Full-stack client management portal with real-time analytics, booking management, and automated invoicing.", 
    url: "https://example.com", 
    imageUrl: "" 
  },
  { 
    id: "p3", 
    title: "Modern SaaS Web Application", 
    tag: "App", 
    description: "Responsive web application with interactive user dashboard, payment gateway, and role permissions.", 
    url: "https://example.com", 
    imageUrl: "" 
  }
];

const DEFAULT_OFFERS = [
  {
    id: "off1",
    title: "Weekend Promotion: Custom Business Website",
    badge: "🔥 Weekend Special",
    priceRange: "$150 – $350",
    description: "We build high-performance custom websites for amount up to amount to make your business perfect for clients.",
    features: [
      "Full Responsive Mobile & Desktop Design",
      "Fast Page Load & Google SEO Setup",
      "Direct WhatsApp & Contact Form Integration",
      "Custom Domain & Free Hosting Setup",
      "1 Month Free Technical Support"
    ],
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

function withTimeout(promise, ms = DATA_LOAD_TIMEOUT) {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('Database request timed out')), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timeoutId));
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function normalizeProjectUrl(url) {
  const value = String(url || '').trim();
  if (!value || value === '#') return '';
  if (/^https?:\/\//i.test(value)) return value;
  if (/^(www\.)?[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9-]+)+(?::\d+)?(?:[/?#].*)?$/i.test(value)) {
    return 'https://' + value;
  }
  return value;
}

function isRealLink(url) {
  return /^https?:\/\//i.test(normalizeProjectUrl(url));
}

function getProjectHost(url) {
  try {
    return new URL(url).host;
  } catch (_) {
    return '';
  }
}

function getPrimaryThumb(project) {
  if (project.imageUrl && /^https?:\/\//i.test(project.imageUrl)) {
    return project.imageUrl;
  }
  const projectUrl = normalizeProjectUrl(project.url);
  return isRealLink(projectUrl)
    ? 'https://image.thum.io/get/width/800/crop/600/noanimate/' + projectUrl
    : '';
}

function getSecondaryThumb(project) {
  const projectUrl = normalizeProjectUrl(project.url);
  return isRealLink(projectUrl)
    ? 'https://s.wordpress.com/mshots/v1/' + encodeURIComponent(projectUrl) + '?w=800&h=500'
    : '';
}

function getTertiaryThumb(project) {
  const projectUrl = normalizeProjectUrl(project.url);
  return isRealLink(projectUrl)
    ? 'https://image.thum.io/get/width/800/' + projectUrl
    : '';
}

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

function applyContactConfig() {
  const number = String(CONFIG.whatsappNumber || '').trim();
  const message = String(CONFIG.whatsappMessage || '').trim();
  const email = String(CONFIG.email || '').trim();
  const hasWhatsApp = Boolean(number);
  const hasEmail = Boolean(email);

  const waLink = hasWhatsApp
    ? 'https://wa.me/' + number.replace(/\D/g, '') + '?text=' + encodeURIComponent(message)
    : '#';
  ['waNavBtn', 'waContactBtn'].forEach(id => {
    const element = document.getElementById(id);
    if (!element) return;
    element.href = waLink;
    element.setAttribute('aria-disabled', String(!hasWhatsApp));
    element.classList.toggle('is-disabled', !hasWhatsApp);
  });
  setText('waDisplay', hasWhatsApp ? '+' + number.replace(/^\+/, '') : 'Contact number unavailable');

  const emailLinks = document.querySelectorAll('a[href^="mailto:"], #emailContactBtn');
  emailLinks.forEach(link => {
    if (hasEmail) {
      link.href = 'mailto:' + email;
      link.textContent = 'Email ' + email;
      link.removeAttribute('aria-disabled');
      link.classList.remove('is-disabled');
    } else {
      link.removeAttribute('href');
      link.textContent = 'Email unavailable';
      link.setAttribute('aria-disabled', 'true');
      link.classList.add('is-disabled');
    }
  });
  setText('emailDisplay', hasEmail ? email : 'Email unavailable');
}

function renderProjectsGrid() {
  const grid = document.getElementById('projectsGrid');
  if (!grid) return;

  if (contentStatus === 'loading') {
    grid.innerHTML = '<div class="content-state">Loading projects from the database…</div>';
    return;
  }
  if (contentStatus === 'error') {
    grid.innerHTML = '<div class="content-state content-state--error">Projects are temporarily unavailable. Please try again later.</div>';
    return;
  }
  if (PROJECTS.length === 0) {
    grid.innerHTML = '<div class="content-state">No projects have been published yet.</div>';
    return;
  }

  grid.innerHTML = PROJECTS.map(project => {
    const projectUrl = normalizeProjectUrl(project.url);
    const hasLink = isRealLink(projectUrl);
    const cardClass = hasLink ? 'project-card' : 'project-card placeholder';
    const primaryImg = getPrimaryThumb(project);
    const secondaryImg = getSecondaryThumb(project);
    const tertiaryImg = getTertiaryThumb(project);
    const domainHost = getProjectHost(projectUrl);
    const title = escapeHtml(project.title || 'Untitled project');
    const imageMarkup = primaryImg
      ? `<div class="browser-bar" aria-hidden="true">
           <span class="dot red"></span><span class="dot yellow"></span><span class="dot green"></span>
           <span class="browser-url">${escapeHtml(domainHost)}</span>
         </div>
         <div class="thumb-skeleton"></div>
         <img src="${escapeHtml(primaryImg)}"
              alt="Live website screenshot of ${title}"
              loading="lazy"
              decoding="async"
              onload="this.previousElementSibling.style.display='none'; this.style.opacity='1';"
              style="opacity:0; transition: opacity 0.4s ease;"
              onerror="if(!this.dataset.step){ this.dataset.step='1'; this.src='${escapeHtml(secondaryImg)}'; } else if(this.dataset.step==='1'){ this.dataset.step='2'; this.src='${escapeHtml(tertiaryImg)}'; } else { this.onerror=null; this.style.display='none'; this.previousElementSibling.style.display='none'; this.nextElementSibling.style.display='flex'; }">
         <div class="preview-unavailable" style="display:none">Live preview unavailable</div>`
      : `<div class="no-preview"><span>Preview unavailable</span></div>`;

    return `<a class="${cardClass}" href="${hasLink ? escapeHtml(projectUrl) : '#'}" target="_blank" rel="noopener">
      <div class="project-thumb">
        <span class="project-tag">${escapeHtml(project.tag || 'Web')}</span>
        ${imageMarkup}
      </div>
      <div class="project-body">
        <div><h3>${title}</h3><p>${escapeHtml(project.description || '')}</p></div>
        <span class="project-link">View project
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M7 17 17 7M7 7h10v10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
      </div>
    </a>`;
  }).join('');
}

function renderOffersGrid() {
  const grid = document.getElementById('offersGrid');
  if (!grid) return;

  if (contentStatus === 'loading') {
    grid.innerHTML = '<div class="content-state">Loading offers from the database…</div>';
    return;
  }
  if (contentStatus === 'error') {
    grid.innerHTML = '<div class="content-state content-state--error">Offers are temporarily unavailable. Please try again later.</div>';
    return;
  }

  const activeOffers = OFFERS.filter(offer => offer.isActive !== false);
  if (activeOffers.length === 0) {
    grid.innerHTML = '<div class="content-state">No active offers are available right now.</div>';
    return;
  }

  grid.innerHTML = activeOffers.map((offer, index) => {
    const featuresMarkup = (Array.isArray(offer.features) ? offer.features : []).map(feature => `
      <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>${escapeHtml(feature)}</li>
    `).join('');
    const promoMessage = `Hello P&D Digital Solutions! I am interested in claiming your offer: ${offer.title} (${offer.priceRange || ''}).`;
    const offerUrl = CONFIG.whatsappNumber
      ? 'https://wa.me/' + String(CONFIG.whatsappNumber).replace(/\D/g, '') + '?text=' + encodeURIComponent(promoMessage)
      : '#';
    const featured = index === 0;

    return `<div class="promo-card${featured ? ' featured' : ''}">
      <span class="promo-badge-tag">${escapeHtml(offer.badge || 'Offer')}</span>
      <h3 class="promo-title">${escapeHtml(offer.title || '')}</h3>
      <div class="promo-price-wrap"><div class="promo-price-label">Offer Amount Range</div><div class="promo-price-val">${escapeHtml(offer.priceRange || '')}</div></div>
      <p class="promo-desc">${escapeHtml(offer.description || '')}</p>
      <ul class="promo-features-list">${featuresMarkup}</ul>
      <a href="${escapeHtml(offerUrl)}" target="_blank" rel="noopener" class="btn ${featured ? 'btn-primary' : 'btn-ghost-dark'} promo-cta-btn">Claim Offer via WhatsApp &rarr;</a>
    </div>`;
  }).join('');
}

async function loadPublicContent() {
  try {
    if (!window.db) throw new Error('Database client is not available');

    const [projectsResult, offersResult, contactResult] = await Promise.all([
      withTimeout(window.db.from('projects').select('*').order('created_at', { ascending: false })),
      withTimeout(window.db.from('offers').select('*').eq('isActive', true).order('created_at', { ascending: false })),
      withTimeout(window.db.from('public_contact_settings').select('key,value').limit(20))
    ]);

    if (projectsResult.error) throw projectsResult.error;
    if (offersResult.error) throw offersResult.error;
    if (contactResult.error) throw contactResult.error;

    PROJECTS = Array.isArray(projectsResult.data) ? projectsResult.data : [];
    OFFERS = Array.isArray(offersResult.data) ? offersResult.data : [];
    Object.assign(CONFIG, Object.fromEntries((contactResult.data || []).map(row => [row.key, row.value])));
    contentStatus = 'ready';
    applyContactConfig();
    renderProjectsGrid();
    renderOffersGrid();
  } catch (error) {
    contentStatus = 'error';
    console.error('[Public content] Database load failed:', error);
    applyContactConfig();
    renderProjectsGrid();
    renderOffersGrid();
  }
}

/* ---------- Render Client Google Business Profiles Grid ---------- */
const googleProfilesGrid = document.getElementById('googleProfilesGrid');

function renderStarSpans(rating = 5) {
  const rounded = Math.round(rating * 2) / 2;
  let html = '';
  for (let i = 1; i <= 5; i++) {
    if (rounded >= i) {
      html += '<span class="star filled">★</span>';
    } else if (rounded >= i - 0.5) {
      html += '<span class="star half">★</span>';
    } else {
      html += '<span class="star empty">☆</span>';
    }
  }
  return html;
}

function renderGoogleProfilesGrid() {
  if (!googleProfilesGrid) return;

  const activeProfiles = GOOGLE_PROFILES.filter(g => g.isActive !== false);

  if (activeProfiles.length === 0) {
    googleProfilesGrid.innerHTML = `
      <div class="google-empty-state" style="grid-column: 1 / -1; padding: 40px; text-align: center; color: var(--text-muted); background: #fff; border-radius: 16px; border: 1px dashed var(--line);">
        <p>Google Business Profile case studies are being updated. Message us on WhatsApp to get your business verified and listed on Google Maps!</p>
      </div>
    `;
    return;
  }

  googleProfilesGrid.innerHTML = activeProfiles.map(g => {
    const ratingNum = parseFloat(g.rating) || 5.0;
    const reviewsCount = parseInt(g.reviewsCount, 10) || 0;
    const starsMarkup = renderStarSpans(ratingNum);
    const imgSrc = g.imageUrl && /^https?:\/\//i.test(g.imageUrl)
      ? g.imageUrl
      : 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop';
    
    const fallbackTechImg = 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&auto=format&fit=crop';
    const mapsLink = g.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(g.name + ' ' + (g.address || ''))}`;
    const cleanPhone = (g.phone || '').replace(/[^\d+]/g, '');

    return `
      <div class="google-business-card">
        <!-- Top Google Branding Bar -->
        <div class="gbc-top-bar">
          <div class="gbc-brand">
            <svg class="gbc-google-logo" viewBox="0 0 24 24" width="18" height="18">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
            </svg>
            <span>Google Search &amp; Maps</span>
          </div>
          <span class="gbc-verified-badge">${escapeHtml(g.badge || '✓ Verified Profile')}</span>
        </div>

        <!-- Cover Media -->
        <a href="${escapeHtml(mapsLink)}" target="_blank" rel="noopener" class="gbc-media-wrap" title="View ${escapeHtml(g.name)} on Google Maps">
          <img src="${escapeHtml(imgSrc)}" 
               alt="Google Business Profile image for ${escapeHtml(g.name)}"
               loading="lazy"
               onerror="this.onerror=null; this.src='${fallbackTechImg}';">
          <div class="gbc-status-chip">🟢 ${escapeHtml(g.status || 'Open now')}</div>
          <div class="gbc-media-overlay">
            <span class="gbc-overlay-btn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
              View on Google Maps
            </span>
          </div>
        </a>

        <!-- Content Info Panel -->
        <div class="gbc-content">
          <div class="gbc-title-row">
            <h3 class="gbc-name">
              <a href="${escapeHtml(mapsLink)}" target="_blank" rel="noopener">${escapeHtml(g.name)}</a>
            </h3>
            <span class="gbc-check-icon" title="Google Verified Business">✓</span>
          </div>

          <!-- Google Rating Bar -->
          <div class="gbc-rating-bar">
            <span class="gbc-rating-score">${ratingNum.toFixed(1)}</span>
            <div class="gbc-stars">${starsMarkup}</div>
            <span class="gbc-reviews-text">(${reviewsCount} Google reviews)</span>
          </div>

          <!-- Meta Properties -->
          <div class="gbc-meta-box">
            <div class="gbc-meta-line">
              <span class="gbc-meta-icon">🏷️</span>
              <span class="gbc-meta-val"><strong>${escapeHtml(g.category || 'Local Business')}</strong></span>
            </div>
            <div class="gbc-meta-line">
              <span class="gbc-meta-icon">📍</span>
              <span class="gbc-meta-val">${escapeHtml(g.address || 'Rwanda')}</span>
            </div>
            ${g.phone ? `
            <div class="gbc-meta-line">
              <span class="gbc-meta-icon">📞</span>
              <span class="gbc-meta-val">${escapeHtml(g.phone)}</span>
            </div>` : ''}
          </div>

          <!-- Feature tags -->
          <div class="gbc-tags-strip">
            <span>✓ Google Maps Pin</span>
            <span>✓ Verified Listing</span>
            <span>✓ Local SEO Optimized</span>
          </div>

          <!-- Action Buttons (Google Style) -->
          <div class="gbc-actions-grid">
            <a href="${escapeHtml(mapsLink)}" target="_blank" rel="noopener" class="gbc-btn gbc-btn-primary">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg>
              Google Maps ↗
            </a>
            ${g.website ? `
            <a href="${escapeHtml(g.website)}" target="_blank" rel="noopener" class="gbc-btn gbc-btn-outline">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
              Website
            </a>` : ''}
            ${cleanPhone ? `
            <a href="tel:${escapeHtml(cleanPhone)}" class="gbc-btn gbc-btn-outline">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              Call
            </a>` : ''}
          </div>

          <!-- Bottom P&D Digital Solutions Managed Tag -->
          <div class="gbc-footer-note">
            <span>⚡ Set up &amp; Managed by <strong>P&amp;D Digital Solutions</strong></span>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// Instant synchronous render!
renderGoogleProfilesGrid();

// Background Supabase sync
async function loadGoogleProfilesFromSupabase() {
  try {
    if (window.db) {
      const { data, error } = await withTimeout(
        window.db.from('google_profiles').select('*').eq('isActive', true).order('created_at', { ascending: false }),
        2500
      );

      if (!error && data && data.length > 0) {
        GOOGLE_PROFILES = data;
        renderGoogleProfilesGrid();
      }
    }
  } catch (e) {
    console.error('[Google profiles] Database load failed:', e);
  }
}
loadGoogleProfilesFromSupabase();

/* ---------- Mobile Menu ---------- */
setText('footerYear', '© ' + new Date().getFullYear() + ' P&D Digital Solutions. All rights reserved.');
applyContactConfig();
renderProjectsGrid();
renderOffersGrid();
loadPublicContent();

const stripTrack = document.getElementById('stripTrack');
if (stripTrack) {
  const stripItems = ['Websites', 'Web apps', 'Full-stack systems', 'Digital transformation advisory', 'Google Business Profile setup', 'Social media management'];
  const stripHtml = stripItems.map(item => `<span>${item}</span><span aria-hidden="true">·</span>`).join('');
  stripTrack.innerHTML = stripHtml + stripHtml;
}

const menuToggle = document.getElementById('menuToggle');
const mobileMenu = document.getElementById('mobileMenu');
if (menuToggle && mobileMenu) {
  const desktopNav = document.querySelector('.nav-inner nav.links');
  if (desktopNav) mobileMenu.innerHTML = desktopNav.innerHTML;
  menuToggle.addEventListener('click', () => {
    const open = mobileMenu.style.display === 'flex';
    mobileMenu.style.display = open ? 'none' : 'flex';
    menuToggle.setAttribute('aria-expanded', String(!open));
  });
  mobileMenu.addEventListener('click', event => {
    if (event.target.tagName === 'A') mobileMenu.style.display = 'none';
  });
}

const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  revealEls.forEach(element => observer.observe(element));
} else {
  revealEls.forEach(element => element.classList.add('in'));
}
