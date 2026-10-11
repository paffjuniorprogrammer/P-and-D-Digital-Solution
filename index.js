/* =========================================================
   P&D Digital Solutions — Main Website Logic (v3.3)
   Multi-Fallback Live Screenshot Engine & Instant Rendering
   ========================================================= */

// Default Fallbacks
const DEFAULT_CONFIG = {
  whatsappNumber: "250780000000",
  whatsappMessage: "Hello P&D Digital Solutions, I'd like to discuss a project.",
  email: "paffdaddy06@gmail.com"
};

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

// Helper: Timeout wrapper for Supabase requests
function withTimeout(promise, ms = 2500) {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('Timeout')), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timeoutId));
}

// Live Site Configuration & State
const CONFIG = { ...DEFAULT_CONFIG };
let PROJECTS = DEFAULT_PROJECTS;
let GOOGLE_PROFILES = DEFAULT_GOOGLE_PROFILES;
let OFFERS = DEFAULT_OFFERS;

function updateContactLinks() {
  const waLink = "https://wa.me/" + CONFIG.whatsappNumber + "?text=" + encodeURIComponent(CONFIG.whatsappMessage);
  if (document.getElementById('waNavBtn')) document.getElementById('waNavBtn').href = waLink;
  if (document.getElementById('waContactBtn')) document.getElementById('waContactBtn').href = waLink;
  if (document.getElementById('waDisplay')) document.getElementById('waDisplay').textContent = "+" + CONFIG.whatsappNumber;
}

// Set Footer Year & Contact Links
document.getElementById('footerYear').textContent = "© " + new Date().getFullYear() + " P&D Digital Solutions. All rights reserved.";
updateContactLinks();

// Build marquee strip
const stripItems = ["Websites", "Web apps", "Full-stack systems", "Digital transformation advisory", "Google Business Profile setup", "Social media management"];
const stripTrack = document.getElementById('stripTrack');
if (stripTrack) {
  const stripHtml = stripItems.map(i => `<span>${i}</span><span aria-hidden="true">·</span>`).join('');
  stripTrack.innerHTML = stripHtml + stripHtml;
}

// Thumbnail helpers
function isRealLink(url) {
  return url && url !== "#" && /^https?:\/\//i.test(url);
}

function getPrimaryThumb(p) {
  // Use custom image if provided by admin
  if (p.imageUrl && /^https?:\/\//i.test(p.imageUrl)) {
    return p.imageUrl;
  }
  if (isRealLink(p.url)) {
    // Primary: image.thum.io — free, no API key needed, reliable
    return "https://image.thum.io/get/width/800/crop/600/noanimate/" + p.url;
  }
  return "";
}

function getSecondaryThumb(p) {
  if (isRealLink(p.url)) {
    // Secondary: WordPress mshots — free, no API key needed
    return "https://s.wordpress.com/mshots/v1/" + encodeURIComponent(p.url) + "?w=800&h=500";
  }
  return "";
}

