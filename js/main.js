const DB = {
  async get(key, fallback = null) {
    try {
      const v = localStorage.getItem('genvid_' + key);
      return v !== null ? JSON.parse(v) : fallback;
    } catch { return fallback; }
  },
  async set(key, val) {
    try { localStorage.setItem('genvid_' + key, JSON.stringify(val)); } catch {}
  },
  async remove(key) {
    try { localStorage.removeItem('genvid_' + key); } catch {}
  }
};

const state = {
  currentPage: 'generator',
  isGenerating: false,
  library: [],
  history: [],
  favorites: [],
  currentOutput: null,
  generationCount: 0,
};

const els = {};

function init() {
  els.sidebar = document.getElementById('sidebar');
  els.sidebarToggle = document.getElementById('sidebarToggle');
  els.navItems = document.querySelectorAll('.nav-item');
  els.pages = document.querySelectorAll('.page');
  els.pageTitle = document.getElementById('pageTitle');
  els.promptInput = document.getElementById('promptInput');
  els.generateBtn = document.getElementById('generateBtn');
  els.outputCard = document.getElementById('outputCard');
  els.outputDisplay = document.getElementById('outputDisplay');
  els.outputPlaceholder = document.getElementById('outputPlaceholder');
  els.outputStatusText = document.getElementById('outputStatusText');
  els.outputMeta = document.getElementById('outputMeta');
  els.downloadBtn = document.getElementById('downloadBtn');
  els.favBtn = document.getElementById('favBtn');
  els.shareBtn = document.getElementById('shareBtn');
  els.resolutionSelect = document.getElementById('resolutionSelect');
  els.ratioSelect = document.getElementById('ratioSelect');
  els.durationSelect = document.getElementById('durationSelect');
  els.styleSelect = document.getElementById('styleSelect');
  els.themeToggle = document.getElementById('themeToggle');
  els.searchToggle = document.getElementById('searchToggle');
  els.librarySearch = document.getElementById('librarySearch');
  els.libraryGrid = document.getElementById('libraryGrid');
  els.favGrid = document.getElementById('favGrid');
  els.historyList = document.getElementById('historyList');
  els.clearHistoryBtn = document.getElementById('clearHistoryBtn');
  els.modalOverlay = document.getElementById('modal-overlay');
  els.modalTitle = document.getElementById('modalTitle');
  els.modalBody = document.getElementById('modalBody');
  els.modalClose = document.getElementById('modalClose');
  els.darkModeToggle = document.getElementById('darkModeToggle');
  els.compactSidebarToggle = document.getElementById('compactSidebarToggle');
  els.autoplayToggle = document.getElementById('autoplayToggle');
  els.soundToggle = document.getElementById('soundToggle');
  els.autoSaveToggle = document.getElementById('autoSaveToggle');
  els.totalGenerations = document.getElementById('totalGenerations');
  els.totalFavorites = document.getElementById('totalFavorites');
  els.libraryCount = document.getElementById('libraryCount');
  els.librarySize = document.getElementById('librarySize');
  els.storageUsed = document.getElementById('storageUsed');
  els.exportDataBtn = document.getElementById('exportDataBtn');
  els.defaultRes = document.getElementById('defaultRes');
  els.defaultDur = document.getElementById('defaultDur');
  els.defaultRatio = document.getElementById('defaultRatio');
  els.defaultStyle = document.getElementById('defaultStyle');
  els.apiKeyInput = document.getElementById('apiKeyInput');
  els.saveApiKeyBtn = document.getElementById('saveApiKeyBtn');
  els.clearApiKeyBtn = document.getElementById('clearApiKeyBtn');
  els.apiModelSelect = document.getElementById('apiModelSelect');
  els.videoFrame = document.getElementById('videoFrame');
  els.videoPlayer = document.getElementById('videoPlayer');

  loadState();
  setupNavigation();
  setupGenerator();
  setupSettings();
  setupTheme();
  setupSidebarToggle();
  setupSearch();
  setupViewToggle();
  setupFilterChips();
  setupModal();
  updateUI();
}

