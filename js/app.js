/* ============================================================
   SMART INDIA TRAVEL ASSISTANT — app.js
   Handles: city search, OpenAI itinerary, Unsplash images,
            budget breakdown, places, hidden gems, summary card
============================================================ */

'use strict';

// ── POPULAR INDIAN CITIES (for autocomplete) ─────────────────
const INDIAN_CITIES = [
  { name: 'Jaipur', emoji: '🏰', state: 'Rajasthan' },
  { name: 'Goa', emoji: '🏖️', state: 'Goa' },
  { name: 'Varanasi', emoji: '🕌', state: 'UP' },
  { name: 'Manali', emoji: '🏔️', state: 'HP' },
  { name: 'Agra', emoji: '🕌', state: 'UP' },
  { name: 'Kerala', emoji: '🌴', state: 'Kerala' },
  { name: 'Mysuru', emoji: '🏯', state: 'Karnataka' },
  { name: 'Rishikesh', emoji: '🙏', state: 'Uttarakhand' },
  { name: 'Darjeeling', emoji: '☕', state: 'WB' },
  { name: 'Udaipur', emoji: '🏛️', state: 'Rajasthan' },
  { name: 'Amritsar', emoji: '✨', state: 'Punjab' },
  { name: 'Hampi', emoji: '🗿', state: 'Karnataka' },
  { name: 'Coorg', emoji: '🌿', state: 'Karnataka' },
  { name: 'Leh', emoji: '🏔️', state: 'Ladakh' },
  { name: 'Ooty', emoji: '🌸', state: 'Tamil Nadu' },
  { name: 'Shimla', emoji: '❄️', state: 'HP' },
  { name: 'Jodhpur', emoji: '🔵', state: 'Rajasthan' },
  { name: 'Pushkar', emoji: '🐪', state: 'Rajasthan' },
  { name: 'Pondicherry', emoji: '🌊', state: 'Puducherry' },
  { name: 'Munnar', emoji: '🍃', state: 'Kerala' },
  { name: 'Spiti Valley', emoji: '🏜️', state: 'HP' },
  { name: 'Andaman', emoji: '🐠', state: 'A&N Islands' },
  { name: 'Kolkata', emoji: '🏙️', state: 'WB' },
  { name: 'Mumbai', emoji: '🌆', state: 'Maharashtra' },
  { name: 'Delhi', emoji: '🕌', state: 'Delhi' },
];

// ── BUDGET CATEGORY CONFIG ────────────────────────────────────
const BUDGET_CATEGORIES = [
  { key: 'travel',     label: 'Travel',     icon: '🚌', color: '#FF6B35' },
  { key: 'stay',       label: 'Stay',       icon: '🏨', color: '#F7C948' },
  { key: 'food',       label: 'Food',       icon: '🍛', color: '#0E6B6B' },
  { key: 'activities', label: 'Activities', icon: '🎭', color: '#C75B39' },
];

