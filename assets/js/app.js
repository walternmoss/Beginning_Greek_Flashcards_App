(() => {
  const STORAGE_KEY = 'beginning_greek_progress_v1';
  const THEME_KEY = 'beginning_greek_theme_v1';

  let allVocab = [];
  let filteredDeck = [];
  let currentIndex = 0;
  let progressMap = {}; // id -> 'again' | 'good' | 'mastered'

  const state = {
    view: 'cards',
    search: '',
    pos: 'ALL',
    sub: 'ALL',
    alpha: 'ALL',
    limit: 0,
    unmasteredOnly: false,
    showArticles: true,
    showForms: true,
    direction: 'grk-to-eng',
    focusMode: false,
    cardFullscreen: false
  };

  // DOM refs
  const el = {
    tabCards: document.getElementById('tab-cards'),
    tabList: document.getElementById('tab-list'),
    themeBtn: document.getElementById('theme-btn'),
    searchInput: document.getElementById('search-input'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    posFilter: document.getElementById('pos-filter'),
    subFilter: document.getElementById('sub-filter'),
    alphaFilter: document.getElementById('alpha-filter'),
    limitFilter: document.getElementById('limit-filter'),
    toggleUnmastered: document.getElementById('toggle-unmastered'),
    toggleArticles: document.getElementById('toggle-articles'),
    toggleForms: document.getElementById('toggle-forms'),
    deckCount: document.getElementById('deck-count'),
    masteredCount: document.getElementById('mastered-count'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    emptyState: document.getElementById('empty-state'),
    emptyResetBtn: document.getElementById('empty-reset-btn'),
    cardsView: document.getElementById('cards-view'),
    listView: document.getElementById('list-view'),
    directionSelect: document.getElementById('direction-select'),
    progressLabel: document.getElementById('progress-label'),
    progressFill: document.getElementById('progress-fill'),
    shuffleBtn: document.getElementById('shuffle-btn'),
    focusBtn: document.getElementById('focus-btn'),
    fullscreenBtn: document.getElementById('fullscreen-btn'),
    exitFullscreenBtn: document.getElementById('exit-fullscreen-btn'),
    flashcard: document.getElementById('flashcard'),
    frontPosBadge: document.getElementById('front-pos-badge'),
    frontStatusBadge: document.getElementById('front-status-badge'),
    frontMain: document.getElementById('front-main'),
    frontSub: document.getElementById('front-sub'),
    backPosBadge: document.getElementById('back-pos-badge'),
    backIdBadge: document.getElementById('back-id-badge'),
    backGreek: document.getElementById('back-greek'),
    backForms: document.getElementById('back-forms'),
    backEnglish: document.getElementById('back-english'),
    prevBtn: document.getElementById('prev-btn'),
    nextBtn: document.getElementById('next-btn'),
    rateAgain: document.getElementById('rate-again'),
    rateGood: document.getElementById('rate-good'),
    rateMastered: document.getElementById('rate-mastered'),
    vocabTbody: document.getElementById('vocab-tbody')
  };

  function stripGreekDiacritics(str) {
    return str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .normalize('NFC')
      .toLowerCase();
  }

  function loadProgress() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) progressMap = JSON.parse(saved);
    } catch (_) {}
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progressMap));
    } catch (_) {}
    updateStats();
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark') {
      document.body.classList.add('dark');
      el.themeBtn.textContent = 'Light Mode';
    }
    el.themeBtn.addEventListener('click', () => {
      const isDark = document.body.classList.toggle('dark');
      el.themeBtn.textContent = isDark ? 'Light Mode' : 'Dark Mode';
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    });
  }

  function populateDropdowns() {
    // Parts of speech
    const posCounts = {};
    allVocab.forEach(item => {
      posCounts[item.pos] = (posCounts[item.pos] || 0) + 1;
    });
    Object.entries(posCounts)
      .sort((a, b) => b[1] - a[1])
      .forEach(([pos, count]) => {
        const opt = document.createElement('option');
        opt.value = pos;
        opt.textContent = `${pos} (${count})`;
        el.posFilter.appendChild(opt);
      });

    // Alphabet letters in order
    const seenAlpha = [];
    allVocab.forEach(item => {
      if (!seenAlpha.includes(item.alpha)) seenAlpha.push(item.alpha);
    });
    seenAlpha.forEach(letter => {
      const opt = document.createElement('option');
      opt.value = letter;
      opt.textContent = `Starts with ${letter}`;
      el.alphaFilter.appendChild(opt);
    });

    updateSubFilterOptions();
  }

  function updateSubFilterOptions() {
    const prevVal = state.sub;
    el.subFilter.innerHTML = '<option value="ALL">All Forms / Genders</option>';

    const subset = state.pos === 'ALL'
      ? allVocab
      : allVocab.filter(item => item.pos === state.pos);

    const subCounts = {};
    subset.forEach(item => {
      if (item.pos === 'Noun' && item.gender) {
        const gLabel = `Gender ${item.gender}`;
        subCounts[gLabel] = (subCounts[gLabel] || 0) + 1;
      }
      if (item.grammar && item.grammar !== item.pos) {
        item.grammar.split(',').map(s => s.trim()).forEach(tag => {
          subCounts[tag] = (subCounts[tag] || 0) + 1;
        });
      }
    });

    Object.entries(subCounts)
      .sort((a, b) => b[1] - a[1])
      .forEach(([label, count]) => {
        const opt = document.createElement('option');
        opt.value = label;
        opt.textContent = `${label} (${count})`;
        el.subFilter.appendChild(opt);
      });

    if ([...el.subFilter.options].some(o => o.value === prevVal)) {
      el.subFilter.value = prevVal;
    } else {
      state.sub = 'ALL';
      el.subFilter.value = 'ALL';
    }
  }

  function applyFilters(keepIndex = false) {
    const q = stripGreekDiacritics(state.search.trim());
    el.clearSearchBtn.classList.toggle('hidden', q.length === 0);

    let result = allVocab.filter(item => {
      if (state.pos !== 'ALL' && item.pos !== state.pos) return false;

      if (state.sub !== 'ALL') {
        if (state.sub.startsWith('Gender ')) {
          const targetGender = state.sub.replace('Gender ', '');
          if (item.gender !== targetGender) return false;
        } else {
          const tags = (item.grammar || '').split(',').map(s => s.trim());
          if (!tags.includes(state.sub)) return false;
        }
      }

      if (state.alpha !== 'ALL' && item.alpha !== state.alpha) return false;

      if (state.unmasteredOnly && progressMap[item.id] === 'mastered') return false;

      if (q) {
        const engMatch = item.english.toLowerCase().includes(q);
        const grkMatch = item.search.includes(q) || stripGreekDiacritics(item.forms).includes(q);
        if (!engMatch && !grkMatch) return false;
      }

      return true;
    });

    if (state.limit > 0 && result.length > state.limit) {
      result = result.slice(0, state.limit);
    }

    filteredDeck = result;
    if (!keepIndex || currentIndex >= filteredDeck.length) {
      currentIndex = 0;
    }

    updateStats();
    renderActiveView();
  }

  function updateStats() {
    const masteredTotal = Object.values(progressMap).filter(v => v === 'mastered').length;
    el.deckCount.textContent = `${filteredDeck.length.toLocaleString()} card${filteredDeck.length === 1 ? '' : 's'}`;
    el.masteredCount.textContent = `${masteredTotal.toLocaleString()} mastered`;
  }

  function formatGreekDisplay(item) {
    if (state.showArticles && item.article) {
      return `${item.article} ${item.lemma}`;
    }
    return item.lemma;
  }

  function formatFormsDisplay(item) {
    if (!state.showForms) return '';
    const parts = [];
    if (item.forms) parts.push(item.forms);
    if (item.gender) parts.push(item.gender);
    return parts.join(' ');
  }

  function getStatusMeta(id) {
    const st = progressMap[id];
    if (st === 'mastered') return { label: 'Mastered', cls: 'badge-good' };
    if (st === 'good') return { label: 'Got It', cls: 'badge' };
    if (st === 'again') return { label: 'Review', cls: 'badge-warn' };
    return { label: 'New', cls: 'badge-muted' };
  }

  function renderActiveView() {
    const isEmpty = filteredDeck.length === 0;
    el.emptyState.classList.toggle('hidden', !isEmpty);
    el.cardsView.classList.toggle('hidden', isEmpty || state.view !== 'cards');
    el.listView.classList.toggle('hidden', isEmpty || state.view !== 'list');

    if (isEmpty) return;

    if (state.view === 'cards') {
      renderFlashcard();
    } else {
      renderTable();
    }
  }

  function renderFlashcard() {
    const item = filteredDeck[currentIndex];
    el.flashcard.classList.remove('flipped');

    const total = filteredDeck.length;
    el.progressLabel.textContent = `${currentIndex + 1} / ${total.toLocaleString()}`;
    el.progressFill.style.width = `${((currentIndex + 1) / total) * 100}%`;

    const badgeText = item.grammar && item.grammar !== item.pos
      ? `${item.pos} · ${item.grammar}`
      : item.pos;
    el.frontPosBadge.textContent = badgeText;
    el.backPosBadge.textContent = badgeText;
    el.backIdBadge.textContent = `#${item.id}`;

    const st = getStatusMeta(item.id);
    el.frontStatusBadge.textContent = st.label;
    el.frontStatusBadge.className = `badge ${st.cls}`;

    const greekDisplay = formatGreekDisplay(item);
    const formsDisplay = formatFormsDisplay(item);

    // Front face based on study direction
    el.frontMain.classList.remove('english-prompt');
    if (state.direction === 'eng-to-grk') {
      el.frontMain.classList.add('english-prompt');
      el.frontMain.textContent = item.english;
      el.frontSub.textContent = item.gender ? `Noun ${item.gender}` : item.pos;
    } else if (state.direction === 'grk-to-forms') {
      el.frontMain.textContent = item.lemma;
      el.frontSub.textContent = 'Recall forms, gender & meaning';
    } else {
      el.frontMain.textContent = greekDisplay;
      el.frontSub.textContent = formsDisplay;
    }

    // Back face always gives complete clean answer
    el.backGreek.textContent = greekDisplay;
    el.backForms.textContent = formsDisplay || (item.gender || '');
    el.backEnglish.textContent = item.english;
  }

  function renderTable() {
    const rowsHtml = filteredDeck.map(item => {
      const st = getStatusMeta(item.id);
      const greekStr = formatGreekDisplay(item);
      const formsStr = [item.forms, item.gender].filter(Boolean).join(' ');
      const posStr = item.grammar && item.grammar !== item.pos
        ? `${item.pos} (${item.grammar})`
        : item.pos;
      return `
        <tr>
          <td>${item.id}</td>
          <td class="cell-greek">${escapeHtml(greekStr)}</td>
          <td class="cell-forms">${escapeHtml(formsStr)}</td>
          <td>${escapeHtml(posStr)}</td>
          <td>${escapeHtml(item.english)}</td>
          <td><span class="status-pill ${st.cls}" data-cycle-id="${item.id}" title="Click to cycle status">${st.label}</span></td>
        </tr>
      `;
    }).join('');
    el.vocabTbody.innerHTML = rowsHtml;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function stepCard(delta) {
    if (!filteredDeck.length) return;
    currentIndex = (currentIndex + delta + filteredDeck.length) % filteredDeck.length;
    renderFlashcard();
  }

  function rateCurrent(status) {
    if (!filteredDeck.length) return;
    const item = filteredDeck[currentIndex];
    progressMap[item.id] = status;
    saveProgress();
    if (state.unmasteredOnly && status === 'mastered') {
      applyFilters(true);
    } else {
      stepCard(1);
    }
  }

  function shuffleDeck() {
    for (let i = filteredDeck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [filteredDeck[i], filteredDeck[j]] = [filteredDeck[j], filteredDeck[i]];
    }
    currentIndex = 0;
    renderFlashcard();
  }

  function resetAllFilters() {
    state.search = '';
    state.pos = 'ALL';
    state.sub = 'ALL';
    state.alpha = 'ALL';
    state.limit = 0;
    state.unmasteredOnly = false;
    el.searchInput.value = '';
    el.posFilter.value = 'ALL';
    updateSubFilterOptions();
    el.alphaFilter.value = 'ALL';
    el.limitFilter.value = '0';
    el.toggleUnmastered.classList.remove('active');
    el.toggleUnmastered.setAttribute('aria-pressed', 'false');
    applyFilters(false);
  }

  function bindEvents() {
    el.tabCards.addEventListener('click', () => {
      state.view = 'cards';
      el.tabCards.classList.add('active');
      el.tabList.classList.remove('active');
      renderActiveView();
    });

    el.tabList.addEventListener('click', () => {
      state.view = 'list';
      el.tabList.classList.add('active');
      el.tabCards.classList.remove('active');
      renderActiveView();
    });

    el.searchInput.addEventListener('input', e => {
      state.search = e.target.value;
      applyFilters(false);
    });

    el.clearSearchBtn.addEventListener('click', () => {
      state.search = '';
      el.searchInput.value = '';
      applyFilters(false);
      el.searchInput.focus();
    });

    el.posFilter.addEventListener('change', e => {
      state.pos = e.target.value;
      updateSubFilterOptions();
      applyFilters(false);
    });

    el.subFilter.addEventListener('change', e => {
      state.sub = e.target.value;
      applyFilters(false);
    });

    el.alphaFilter.addEventListener('change', e => {
      state.alpha = e.target.value;
      applyFilters(false);
    });

    el.limitFilter.addEventListener('change', e => {
      state.limit = Number(e.target.value);
      applyFilters(false);
    });

    el.toggleUnmastered.addEventListener('click', () => {
      state.unmasteredOnly = !state.unmasteredOnly;
      el.toggleUnmastered.classList.toggle('active', state.unmasteredOnly);
      el.toggleUnmastered.setAttribute('aria-pressed', String(state.unmasteredOnly));
      applyFilters(false);
    });

    el.toggleArticles.addEventListener('click', () => {
      state.showArticles = !state.showArticles;
      el.toggleArticles.classList.toggle('active', state.showArticles);
      el.toggleArticles.setAttribute('aria-pressed', String(state.showArticles));
      renderActiveView();
    });

    el.toggleForms.addEventListener('click', () => {
      state.showForms = !state.showForms;
      el.toggleForms.classList.toggle('active', state.showForms);
      el.toggleForms.setAttribute('aria-pressed', String(state.showForms));
      renderActiveView();
    });

    el.resetFiltersBtn.addEventListener('click', resetAllFilters);
    el.emptyResetBtn.addEventListener('click', resetAllFilters);

    el.directionSelect.addEventListener('change', e => {
      state.direction = e.target.value;
      renderFlashcard();
    });

    el.shuffleBtn.addEventListener('click', shuffleDeck);

    el.focusBtn.addEventListener('click', () => {
      state.focusMode = !state.focusMode;
      document.body.classList.toggle('focus-mode', state.focusMode);
      el.focusBtn.textContent = state.focusMode ? 'Show Filters' : 'Focus Mode';
    });

    function setCardFullscreen(active) {
      state.cardFullscreen = active;
      document.body.classList.toggle('card-fullscreen', active);
      el.exitFullscreenBtn.classList.toggle('hidden', !active);
      el.fullscreenBtn.textContent = active ? 'Exit Fullscreen' : 'Phone Fullscreen';
      if (!active && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    }

    el.fullscreenBtn.addEventListener('click', () => {
      const next = !state.cardFullscreen;
      setCardFullscreen(next);
      if (next && el.cardsView.requestFullscreen && window.innerWidth <= 768) {
        el.cardsView.requestFullscreen().catch(() => {});
      }
    });

    el.exitFullscreenBtn.addEventListener('click', () => {
      setCardFullscreen(false);
    });

    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && state.cardFullscreen && window.innerWidth <= 768) {
        setCardFullscreen(false);
      }
    });

    let suppressNextClick = false;
    el.flashcard.addEventListener('click', () => {
      if (suppressNextClick) {
        suppressNextClick = false;
        return;
      }
      el.flashcard.classList.toggle('flipped');
    });

    el.prevBtn.addEventListener('click', () => stepCard(-1));
    el.nextBtn.addEventListener('click', () => stepCard(1));
    el.rateAgain.addEventListener('click', () => rateCurrent('again'));
    el.rateGood.addEventListener('click', () => rateCurrent('good'));
    el.rateMastered.addEventListener('click', () => rateCurrent('mastered'));

    // Cycle status in table view
    el.vocabTbody.addEventListener('click', e => {
      const pill = e.target.closest('[data-cycle-id]');
      if (!pill) return;
      const id = Number(pill.dataset.cycleId);
      const order = [undefined, 'again', 'good', 'mastered'];
      const next = order[(order.indexOf(progressMap[id]) + 1) % order.length];
      if (next) progressMap[id] = next;
      else delete progressMap[id];
      saveProgress();
      renderTable();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', e => {
      if (document.activeElement === el.searchInput) return;
      if (state.view !== 'cards' || !filteredDeck.length) return;

      if (e.key === 'Escape' && state.cardFullscreen) {
        setCardFullscreen(false);
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        el.flashcard.classList.toggle('flipped');
      } else if (e.key === 'ArrowRight') {
        stepCard(1);
      } else if (e.key === 'ArrowLeft') {
        stepCard(-1);
      } else if (e.key === '1') {
        rateCurrent('again');
      } else if (e.key === '2') {
        rateCurrent('good');
      } else if (e.key === '3') {
        rateCurrent('mastered');
      }
    });

    // Touch swipe on flashcard with live horizontal drag feedback
    let touchStartX = 0;
    let touchStartY = 0;
    let currentDx = 0;
    let isHorizontalSwipe = false;

    el.flashcard.addEventListener('touchstart', e => {
      const t = e.changedTouches[0];
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      currentDx = 0;
      isHorizontalSwipe = false;
      el.flashcard.classList.add('swiping');
      el.flashcard.classList.remove('swipe-left', 'swipe-right');
    }, { passive: true });

    el.flashcard.addEventListener('touchmove', e => {
      const t = e.changedTouches[0];
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;
      if (!isHorizontalSwipe && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        isHorizontalSwipe = true;
      }
      if (isHorizontalSwipe) {
        currentDx = dx;
        const clamped = Math.max(-110, Math.min(110, dx));
        const tilt = clamped * 0.04;
        el.flashcard.style.transform = `translateX(${clamped}px) rotate(${tilt}deg)`;
      }
    }, { passive: true });

    el.flashcard.addEventListener('touchend', e => {
      const t = e.changedTouches[0];
      const dx = currentDx || (t.clientX - touchStartX);
      el.flashcard.classList.remove('swiping');
      el.flashcard.style.transform = '';

      if (isHorizontalSwipe && Math.abs(dx) > 48) {
        suppressNextClick = true;
        setTimeout(() => { suppressNextClick = false; }, 60);
        const dir = dx < 0 ? 1 : -1;
        el.flashcard.classList.add(dir > 0 ? 'swipe-left' : 'swipe-right');
        setTimeout(() => {
          el.flashcard.classList.remove('swipe-left', 'swipe-right');
          stepCard(dir);
        }, 120);
      }
      currentDx = 0;
      isHorizontalSwipe = false;
    }, { passive: true });
  }

  async function init() {
    initTheme();
    loadProgress();
    bindEvents();

    const resp = await fetch('data/vocab.json');
    allVocab = await resp.json();
    populateDropdowns();
    applyFilters(false);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  init();
})();
