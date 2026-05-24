/* ======================================
   CaloriFlow — Application Logic
   ====================================== */

(function () {
  'use strict';

  // ===== Constants =====
  const STORAGE_KEYS = {
    ENTRIES: 'caloriflow_entries',
    EXERCISES: 'caloriflow_exercises',
    SETTINGS: 'caloriflow_settings',
  };

  const DEFAULT_SETTINGS = {
    goal: 2000,
    name: '',
  };

  const MEALS = ['breakfast', 'lunch', 'dinner', 'snacks'];

  // ===== State =====
  let currentDate = getTodayStr();
  let settings = loadSettings();

  // ===== DOM References =====
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // Inject SVG gradient definition for the ring
  injectSVGGradient();

  // ===== Initialization =====
  document.addEventListener('DOMContentLoaded', init);

  function init() {
    renderDate();
    renderStats();
    renderMeals();
    bindEvents();
    applySettings();
  }

  // ===== SVG Gradient =====
  function injectSVGGradient() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'svg-defs');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `
      <defs>
        <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#7c5cfc" />
          <stop offset="50%" stop-color="#c084fc" />
          <stop offset="100%" stop-color="#f472b6" />
        </linearGradient>
      </defs>
    `;
    document.body.prepend(svg);
  }

  // ===== Date Helpers =====
  function getTodayStr() {
    return new Date().toISOString().split('T')[0];
  }

  function formatDateDisplay(dateStr) {
    const today = getTodayStr();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (dateStr === today) return 'Today';
    if (dateStr === yesterdayStr) return 'Yesterday';

    const d = new Date(dateStr + 'T12:00:00');
    const options = { weekday: 'short', month: 'short', day: 'numeric' };
    return d.toLocaleDateString('en-US', options);
  }

  function shiftDate(dateStr, days) {
    const d = new Date(dateStr + 'T12:00:00');
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }

  // ===== LocalStorage =====
  function loadEntries() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.ENTRIES)) || {};
    } catch {
      return {};
    }
  }

  function saveEntries(entries) {
    localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
  }

  function loadExercises() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.EXERCISES)) || {};
    } catch {
      return {};
    }
  }

  function saveExercises(exercises) {
    localStorage.setItem(STORAGE_KEYS.EXERCISES, JSON.stringify(exercises));
  }

  function loadSettings() {
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS));
      return { ...DEFAULT_SETTINGS, ...s };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings(s) {
    settings = s;
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(s));
  }

  // ===== Entry Helpers =====
  function getEntriesForDate(dateStr) {
    const all = loadEntries();
    return all[dateStr] || [];
  }

  function addEntry(dateStr, entry) {
    const all = loadEntries();
    if (!all[dateStr]) all[dateStr] = [];
    entry.id = Date.now() + Math.random().toString(36).slice(2, 6);
    entry.timestamp = new Date().toISOString();
    all[dateStr].push(entry);
    saveEntries(all);
    return entry;
  }

  function removeEntry(dateStr, entryId) {
    const all = loadEntries();
    if (!all[dateStr]) return;
    all[dateStr] = all[dateStr].filter((e) => e.id !== entryId);
    if (all[dateStr].length === 0) delete all[dateStr];
    saveEntries(all);
  }

  function getExercisesForDate(dateStr) {
    const all = loadExercises();
    return all[dateStr] || [];
  }

  function addExercise(dateStr, exercise) {
    const all = loadExercises();
    if (!all[dateStr]) all[dateStr] = [];
    exercise.id = Date.now() + Math.random().toString(36).slice(2, 6);
    exercise.timestamp = new Date().toISOString();
    all[dateStr].push(exercise);
    saveExercises(all);
    return exercise;
  }

  function removeExercise(dateStr, exerciseId) {
    const all = loadExercises();
    if (!all[dateStr]) return;
    all[dateStr] = all[dateStr].filter((e) => e.id !== exerciseId);
    if (all[dateStr].length === 0) delete all[dateStr];
    saveExercises(all);
  }

  // ===== Calorie Calculations =====
  function getConsumedForDate(dateStr) {
    const entries = getEntriesForDate(dateStr);
    return entries.reduce((sum, e) => sum + (e.calories * (e.servings || 1)), 0);
  }

  function getBurnedForDate(dateStr) {
    const exercises = getExercisesForDate(dateStr);
    return exercises.reduce((sum, e) => sum + e.calories, 0);
  }

  function getMealCalories(dateStr, meal) {
    const entries = getEntriesForDate(dateStr).filter((e) => e.meal === meal);
    return entries.reduce((sum, e) => sum + (e.calories * (e.servings || 1)), 0);
  }

  // ===== Rendering =====
  function renderDate() {
    const el = $('#current-date');
    el.textContent = formatDateDisplay(currentDate);

    // Disable next button if on today or future
    const today = getTodayStr();
    const btnNext = $('#btn-next-day');
    btnNext.disabled = currentDate >= today;
    btnNext.style.opacity = currentDate >= today ? '0.3' : '1';
  }

  function renderStats() {
    const consumed = getConsumedForDate(currentDate);
    const burned = getBurnedForDate(currentDate);
    const goal = settings.goal;
    const net = consumed - burned;
    const remaining = Math.max(0, goal - net);
    const progress = Math.min(net / goal, 1);

    // Ring
    const circumference = 2 * Math.PI * 85; // r=85
    const offset = circumference * (1 - progress);
    const ringFill = $('#ring-fill');
    ringFill.style.strokeDasharray = circumference;
    ringFill.style.strokeDashoffset = offset;

    // Change ring color when over goal
    if (net > goal) {
      ringFill.style.stroke = '#f87171';
      ringFill.style.filter = 'drop-shadow(0 0 8px rgba(248, 113, 113, 0.4))';
    } else {
      ringFill.style.stroke = 'url(#ringGradient)';
      ringFill.style.filter = 'drop-shadow(0 0 8px rgba(124, 92, 252, 0.3))';
    }

    // Animate number
    animateNumber($('#ring-calories'), remaining);
    const ringLabel = $('#ring-calories').parentElement.querySelector('.ring-label');
    ringLabel.textContent = net > goal ? 'over goal' : 'remaining';

    // Macro cards
    animateNumber($('#consumed-value'), consumed);
    $('#goal-value').textContent = goal.toLocaleString();
    animateNumber($('#burned-value'), burned);
  }

  function animateNumber(el, target) {
    const current = parseInt(el.textContent.replace(/,/g, '')) || 0;
    if (current === target) return;

    const duration = 600;
    const start = performance.now();

    function step(timestamp) {
      const elapsed = timestamp - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const value = Math.round(current + (target - current) * eased);
      el.textContent = value.toLocaleString();
      if (progress < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  function renderMeals() {
    MEALS.forEach((meal) => {
      const entries = getEntriesForDate(currentDate).filter((e) => e.meal === meal);
      const container = $(`#${meal}-items`);
      const calLabel = $(`#${meal}-cal`);
      const totalCal = getMealCalories(currentDate, meal);

      calLabel.textContent = `${totalCal.toLocaleString()} kcal`;

      container.innerHTML = '';

      entries.forEach((entry) => {
        const cal = entry.calories * (entry.servings || 1);
        const div = document.createElement('div');
        div.className = 'meal-item';
        div.innerHTML = `
          <div class="meal-item-info">
            <span class="meal-item-name">${escapeHtml(entry.name)}</span>
            <span class="meal-item-meta">${entry.servings > 1 ? entry.servings + ' servings · ' : ''}${entry.calories} kcal each</span>
          </div>
          <div class="meal-item-right">
            <span class="meal-item-cal">${cal.toLocaleString()}</span>
            <button class="btn-delete-item" data-id="${entry.id}" data-meal="${meal}" aria-label="Delete ${escapeHtml(entry.name)}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          </div>
        `;
        container.appendChild(div);
      });

      // Show exercises under burned card for all meals? No, just render exercises separately
    });

    renderExercises();
  }

  function renderExercises() {
    // We'll show exercise items under the burned macro card
    const existingList = document.querySelector('.exercises-list');
    if (existingList) existingList.remove();

    const exercises = getExercisesForDate(currentDate);
    if (exercises.length === 0) return;

    const burnedCard = $('#macro-burned');
    const list = document.createElement('div');
    list.className = 'exercises-list';
    list.style.cssText = 'position:absolute;top:100%;left:0;right:0;margin-top:8px;z-index:10;background:var(--bg-secondary);border:1px solid var(--glass-border);border-radius:var(--radius-md);padding:8px;display:none;';

    exercises.forEach((ex) => {
      const div = document.createElement('div');
      div.className = 'exercise-item';
      div.innerHTML = `
        <div class="meal-item-info">
          <span class="meal-item-name">${escapeHtml(ex.name)}</span>
        </div>
        <div class="meal-item-right">
          <span class="meal-item-cal">-${ex.calories}</span>
          <button class="btn-delete-item btn-delete-exercise" data-id="${ex.id}" aria-label="Delete ${escapeHtml(ex.name)}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      `;
      list.appendChild(div);
    });

    burnedCard.style.position = 'relative';
    burnedCard.appendChild(list);
  }

  // ===== Event Binding =====
  function bindEvents() {
    // Date nav
    $('#btn-prev-day').addEventListener('click', () => {
      currentDate = shiftDate(currentDate, -1);
      refreshAll();
    });

    $('#btn-next-day').addEventListener('click', () => {
      const today = getTodayStr();
      if (currentDate < today) {
        currentDate = shiftDate(currentDate, 1);
        refreshAll();
      }
    });

    // FAB
    $('#fab-add').addEventListener('click', () => openModal('modal-add'));

    // Meal add buttons
    $$('.btn-add-meal').forEach((btn) => {
      btn.addEventListener('click', () => {
        const meal = btn.dataset.meal;
        $('#select-meal').value = meal;
        openModal('modal-add');
      });
    });

    // Settings
    $('#btn-settings').addEventListener('click', () => {
      $('#input-goal').value = settings.goal;
      $('#input-name').value = settings.name || '';
      openModal('modal-settings');
    });

    // History
    $('#btn-history').addEventListener('click', () => {
      renderHistory();
      openModal('modal-history');
    });

    // Burned card → open exercise modal
    $('#macro-burned').addEventListener('click', () => {
      openModal('modal-burn');
    });

    // Close modals
    $$('.btn-close-modal').forEach((btn) => {
      btn.addEventListener('click', () => {
        const overlay = btn.closest('.modal-overlay');
        closeModal(overlay.id);
      });
    });

    // Click overlay to close
    $$('.modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModal(overlay.id);
      });
    });

    // Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        $$('.modal-overlay.active').forEach((m) => closeModal(m.id));
      }
    });

    // Add food form
    $('#form-add-food').addEventListener('submit', handleAddFood);

    // Settings form
    $('#form-settings').addEventListener('submit', handleSaveSettings);

    // Clear data
    $('#btn-clear-data').addEventListener('click', handleClearData);

    // Exercise form
    $('#form-burn').addEventListener('submit', handleAddExercise);

    // Quick picks
    $$('.quick-pick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('#input-food-name').value = btn.dataset.name;
        $('#input-calories').value = btn.dataset.cal;
        $('#input-servings').value = '1';
        // Auto submit
        handleAddFood(new Event('submit'));
      });
    });

    // Delete food items (delegated)
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-delete-item');
      if (!btn) return;

      if (btn.classList.contains('btn-delete-exercise')) {
        const id = btn.dataset.id;
        removeExercise(currentDate, id);
        showToast('Exercise removed', 'info');
      } else {
        const id = btn.dataset.id;
        removeEntry(currentDate, id);
        showToast('Food item removed', 'info');
      }
      refreshAll();
    });
  }

  // ===== Handlers =====
  function handleAddFood(e) {
    e.preventDefault();

    const name = $('#input-food-name').value.trim();
    const calories = parseInt($('#input-calories').value);
    const servings = parseFloat($('#input-servings').value) || 1;
    const meal = $('#select-meal').value;

    if (!name || isNaN(calories) || calories < 0) {
      showToast('Please fill in all fields correctly', 'error');
      return;
    }

    addEntry(currentDate, { name, calories, servings, meal });
    showToast(`Added ${name} (${(calories * servings).toLocaleString()} kcal)`, 'success');

    // Reset form
    $('#input-food-name').value = '';
    $('#input-calories').value = '';
    $('#input-servings').value = '1';

    closeModal('modal-add');
    refreshAll();
  }

  function handleAddExercise(e) {
    e.preventDefault();

    const name = $('#input-exercise-name').value.trim();
    const calories = parseInt($('#input-burn-calories').value);

    if (!name || isNaN(calories) || calories < 0) {
      showToast('Please fill in all fields correctly', 'error');
      return;
    }

    addExercise(currentDate, { name, calories });
    showToast(`Logged ${name} (-${calories} kcal)`, 'success');

    $('#input-exercise-name').value = '';
    $('#input-burn-calories').value = '';

    closeModal('modal-burn');
    refreshAll();
  }

  function handleSaveSettings(e) {
    e.preventDefault();

    const goal = parseInt($('#input-goal').value);
    const name = $('#input-name').value.trim();

    if (isNaN(goal) || goal < 500 || goal > 10000) {
      showToast('Goal must be between 500 and 10,000 kcal', 'error');
      return;
    }

    saveSettings({ goal, name });
    applySettings();
    showToast('Settings saved!', 'success');
    closeModal('modal-settings');
    refreshAll();
  }

  function handleClearData() {
    if (!confirm('Are you sure you want to clear all data? This cannot be undone.')) return;

    localStorage.removeItem(STORAGE_KEYS.ENTRIES);
    localStorage.removeItem(STORAGE_KEYS.EXERCISES);
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);

    settings = { ...DEFAULT_SETTINGS };
    currentDate = getTodayStr();
    applySettings();
    refreshAll();
    showToast('All data cleared', 'info');
    closeModal('modal-settings');
  }

  function applySettings() {
    $('#goal-value').textContent = settings.goal.toLocaleString();
  }

  // ===== Modal Helpers =====
  function openModal(id) {
    const overlay = $(`#${id}`);
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';

    // Focus first input
    setTimeout(() => {
      const input = overlay.querySelector('input');
      if (input) input.focus();
    }, 300);
  }

  function closeModal(id) {
    const overlay = $(`#${id}`);
    overlay.classList.remove('active');

    // Restore scroll only if no other modals open
    if (!document.querySelector('.modal-overlay.active')) {
      document.body.style.overflow = '';
    }
  }

  // ===== History =====
  function renderHistory() {
    const chartContainer = $('#history-chart');
    const listContainer = $('#history-list');
    chartContainer.innerHTML = '';
    listContainer.innerHTML = '';

    const today = getTodayStr();
    const days = [];

    for (let i = 6; i >= 0; i--) {
      const dateStr = shiftDate(today, -i);
      days.push(dateStr);
    }

    const maxGoal = settings.goal;
    let maxCal = maxGoal;

    const dayData = days.map((d) => {
      const consumed = getConsumedForDate(d);
      const burned = getBurnedForDate(d);
      const net = consumed - burned;
      if (net > maxCal) maxCal = net;
      return { date: d, consumed, burned, net };
    });

    // Chart bars
    dayData.forEach((dd) => {
      const wrap = document.createElement('div');
      wrap.className = 'chart-bar-wrap' + (dd.date === today ? ' today' : '');

      const calLabel = document.createElement('span');
      calLabel.className = 'chart-bar-cal';
      calLabel.textContent = dd.net > 0 ? dd.net : '0';

      const track = document.createElement('div');
      track.className = 'chart-bar-track';

      const bar = document.createElement('div');
      bar.className = 'chart-bar' + (dd.net > maxGoal ? ' over-goal' : '');
      const heightPct = maxCal > 0 ? (Math.max(0, dd.net) / maxCal) * 100 : 0;
      bar.style.height = '0%';

      const dayLabel = document.createElement('span');
      dayLabel.className = 'chart-bar-day';
      const dayDate = new Date(dd.date + 'T12:00:00');
      dayLabel.textContent = dd.date === today ? 'Today' : dayDate.toLocaleDateString('en-US', { weekday: 'short' });

      track.appendChild(bar);
      wrap.appendChild(calLabel);
      wrap.appendChild(track);
      wrap.appendChild(dayLabel);
      chartContainer.appendChild(wrap);

      // Animate bar height
      requestAnimationFrame(() => {
        setTimeout(() => {
          bar.style.height = heightPct + '%';
        }, 100);
      });
    });

    // Goal line info
    const goalInfo = document.createElement('div');
    goalInfo.style.cssText = 'text-align:center;font-size:0.75rem;color:var(--text-muted);margin-bottom:var(--space-md);';
    goalInfo.innerHTML = `Goal: <strong style="color:var(--success)">${maxGoal.toLocaleString()} kcal</strong>`;
    listContainer.appendChild(goalInfo);

    // History list
    dayData.reverse().forEach((dd) => {
      const entries = getEntriesForDate(dd.date);
      const div = document.createElement('div');
      div.className = 'history-day';
      div.innerHTML = `
        <div class="history-day-info">
          <span class="history-day-date">${formatDateDisplay(dd.date)}</span>
          <span class="history-day-items">${entries.length} item${entries.length !== 1 ? 's' : ''}${dd.burned > 0 ? ' · ' + dd.burned + ' burned' : ''}</span>
        </div>
        <span class="history-day-cal ${dd.net > maxGoal ? 'over' : 'under'}">${dd.net.toLocaleString()} kcal</span>
      `;
      listContainer.appendChild(div);
    });
  }

  // ===== Toast =====
  function showToast(message, type = 'info') {
    const container = $('#toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
      success: '✓',
      error: '✕',
      info: 'ℹ',
    };

    toast.innerHTML = `<span>${icons[type] || 'ℹ'}</span> ${escapeHtml(message)}`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('leaving');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ===== Utility =====
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function refreshAll() {
    renderDate();
    renderStats();
    renderMeals();
  }
})();