// ── FALLBACK DATA (when no API key provided) ──────────────────
function getFallbackData(city, budget, days, style) {
  const perDay = Math.round(budget / days);
  const travelPct = 0.25, stayPct = 0.35, foodPct = 0.25, actPct = 0.15;
  const itinerary = Array.from({ length: days }, (_, i) => ({
    day: i + 1,
    theme: ['Arrival & Exploration', 'Cultural Immersion', 'Nature & Leisure', 'Local Markets', 'Day Trip'][i % 5],
    activities: [
      { time: 'Morning',   desc: `Explore the famous landmarks of ${city}`, tip: '💡 Go early to avoid crowds' },
      { time: 'Afternoon', desc: `Enjoy local street food and market stroll`, tip: '💡 Try local specialties' },
      { time: 'Evening',   desc: `Sunset views and cultural show`, tip: '💡 Book tickets in advance' },
    ],
  }));
  return {
    city, budget, days, style,
    tagline: `Your perfect ${days}-day ${style} adventure awaits!`,
    itinerary,
    budget_breakdown: {
      travel:     Math.round(budget * travelPct),
      stay:       Math.round(budget * stayPct),
      food:       Math.round(budget * foodPct),
      activities: Math.round(budget * actPct),
    },
    top_places: [
      { name: `${city} Main Market`,        desc: 'Bustling bazaar with local crafts and street food.',       tags: ['Shopping', 'Food'] },
      { name: `${city} Fort / Palace`,      desc: 'Historic architecture with panoramic views.',               tags: ['History', 'Heritage'] },
      { name: `${city} Temple / Monument`,  desc: 'Spiritual and architectural marvel of the region.',         tags: ['Spiritual', 'Architecture'] },
      { name: `${city} Lake / Park`,        desc: 'Scenic natural spot perfect for a morning walk.',           tags: ['Nature', 'Relaxing'] },
      { name: `${city} Museum`,             desc: 'Discover the rich history and culture of the region.',      tags: ['Culture', 'History'] },
    ],
    hidden_gems: [
      { name: `Old ${city} Quarter`,   desc: 'Skip the tourist trail — this area has authentic local life, chai stalls and faded havelis.', why: '🤫 Rarely on tourist maps' },
      { name: `Rooftop Sunset Café`,    desc: 'A tiny rooftop café loved by locals with the best views in the city.', why: '📸 Instagrammable & affordable' },
      { name: `Village Day Trip`,       desc: `A 30-min drive from ${city} takes you to unspoiled villages with real rural India.`, why: '🌾 Authentic cultural experience' },
    ],
    summary: {
      destination: city,
      duration:    `${days} Day${days > 1 ? 's' : ''}`,
      budget:      `₹${budget.toLocaleString('en-IN')}`,
      style:       style.charAt(0).toUpperCase() + style.slice(1),
      per_day:     `₹${perDay.toLocaleString('en-IN')}/day`,
      best_for:    'Budget Travelers & Students',
    },
  };
}

// ── OPENAI API CALL ───────────────────────────────────────────
async function fetchItineraryFromAI(city, budget, days, style, apiKey) {
  const prompt = `You are an expert Indian travel planner. Generate a detailed travel plan for:
- City: ${city}
- Total Budget: ₹${budget}
- Days: ${days}
- Style: ${style}

Return ONLY valid JSON (no markdown) with this exact structure:
{
  "tagline": "short inspiring tagline for the trip",
  "itinerary": [
    {
      "day": 1,
      "theme": "Day theme title",
      "activities": [
        { "time": "Morning", "desc": "activity description", "tip": "budget/local tip" },
        { "time": "Afternoon", "desc": "activity description", "tip": "budget/local tip" },
        { "time": "Evening", "desc": "activity description", "tip": "budget/local tip" }
      ]
    }
  ],
  "budget_breakdown": {
    "travel": <number in INR>,
    "stay": <number in INR>,
    "food": <number in INR>,
    "activities": <number in INR>
  },
  "top_places": [
    { "name": "Place Name", "desc": "2-line description", "tags": ["Tag1","Tag2"] }
  ],
  "hidden_gems": [
    { "name": "Gem Name", "desc": "description", "why": "why it's special" }
  ],
  "summary": {
    "destination": "${city}",
    "duration": "${days} Days",
    "budget": "₹${budget}",
    "style": "${style}",
    "per_day": "₹${Math.round(budget / days)}/day",
    "best_for": "type of traveler"
  }
}
Keep it realistic for Indian budget travelers. Include exactly ${days} days in itinerary, exactly 5 top_places, exactly 3 hidden_gems.`;

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.8,
      max_tokens: 2500,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `OpenAI error ${res.status}`);
  }

  const data = await res.json();
  const raw = data.choices[0].message.content.trim();
  // Strip potential markdown fences
  const cleaned = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '');
  return JSON.parse(cleaned);
}

// ── UNSPLASH IMAGE FETCH ──────────────────────────────────────
async function fetchCityImage(city, unsplashKey) {
  if (!unsplashKey) {
    // Use a beautiful placeholder gradient as data URI (no external call needed)
    return null;
  }
  try {
    const res = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(city + ' India travel')}&per_page=1&orientation=landscape`,
      { headers: { Authorization: `Client-ID ${unsplashKey}` } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data.results?.[0]?.urls?.regular || null;
  } catch { return null; }
}

async function fetchPlaceImage(placeName, city, unsplashKey) {
  if (!unsplashKey) return null;
  try {
    const res = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(placeName + ' ' + city + ' India')}&per_page=1`,
      { headers: { Authorization: `Client-ID ${unsplashKey}` } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data.results?.[0]?.urls?.thumb || null;
  } catch { return null; }
}