function loadState() {
  Promise.all([
    DB.get('library', []),
    DB.get('history', []),
    DB.get('favorites', []),
    DB.get('generationCount', 0),
    DB.get('darkMode', true),
    DB.get('compactSidebar', false),
    DB.get('autoplay', true),
    DB.get('sound', false),
    DB.get('autoSave', true),
    DB.get('defaultRes', '720p'),
    DB.get('defaultDur', 10),
    DB.get('defaultRatio', '16:9'),
    DB.get('defaultStyle', 'cinematic'),
  ]).then(([lib, hist, favs, count, dark, compact, autoplay, sound, autoSave, defRes, defDur, defRatio, defStyle]) => {
    state.library = lib;
    state.history = hist;
    state.favorites = favs;
    state.generationCount = count;

    document.body.classList.toggle('dark', dark);
    if (els.darkModeToggle) els.darkModeToggle.checked = dark;
    if (els.compactSidebarToggle) els.compactSidebarToggle.checked = compact;
    if (els.autoplayToggle) els.autoplayToggle.checked = autoplay;
    if (els.soundToggle) els.soundToggle.checked = sound;
    if (els.autoSaveToggle) els.autoSaveToggle.checked = autoSave;
    if (els.defaultRes) els.defaultRes.value = defRes;
    if (els.defaultDur) els.defaultDur.value = defDur;
    if (els.defaultRatio) els.defaultRatio.value = defRatio;
    if (els.defaultStyle) els.defaultStyle.value = defStyle;

    if (compact) els.sidebar.classList.add('compact');

    renderLibrary();
    renderHistory();
    renderFavorites();
    updateUI();
  });
}

function saveLibrary() {
  DB.set('library', state.library);
  renderLibrary();
  updateUI();
}

function saveHistory() {
  DB.set('history', state.history);
  renderHistory();
  updateUI();
}

function saveFavorites() {
  DB.set('favorites', state.favorites);
  renderFavorites();
  updateUI();
}

function navigate(page) {
  state.currentPage = page;
  els.navItems.forEach(n => n.classList.toggle('active', n.dataset.page === page));
  els.pages.forEach(p => p.classList.toggle('active', p.id === 'page-' + page));

  const titles = { generator: 'Generator', library: 'Library', history: 'History', favorites: 'Favorites', settings: 'Settings', about: 'About' };
  els.pageTitle.textContent = titles[page] || 'Genvid 1.3';

  if (page === 'library') renderLibrary();
  if (page === 'history') renderHistory();
  if (page === 'favorites') renderFavorites();
  if (page === 'about') updateUI();

  if (window.innerWidth <= 768) els.sidebar.classList.remove('open');
}

function setupNavigation() {
  els.navItems.forEach(btn => {
    btn.addEventListener('click', () => {
      btn.blur();
      navigate(btn.dataset.page);
    });
  });
}