function getTertiaryThumb(p) {
  if (isRealLink(p.url)) {
    // Tertiary: thum.io alternate format
    return "https://image.thum.io/get/width/800/" + p.url;
  }
  return "";
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/* ---------- Render Projects Grid ---------- */
const grid = document.getElementById('projectsGrid');

function renderProjectsGrid() {
  if (!grid) return;

  const displayList = (PROJECTS && PROJECTS.length > 0) ? PROJECTS : DEFAULT_PROJECTS;

  grid.innerHTML = displayList.map(p => {
    const hasLink = isRealLink(p.url);
    const cardClass = hasLink ? "project-card" : "project-card placeholder";
    const primaryImg = getPrimaryThumb(p);
    const secondaryImg = getSecondaryThumb(p);
    const tertiaryImg = getTertiaryThumb(p);
    const fallbackTechImg = "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop";
    const domainHost = hasLink ? p.url.replace(/^https?:\/\//i, '').split('/')[0] : 'website.com';

    const thumb = hasLink
      ? `<div class="browser-bar" aria-hidden="true">
           <span class="dot red"></span>
           <span class="dot yellow"></span>
           <span class="dot green"></span>
           <span class="browser-url">https://${domainHost}</span>
         </div>
         <div class="thumb-skeleton"></div>
         <img src="${primaryImg}" 
              alt="Live website screenshot of ${escapeHtml(p.title)}" 
              loading="eager"
              decoding="async"
              onload="this.previousElementSibling.style.display='none'; this.style.opacity='1';"
              style="opacity:0; transition: opacity 0.4s ease;"
              onerror="if(!this.dataset.step){ this.dataset.step='1'; this.src='${secondaryImg}'; } else if(this.dataset.step==='1'){ this.dataset.step='2'; this.src='${tertiaryImg}'; } else if(this.dataset.step==='2'){ this.dataset.step='3'; this.onerror=null; this.previousElementSibling.style.display='none'; this.src='${fallbackTechImg}'; this.style.opacity='1'; }">`
      : `<div class="no-preview">
           <svg width="26" height="26" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.6"/><path d="M3 9h18" stroke="currentColor" stroke-width="1.6"/></svg>
           <span>Add a link to preview</span>
         </div>`;

    return `
    <a class="${cardClass}" href="${p.url}" target="_blank" rel="noopener">
      <div class="project-thumb">
        <span class="project-tag">${escapeHtml(p.tag || 'Web')}</span>
        ${thumb}
      </div>
      <div class="project-body">
        <div>
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.description || '')}</p>
        </div>
        <span class="project-link">
          View project
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M7 17 17 7M7 7h10v10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
      </div>
    </a>
  `;
  }).join('');
}

// Instant synchronous render!
renderProjectsGrid();

// Background Supabase sync
async function loadProjectsFromSupabase() {
  try {
    if (window.supabase) {
      const { data, error } = await withTimeout(
        supabase.from('projects').select('*').order('created_at', { ascending: false }),
        2500
      );

      if (!error && data && data.length > 0) {
        PROJECTS = data;
        renderProjectsGrid();
      }
    }
  } catch (e) {
    console.log("Using local/default projects list");
  }
}
loadProjectsFromSupabase();

/* ---------- Render Special Offers Grid ---------- */
const offersGrid = document.getElementById('offersGrid');

function renderOffersGrid() {
  if (!offersGrid) return;

  const activeOffers = (OFFERS && OFFERS.length > 0) ? OFFERS.filter(o => o.isActive !== false) : DEFAULT_OFFERS;

  if (activeOffers.length === 0) {
    offersGrid.innerHTML = `
      <div class="promo-card featured">
        <span class="promo-badge-tag">🔥 Weekend Promotion</span>
        <h3 class="promo-title">Custom Business Website Package</h3>
        <div class="promo-price-wrap">
          <div class="promo-price-label">Promotional Package Price</div>
          <div class="promo-price-val">$150 – $350</div>
        </div>
        <p class="promo-desc">We build custom responsive websites for amount up to amount to make your business perfect for clients and boost your online presence.</p>
        <ul class="promo-features-list">
          <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> Full Responsive Mobile &amp; Desktop Design</li>
          <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> Ultra Fast Page Loading &amp; SEO Setup</li>
          <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> WhatsApp Direct Chat &amp; Contact Integration</li>
          <li><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> 1 Month Free Technical Support</li>
        </ul>
        <a href="${waLink}" target="_blank" class="btn btn-primary promo-cta-btn">Claim Weekend Deal via WhatsApp &rarr;</a>
      </div>
    `;
    return;
  }

  offersGrid.innerHTML = activeOffers.map((o, idx) => {
    const isFeatured = idx === 0;
    const cardClass = isFeatured ? "promo-card featured" : "promo-card";
    const featuresMarkup = (o.features || []).map(f => `
      <li>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
        ${escapeHtml(f)}
      </li>
    `).join('');

    const promoWaMessage = `Hello P&D Digital Solutions! I am interested in claiming your offer: ${o.title} (${o.priceRange || ''}).`;
    const offerWaUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(promoWaMessage)}`;

    return `
      <div class="${cardClass}">
        <span class="promo-badge-tag">${escapeHtml(o.badge || '🔥 Weekend Special')}</span>
        <h3 class="promo-title">${escapeHtml(o.title)}</h3>
        <div class="promo-price-wrap">
          <div class="promo-price-label">Offer Amount Range</div>
          <div class="promo-price-val">${escapeHtml(o.priceRange || '$150 – $350')}</div>
        </div>
        <p class="promo-desc">${escapeHtml(o.description || 'We build custom websites for amount up to amount to make your business perfect for clients.')}</p>
        <ul class="promo-features-list">
          ${featuresMarkup}
        </ul>
        <a href="${offerWaUrl}" target="_blank" class="btn ${isFeatured ? 'btn-primary' : 'btn-ghost-dark'} promo-cta-btn">Claim Offer via WhatsApp &rarr;</a>
      </div>
    `;
  }).join('');
}

// Instant synchronous render!
renderOffersGrid();

// Background Supabase sync
async function loadOffersFromSupabase() {
  try {
    if (window.supabase) {
      const { data, error } = await withTimeout(
        supabase.from('offers').select('*').eq('isActive', true).order('created_at', { ascending: false }),
        2500
      );

      if (!error && data && data.length > 0) {
        OFFERS = data;
        renderOffersGrid();
      }
    }
  } catch (e) {
    console.log("Using local/default offers list");
  }
}
loadOffersFromSupabase();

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

  const activeProfiles = (GOOGLE_PROFILES && GOOGLE_PROFILES.length > 0)
    ? GOOGLE_PROFILES.filter(g => g.isActive !== false)
    : DEFAULT_GOOGLE_PROFILES;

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
    if (window.supabase) {
      const { data, error } = await withTimeout(
        supabase.from('google_profiles').select('*').eq('isActive', true).order('created_at', { ascending: false }),
        2500
      );

      if (!error && data && data.length > 0) {
        GOOGLE_PROFILES = data;
        renderGoogleProfilesGrid();
      }
    }
  } catch (e) {
    console.log("Using local/default Google profiles list");
  }
}
loadGoogleProfilesFromSupabase();

/* ---------- Mobile Menu ---------- */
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
  mobileMenu.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') { mobileMenu.style.display = 'none'; }
  });
}

/* ---------- Scroll Reveal ---------- */
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  revealEls.forEach(el => io.observe(el));
} else {
  revealEls.forEach(el => el.classList.add('in'));
}