// ── DOM HELPERS ───────────────────────────────────────────────
const $ = id => document.getElementById(id);

function showError(msg) {
  const el = $('error-msg');
  el.textContent = '⚠️ ' + msg;
  el.classList.remove('hidden');
}
function clearError() { $('error-msg').classList.add('hidden'); }

function setLoading(on) {
  const btn  = $('plan-btn');
  const txt  = btn.querySelector('.btn-text');
  const spin = btn.querySelector('.btn-loader');
  btn.disabled = on;
  txt.textContent = on ? 'Planning your trip…' : '✨ Generate My Itinerary';
  spin.classList.toggle('hidden', !on);
}

// ── CITY AUTOCOMPLETE ─────────────────────────────────────────
function initCityAutocomplete() {
  const input = $('city-input');
  const list  = $('suggestions-list');

  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    list.innerHTML = '';
    if (q.length < 1) return;

    const matches = INDIAN_CITIES.filter(c =>
      c.name.toLowerCase().startsWith(q) || c.state.toLowerCase().startsWith(q)
    ).slice(0, 6);

    matches.forEach(city => {
      const li = document.createElement('li');
      li.className = 'suggestion-item';
      li.setAttribute('role', 'option');
      li.innerHTML = `<span class="s-emoji">${city.emoji}</span> ${city.name} <small style="color:#8888AA;margin-left:auto">${city.state}</small>`;
      li.addEventListener('click', () => {
        input.value = city.name;
        list.innerHTML = '';
      });
      list.appendChild(li);
    });
  });

  // Close suggestions on outside click
  document.addEventListener('click', e => {
    if (!e.target.closest('#city-input') && !e.target.closest('#suggestions-list')) {
      list.innerHTML = '';
    }
  });
}

// ── TRAVEL STYLE CHIPS ────────────────────────────────────────
let selectedStyle = 'budget';
function initStyleChips() {
  document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      selectedStyle = chip.dataset.style;
    });
  });
}

// ── RENDER: CITY HERO ─────────────────────────────────────────
function renderCityHero(data, imgUrl) {
  const city = data.city || data.summary?.destination || 'India';
  $('city-hero-name').textContent = city;
  $('city-hero-tagline').textContent = data.tagline || `Explore the magic of ${city}`;
  const img = $('city-img');
  if (imgUrl) {
    img.src = imgUrl;
    img.alt = `${city} travel photo`;
  } else {
    // Fallback: gradient placeholder via canvas
    img.style.display = 'none';
    img.parentElement.style.background = 'linear-gradient(135deg,#1A1A2E,#FF6B35,#F7C948)';
    img.parentElement.style.minHeight = '200px';
  }
}

// ── RENDER: BUDGET BREAKDOWN ──────────────────────────────────
function renderBudget(breakdown, totalBudget) {
  const grid = $('budget-grid');
  grid.innerHTML = '';
  const total = Object.values(breakdown).reduce((a, b) => a + b, 0);

  BUDGET_CATEGORIES.forEach(cat => {
    const amt = breakdown[cat.key] || 0;
    const pct = total > 0 ? Math.round((amt / total) * 100) : 0;
    const div = document.createElement('div');
    div.className = 'budget-item';
    div.innerHTML = `
      <div class="budget-item-icon">${cat.icon}</div>
      <div class="budget-item-label">${cat.label}</div>
      <div class="budget-item-amount">₹${amt.toLocaleString('en-IN')}</div>
      <div class="budget-item-pct">${pct}% of budget</div>
      <div class="budget-bar-wrap">
        <div class="budget-bar-fill" style="width:0%;background:${cat.color}" data-pct="${pct}"></div>
      </div>`;
    grid.appendChild(div);
  });

  $('budget-total-value').textContent = `₹${total.toLocaleString('en-IN')}`;

  // Animate bars after paint
  requestAnimationFrame(() => {
    document.querySelectorAll('.budget-bar-fill').forEach(bar => {
      bar.style.width = bar.dataset.pct + '%';
    });
  });
}