function setupGenerator() {
  els.generateBtn.addEventListener('click', generate);
  els.promptChar = document.getElementById('promptChar');

  els.promptInput.addEventListener('input', () => {
    if (els.promptChar) els.promptChar.textContent = els.promptInput.value.length;
  });

  els.promptInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      generate();
    }
  });

  els.downloadBtn.addEventListener('click', () => {
    if (!state.currentOutput?.html) {
      showModal('No Video', 'Generate a video first.');
      return;
    }
    const blob = new Blob([state.currentOutput.html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `genvid-${state.currentOutput.id}.html`;
    a.click();
    URL.revokeObjectURL(url);
  });

  els.favBtn.addEventListener('click', () => {
    if (!state.currentOutput) {
      showModal('No Video', 'Generate a video first.');
      return;
    }
    const id = state.currentOutput.id;
    const idx = state.favorites.findIndex(f => f.id === id);
    if (idx > -1) {
      state.favorites.splice(idx, 1);
      els.favBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> Favorite`;
    } else {
      state.favorites.unshift({ ...state.currentOutput });
      els.favBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> Favorited`;
    }
    saveFavorites();
  });

  els.shareBtn.addEventListener('click', () => {
    if (!state.currentOutput) {
      showModal('No Video', 'Generate a video first.');
      return;
    }
    if (navigator.share) {
      navigator.share({
        title: 'Genvid Video',
        text: state.currentOutput.prompt,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(state.currentOutput.prompt).then(() => {
        showModal('Copied', 'Prompt copied to clipboard.');
      }).catch(() => {
        showModal('Share', 'Share feature not available on this browser.');
      });
    }
  });
}

async function generate() {
  const prompt = els.promptInput.value.trim();
  if (!prompt) {
    els.promptInput.focus();
    showModal('No Prompt', 'Please enter a video description before generating.');
    return;
  }

  const apiKey = await DB.get('geminiApiKey', '');
  if (!apiKey) {
    showModal('API Key Required', 'Please add your Gemini API key in Settings before generating.');
    return;
  }

  state.isGenerating = true;
  els.generateBtn.classList.add('loading');
  els.generateBtn.disabled = true;

  els.outputCard.style.display = 'block';
  els.videoPlayer.style.display = 'none';
  els.outputPlaceholder.style.display = 'block';
  els.outputPlaceholder.innerHTML = `<div class="gen-loading"><div class="status-dot generating" style="margin:0 auto 12px;"></div><p>Generating your video...</p><p style="font-size:0.75rem;opacity:0.6;margin-top:6px;">${prompt.slice(0,50)}${prompt.length>50?'...':''}</p></div>`;
  els.outputStatusText.textContent = 'Generating...';

  const settings = {
    resolution: els.resolutionSelect.value,
    ratio: els.ratioSelect.value,
    duration: els.durationSelect.value,
    style: els.styleSelect.value,
  };

  try {
    const html = await callGemini(prompt, settings, apiKey);

    state.isGenerating = false;
    els.generateBtn.classList.remove('loading');
    els.generateBtn.disabled = false;
    els.outputStatusText.textContent = 'Generated';

    state.generationCount++;
    DB.set('generationCount', state.generationCount);

    const outputData = { prompt, settings, timestamp: Date.now(), id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), html };
    state.currentOutput = outputData;

    renderVideo(html);

    const metaParts = [`${settings.resolution}`, `${settings.ratio}`, `${settings.duration}s`, settings.style];
    els.outputMeta.textContent = metaParts.join(' · ') + ` · ${new Date().toLocaleString()}`;

    const autoSave = els.autoSaveToggle ? els.autoSaveToggle.checked : true;
    if (autoSave) {
      state.library.unshift({ ...outputData });
      saveLibrary();
      state.history.unshift({ ...outputData });
      saveHistory();
    } else {
      state.history.unshift({ ...outputData });
      saveHistory();
    }
  } catch (err) {
    state.isGenerating = false;
    els.generateBtn.classList.remove('loading');
    els.generateBtn.disabled = false;
    els.outputStatusText.textContent = 'Error';
    els.outputPlaceholder.style.display = 'block';
    els.outputPlaceholder.innerHTML = `<div style="padding:40px;text-align:center;color:var(--text-2);"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="1.5" style="margin:0 auto 12px;"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg><p style="color:#ef4444;">Generation Failed</p><p style="font-size:0.8rem;margin-top:4px;">${err.message}</p></div>`;
    showModal('Generation Failed', err.message);
  }
}

async function callGemini(prompt, settings, apiKey) {
  const model = els.apiModelSelect ? els.apiModelSelect.value : 'gemini-2.0-flash';

  const systemPrompt = `You are a creative HTML/CSS/JS developer. Generate a single self-contained HTML file that renders a photorealistic video/animation based on the user's prompt.

CRITICAL: Output ONLY the raw HTML code. No markdown, no backticks, no explanations. The HTML must be complete and runnable standalone.

SCENE & RENDERING:
- Use WebGPU/WebGL via Canvas API for rendering. If 3D is needed, use Three.js from CDN: https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js
- The animation must auto-start and loop seamlessly. Duration hint: ${settings.duration}s.
- Style: ${settings.style}. Match this visual aesthetic.
- Aspect ratio: ${settings.ratio}. Fit the canvas exactly.
- Make it photorealistic: proper lighting, shadows, materials, post-processing.
- Fit the container dimensions exactly (width:100%, height:100%).

VIDEO CONTROLS (EMBEDDED IN THE HTML):
- Include a play/pause toggle button at the bottom center (play triangle when paused, pause bars when playing).
- Include a replay button that shows in the center when paused/ended.
- Include a thin progress bar at the bottom showing elapsed time.
- The controls should fade out after 2s of no mouse movement and reappear on hover.
- Style controls with semi-transparent dark background and white icons.

NO OTHER INTERACTIVITY: No orbit controls, no scrolling, no click-drag, no pointer events on the canvas. Only the video controls.

TECHNICAL:
- Use requestAnimationFrame for smooth animation.
- Make it visually impressive and beautiful.
- Handle window resizing gracefully.
- No external resources except Three.js if absolutely needed.`;

  const body = {
    contents: [{
      parts: [{ text: systemPrompt + '\n\nUser prompt: ' + prompt }]
    }],
    generationConfig: {
      temperature: 0.7,
      topP: 0.95,
      topK: 40,
      maxOutputTokens: 32768,
    }
  };

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    const msg = errData.error?.message || `API error: ${res.status} ${res.statusText}`;
    throw new Error(msg);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  if (!text) throw new Error('Gemini returned an empty response');

  const cleaned = text.replace(/^```(?:html)?\s*|```$/gi, '').trim();
  return cleaned;
}

function renderVideo(html) {
  els.outputPlaceholder.style.display = 'none';
  els.videoPlayer.style.display = 'block';

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);

  if (state._currentVideoUrl) {
    URL.revokeObjectURL(state._currentVideoUrl);
  }
  state._currentVideoUrl = url;

  els.videoFrame.src = url;
}

function renderLibrary() {
  if (!els.libraryGrid) return;
  if (state.library.length === 0) {
    els.libraryGrid.innerHTML = `<div class="empty-state"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg><h3>No videos yet</h3><p>Generate your first video and it will appear here.</p></div>`;
    return;
  }

  const search = els.librarySearch ? els.librarySearch.value.toLowerCase() : '';
  let items = state.library;
  if (search) items = items.filter(i => i.prompt.toLowerCase().includes(search));

  els.libraryGrid.innerHTML = items.map(item => `
    <div class="library-item" data-id="${item.id}">
      <div class="thumb">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>
      </div>
      <div class="info">
        <h4>${item.prompt.slice(0, 40)}${item.prompt.length > 40 ? '...' : ''}</h4>
        <p>${item.settings.resolution} · ${item.settings.ratio} · ${item.settings.duration}s</p>
      </div>
    </div>
  `).join('');

  els.libraryGrid.querySelectorAll('.library-item').forEach(el => {
    el.addEventListener('click', () => showVideoDetail(el.dataset.id));
  });
}

function renderHistory() {
  if (!els.historyList) return;
  if (state.history.length === 0) {
    els.historyList.innerHTML = `<div class="empty-state"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg><h3>No history yet</h3><p>Your generation history will show up here.</p></div>`;
    return;
  }

  els.historyList.innerHTML = state.history.map(item => `
    <div class="history-item">
      <span class="prompt-preview">${item.prompt.slice(0, 80)}${item.prompt.length > 80 ? '...' : ''}</span>
      <span class="meta">${new Date(item.timestamp).toLocaleDateString()} ${item.settings.resolution}</span>
      <div class="actions">
        <button class="btn-secondary btn-sm" onclick="showVideoDetail('${item.id}')">View</button>
        <button class="btn-secondary btn-sm" onclick="deleteHistoryItem('${item.id}')">Delete</button>
      </div>
    </div>
  `).join('');
}

window.deleteHistoryItem = function(id) {
  state.history = state.history.filter(i => i.id !== id);
  saveHistory();
};

function renderFavorites() {
  if (!els.favGrid) return;
  if (state.favorites.length === 0) {
    els.favGrid.innerHTML = `<div class="empty-state"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg><h3>No favorites yet</h3><p>Star your best generations to find them here.</p></div>`;
    return;
  }

  els.favGrid.innerHTML = state.favorites.map(item => `
    <div class="library-item" data-id="${item.id}">
      <div class="thumb">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>
      </div>
      <div class="info">
        <h4>${item.prompt.slice(0, 40)}${item.prompt.length > 40 ? '...' : ''}</h4>
        <p>${item.settings.resolution} · ${item.settings.ratio} · ${item.settings.duration}s</p>
      </div>
    </div>
  `).join('');

  els.favGrid.querySelectorAll('.library-item').forEach(el => {
    el.addEventListener('click', () => showVideoDetail(el.dataset.id));
  });
}

window.showVideoDetail = function(id) {
  const item = state.library.find(i => i.id === id) || state.history.find(i => i.id === id);
  if (!item) return;

  const isFav = state.favorites.some(f => f.id === id);

  let videoHtml = `<div style="background:var(--surface-2);border-radius:var(--radius-sm);padding:40px;text-align:center;margin-bottom:16px;"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin:0 auto 12px;opacity:0.5;"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg><p style="font-weight:500;">Generated Video</p></div>`;

  if (item.html) {
    const blob = new Blob([item.html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    if (state._modalVideoUrl) URL.revokeObjectURL(state._modalVideoUrl);
    state._modalVideoUrl = url;
    videoHtml = `<div style="background:#000;border-radius:var(--radius-sm);overflow:hidden;margin-bottom:16px;aspect-ratio:16/9;max-height:300px;"><iframe sandbox="allow-scripts" style="width:100%;height:100%;border:none;background:#000;" src="${url}"></iframe></div>`;
  }

  els.modalTitle.textContent = 'Video Details';
  els.modalBody.innerHTML = `
    ${videoHtml}
    <p><strong>Prompt:</strong> ${item.prompt}</p>
    <p style="margin-top:8px;"><strong>Settings:</strong> ${item.settings.resolution} · ${item.settings.ratio} · ${item.settings.duration}s · ${item.settings.style}</p>
    <p style="margin-top:8px;font-size:0.8rem;color:var(--text-2);">${new Date(item.timestamp).toLocaleString()}</p>
    <div style="display:flex;gap:8px;margin-top:16px;">
      <button class="btn-secondary btn-sm" onclick="toggleFavorite('${item.id}')">${isFav ? '★ Favorited' : '☆ Add to Favorites'}</button>
      ${item.html ? `<button class="btn-secondary btn-sm" onclick="downloadVideoDetail('${item.id}')">Download</button>` : ''}
    </div>
  `;
  els.modalOverlay.style.display = 'flex';
};

window.downloadVideoDetail = function(id) {
  const item = state.library.find(i => i.id === id) || state.history.find(i => i.id === id);
  if (!item?.html) return;
  const blob = new Blob([item.html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `genvid-${id}.html`;
  a.click();
  URL.revokeObjectURL(url);
};

window.toggleFavorite = function(id) {
  const item = state.library.find(i => i.id === id) || state.history.find(i => i.id === id);
  if (!item) return;

  const idx = state.favorites.findIndex(f => f.id === id);
  if (idx > -1) {
    state.favorites.splice(idx, 1);
  } else {
    state.favorites.unshift({ ...item });
  }
  saveFavorites();
  els.modalOverlay.style.display = 'none';
};

function updateUI() {
  if (els.totalGenerations) els.totalGenerations.textContent = state.generationCount;
  if (els.totalFavorites) els.totalFavorites.textContent = state.favorites.length;
  if (els.libraryCount) els.libraryCount.textContent = state.library.length;
  if (els.librarySize) els.librarySize.textContent = `${state.library.length} items`;
  if (els.storageUsed) {
    const total = state.library.length + state.history.length + state.favorites.length;
    els.storageUsed.textContent = `${(total * 0.5).toFixed(1)} KB`;
  }
}

function setupTheme() {
  els.darkModeToggle.addEventListener('change', () => {
    const dark = els.darkModeToggle.checked;
    document.body.classList.toggle('dark', dark);
    DB.set('darkMode', dark);
  });

  els.themeToggle.addEventListener('click', () => {
    const dark = !els.darkModeToggle.checked;
    els.darkModeToggle.checked = dark;
    document.body.classList.toggle('dark', dark);
    DB.set('darkMode', dark);
  });

  els.compactSidebarToggle.addEventListener('change', () => {
    els.sidebar.classList.toggle('compact', els.compactSidebarToggle.checked);
    DB.set('compactSidebar', els.compactSidebarToggle.checked);
  });

  els.autoplayToggle.addEventListener('change', () => DB.set('autoplay', els.autoplayToggle.checked));
  els.soundToggle.addEventListener('change', () => DB.set('sound', els.soundToggle.checked));
  els.autoSaveToggle.addEventListener('change', () => DB.set('autoSave', els.autoSaveToggle.checked));

  els.defaultRes.addEventListener('change', () => {
    DB.set('defaultRes', els.defaultRes.value);
    if (els.resolutionSelect) els.resolutionSelect.value = els.defaultRes.value;
  });
  els.defaultDur.addEventListener('change', () => {
    DB.set('defaultDur', els.defaultDur.value);
    if (els.durationSelect) els.durationSelect.value = els.defaultDur.value;
  });
  els.defaultRatio.addEventListener('change', () => {
    DB.set('defaultRatio', els.defaultRatio.value);
    if (els.ratioSelect) els.ratioSelect.value = els.defaultRatio.value;
  });
  els.defaultStyle.addEventListener('change', () => {
    DB.set('defaultStyle', els.defaultStyle.value);
    if (els.styleSelect) els.styleSelect.value = els.defaultStyle.value;
  });
}

function setupSidebarToggle() {
  const overlay = document.getElementById('sidebarOverlay');

  els.sidebarToggle.addEventListener('click', () => {
    els.sidebar.classList.toggle('open');
    if (window.innerWidth <= 768) {
      overlay.classList.toggle('visible', els.sidebar.classList.contains('open'));
    }
  });

  overlay.addEventListener('click', () => {
    els.sidebar.classList.remove('open');
    overlay.classList.remove('visible');
  });

  document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768 && els.sidebar.classList.contains('open')) {
      if (!els.sidebar.contains(e.target) && !els.sidebarToggle.contains(e.target)) {
        els.sidebar.classList.remove('open');
        overlay.classList.remove('visible');
      }
    }
  });
}

function setupSearch() {
  if (els.librarySearch) {
    els.librarySearch.addEventListener('input', renderLibrary);
  }
  if (els.searchToggle) {
    els.searchToggle.addEventListener('click', () => {
      if (state.currentPage !== 'library') navigate('library');
      setTimeout(() => els.librarySearch?.focus(), 100);
    });
  }
}

function setupViewToggle() {
  document.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const view = btn.dataset.view;
      els.libraryGrid.classList.toggle('list-view', view === 'list');
    });
  });
}