// ── RENDER: DAY-WISE ITINERARY ────────────────────────────────
function renderItinerary(itinerary) {
  const container = $('itinerary-container');
  container.innerHTML = '';
  itinerary.forEach((day, idx) => {
    const block = document.createElement('div');
    block.className = 'day-block slide-in';
    block.style.animationDelay = `${idx * 0.08}s`;
    const acts = (day.activities || []).map(a => `
      <div class="activity-item">
        <span class="activity-time">${a.time || ''}</span>
        <div>
          <div>${a.desc || ''}</div>
          ${a.tip ? `<div class="activity-tip">${a.tip}</div>` : ''}
        </div>
      </div>`).join('');
    block.innerHTML = `
      <div class="day-label">Day ${day.day}</div>
      <div class="day-title">${day.theme || 'Explore & Enjoy'}</div>
      <div class="day-activities">${acts}</div>`;
    container.appendChild(block);
  });
}

// ── RENDER: TOP 5 PLACES ──────────────────────────────────────
async function renderPlaces(places, city, unsplashKey) {
  const grid = $('places-grid');
  grid.innerHTML = '';
  for (let i = 0; i < places.length; i++) {
    const p   = places[i];
    const img = await fetchPlaceImage(p.name, city, unsplashKey);
    const tags = (p.tags || []).map(t => `<span class="place-tag">${t}</span>`).join('');
    const card = document.createElement('div');
    card.className = 'place-card slide-in';
    card.style.animationDelay = `${i * 0.07}s`;
    card.innerHTML = `
      <div class="place-rank">${i + 1}</div>
      ${img ? `<img class="place-img" src="${img}" alt="${p.name}" loading="lazy"/>` : ''}
      <div class="place-info">
        <div class="place-name">${p.name}</div>
        <div class="place-desc">${p.desc}</div>
        <div class="place-tags">${tags}</div>
      </div>`;
    grid.appendChild(card);
  }
}

// ── RENDER: HIDDEN GEMS ───────────────────────────────────────
const GEM_ICONS = ['💎', '🌿', '🕯️', '🗝️', '🌅'];
function renderGems(gems) {
  const list = $('gems-list');
  list.innerHTML = '';
  gems.forEach((g, i) => {
    const card = document.createElement('div');
    card.className = 'gem-card slide-in';
    card.style.animationDelay = `${i * 0.1}s`;
    card.innerHTML = `
      <div class="gem-icon">${GEM_ICONS[i % GEM_ICONS.length]}</div>
      <div class="gem-info">
        <div class="gem-name">${g.name}</div>
        <div class="gem-desc">${g.desc}</div>
        ${g.why ? `<div class="gem-why">${g.why}</div>` : ''}
      </div>`;
    list.appendChild(card);
  });
}

// ── RENDER: TRIP SUMMARY CARD ─────────────────────────────────
function renderSummary(summary) {
  const body = $('summary-body');
  const rows = [
    { label: 'Destination', value: summary.destination },
    { label: 'Duration',    value: summary.duration    },
    { label: 'Total Budget',value: summary.budget      },
    { label: 'Travel Style',value: summary.style       },
    { label: 'Per Day',     value: summary.per_day     },
    { label: 'Best For',    value: summary.best_for    },
  ];
  body.innerHTML = `
    <div style="font-family:'Outfit',sans-serif;font-size:1.1rem;font-weight:800;color:#F7C948;margin-bottom:14px;letter-spacing:.02em;">
      🧳 ${summary.destination} Trip Plan
    </div>
    ${rows.map(r => `
      <div class="summary-row">
        <span class="summary-row-label">${r.label}</span>
        <span class="summary-row-value">${r.value || '—'}</span>
      </div>`).join('')}
    <div style="margin-top:14px;font-size:.75rem;color:rgba(255,255,255,.35);text-align:center;">
      Generated by Smart India Travel Assistant 🇮🇳
    </div>`;
}

// ── SHOW ALL RESULT SECTIONS ──────────────────────────────────
function showResults() {
  const area = $('results-area');
  area.classList.remove('hidden');
  area.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ── SCREENSHOT FEATURE ────────────────────────────────────────
function initScreenshot() {
  $('screenshot-btn').addEventListener('click', async () => {
    const card = $('summary-card');
    try {
      const canvas = await html2canvas(card, { scale: 2, useCORS: true, backgroundColor: '#fff' });
      const link   = document.createElement('a');
      link.download = 'trip-summary.png';
      link.href      = canvas.toDataURL('image/png');
      link.click();
    } catch (e) {
      alert('Screenshot failed: ' + e.message);
    }
  });
}

// ── SHARE FEATURE ─────────────────────────────────────────────
function initShare() {
  $('share-btn').addEventListener('click', async () => {
    const city = $('city-input').value || 'India';
    const days = $('days-input').value || '?';
    const budget = $('budget-input').value || '?';
    const text = `🇮🇳 Just planned my ${days}-day trip to ${city} with ₹${budget} budget using Smart India Travel Assistant! ✈️`;
    if (navigator.share) {
      try { await navigator.share({ title: 'My India Trip Plan', text, url: window.location.href }); }
      catch { /* user cancelled */ }
    } else {
      await navigator.clipboard.writeText(text).catch(() => {});
      alert('Trip summary copied to clipboard! 📋');
    }
  });
}

// ── RESET ─────────────────────────────────────────────────────
function initReset() {
  $('reset-btn').addEventListener('click', () => {
    $('results-area').classList.add('hidden');
    $('city-input').value = '';
    $('budget-input').value = '';
    $('days-input').value = '';
    clearError();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// ── MAIN GENERATE HANDLER ─────────────────────────────────────
async function handleGenerate() {
  clearError();

  const city       = $('city-input').value.trim();
  const budget     = parseInt($('budget-input').value);
  const days       = parseInt($('days-input').value);
  const openaiKey  = $('openai-key').value.trim();
  const unsplashKey = $('unsplash-key').value.trim();

  // ── Validation
  if (!city) { showError('Please enter a destination city.'); return; }
  if (!budget || budget < 500) { showError('Please enter a valid budget (min ₹500).'); return; }
  if (!days || days < 1 || days > 14) { showError('Please enter days between 1 and 14.'); return; }

  setLoading(true);
  $('results-area').classList.add('hidden');

  try {
    // 1. Fetch city image (Unsplash)
    const imgUrl = await fetchCityImage(city, unsplashKey);

    // 2. Generate itinerary (OpenAI or fallback)
    let data;
    if (openaiKey) {
      try {
        const aiResult = await fetchItineraryFromAI(city, budget, days, selectedStyle, openaiKey);
        data = { city, budget, days, style: selectedStyle, ...aiResult };
      } catch (aiErr) {
        console.warn('OpenAI failed, using fallback:', aiErr.message);
        showError(`AI error: ${aiErr.message}. Showing demo data instead.`);
        data = getFallbackData(city, budget, days, selectedStyle);
      }
    } else {
      // No key: use smart fallback
      data = getFallbackData(city, budget, days, selectedStyle);
    }

    // 3. Render all sections
    renderCityHero(data, imgUrl);
    renderBudget(data.budget_breakdown, budget);
    renderItinerary(data.itinerary);
    await renderPlaces(data.top_places, city, unsplashKey);
    renderGems(data.hidden_gems);
    renderSummary(data.summary);

    showResults();

  } catch (err) {
    showError('Something went wrong: ' + err.message);
    console.error(err);
  } finally {
    setLoading(false);
  }
}

// ── INIT ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initCityAutocomplete();
  initStyleChips();
  initScreenshot();
  initShare();
  initReset();

  $('plan-btn').addEventListener('click', handleGenerate);

  // Allow Enter key to trigger generate from city input
  $('city-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') { $('suggestions-list').innerHTML = ''; handleGenerate(); }
  });
});