function setupFilterChips() {
  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      const filter = chip.dataset.filter;
      if (filter === 'all') renderLibrary();
      else if (filter === 'recent') {
        state.library.sort((a, b) => b.timestamp - a.timestamp);
        renderLibrary();
      } else {
        const filtered = state.library.filter(i => i.settings.style === filter);
        els.libraryGrid.innerHTML = filtered.length ? '' : `<div class="empty-state"><h3>No ${filter} videos</h3></div>`;
        if (filtered.length) {
          els.libraryGrid.innerHTML = filtered.map(item => `
            <div class="library-item" data-id="${item.id}">
              <div class="thumb"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg></div>
              <div class="info"><h4>${item.prompt.slice(0, 40)}${item.prompt.length > 40 ? '...' : ''}</h4><p>${item.settings.resolution} · ${item.settings.ratio} · ${item.settings.duration}s</p></div>
            </div>
          `).join('');
          els.libraryGrid.querySelectorAll('.library-item').forEach(el => {
            el.addEventListener('click', () => showVideoDetail(el.dataset.id));
          });
        }
      }
    });
  });
}

function setupModal() {
  els.modalClose.addEventListener('click', () => {
    els.modalOverlay.style.display = 'none';
    if (state._modalVideoUrl) { URL.revokeObjectURL(state._modalVideoUrl); state._modalVideoUrl = null; }
  });
  els.modalOverlay.addEventListener('click', (e) => {
    if (e.target === els.modalOverlay) {
      els.modalOverlay.style.display = 'none';
      if (state._modalVideoUrl) { URL.revokeObjectURL(state._modalVideoUrl); state._modalVideoUrl = null; }
    }
  });
}

function showModal(title, body) {
  els.modalTitle.textContent = title;
  els.modalBody.innerHTML = `<p>${body}</p>`;
  els.modalOverlay.style.display = 'flex';
}

function setupSettings() {
  els.clearHistoryBtn.addEventListener('click', () => {
    if (state.history.length === 0) return;
    state.history = [];
    saveHistory();
  });

  els.exportDataBtn.addEventListener('click', () => {
    const data = {
      version: '1.3.0',
      exported: new Date().toISOString(),
      stats: {
        totalGenerations: state.generationCount,
        libraryItems: state.library.length,
        historyItems: state.history.length,
        favoritesItems: state.favorites.length,
      },
      library: state.library,
      history: state.history,
      favorites: state.favorites,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `genvid-export-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  DB.get('geminiApiKey', '').then(key => {
    if (els.apiKeyInput && key) els.apiKeyInput.value = key;
  });

  els.saveApiKeyBtn.addEventListener('click', () => {
    const key = els.apiKeyInput.value.trim();
    if (!key) {
      showModal('API Key', 'Please enter a valid API key.');
      return;
    }
    DB.set('geminiApiKey', key);
    showModal('API Key Saved', 'Your Gemini API key has been saved.');
  });

  els.clearApiKeyBtn.addEventListener('click', () => {
    DB.remove('geminiApiKey');
    els.apiKeyInput.value = '';
    showModal('API Key Cleared', 'Your Gemini API key has been removed.');
  });
}

document.addEventListener('DOMContentLoaded', init);
