// =============================================
// PAGE 3: MAQSADLAR (Goals Tracker)
// =============================================

import { Store } from '../store.js';
import { showModal, closeModal, showToast, showConfirm } from '../components/modal.js';
import { calculateProjectProgress } from './projects.js';
import { formatDateUz } from '../utils.js';

let goalTab = 'all'; // all, daily, monthly, yearly

export function renderGoals(container) {
  const goals = Store.getCollection(Store.KEYS.GOALS);
  const goalsWithProgress = goals.map(g => ({ ...g, progress: calculateGoalProgress(g.id) }));
  const filteredGoals = goalTab === 'all' ? goalsWithProgress : goalsWithProgress.filter(g => g.type === goalTab);

  const avgProgress = goalsWithProgress.length > 0 
    ? Math.round(goalsWithProgress.reduce((sum, g) => sum + (g.progress || 0), 0) / goalsWithProgress.length) 
    : 0;

  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-area">
        <h1 class="page-title">🎯 Maqsadlar</h1>
        <p class="page-subtitle">Maqsadlaringizni belgilang va ularga erishish jarayonini kuzating</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost" id="ai-goals-btn">🤖 AI Maslahat</button>
        <button class="btn btn-primary" id="add-goal-btn">
          <span>+</span> Yangi maqsad
        </button>
      </div>
    </div>

    <!-- Overview Stats -->
    <div class="grid-4" style="margin-bottom: var(--space-2xl);">
      <div class="stat-card primary">
        <div class="stat-card-icon primary">🎯</div>
        <div class="stat-card-value">${goals.length}</div>
        <div class="stat-card-label">Jami maqsadlar</div>
      </div>
      <div class="stat-card success">
        <div class="stat-card-icon success">✅</div>
        <div class="stat-card-value">${goals.filter(g => g.progress >= 100).length}</div>
        <div class="stat-card-label">Erishilgan</div>
      </div>
      <div class="stat-card warning">
        <div class="stat-card-icon warning">📊</div>
        <div class="stat-card-value">${avgProgress}%</div>
        <div class="stat-card-label">O'rtacha progress</div>
      </div>
      <div class="stat-card accent">
        <div class="stat-card-icon accent">⚡</div>
        <div class="stat-card-value">${goals.filter(g => g.progress > 0 && g.progress < 100).length}</div>
        <div class="stat-card-label">Jarayonda</div>
      </div>
    </div>

    <!-- Tabs -->
    <div class="tabs" id="goal-tabs" style="margin-bottom: var(--space-xl);">
      <button class="tab ${goalTab === 'all' ? 'active' : ''}" data-type="all">Barchasi</button>
      <button class="tab ${goalTab === 'daily' ? 'active' : ''}" data-type="daily">📅 Kunlik</button>
      <button class="tab ${goalTab === 'monthly' ? 'active' : ''}" data-type="monthly">📆 Oylik</button>
      <button class="tab ${goalTab === 'yearly' ? 'active' : ''}" data-type="yearly">🗓️ Yillik</button>
    </div>

    <!-- Goals Grid -->
    <div class="grid-2" id="goals-grid">
      ${filteredGoals.length > 0 ? filteredGoals.map(goal => renderGoalCard(goal)).join('') : `
        <div class="empty-state" style="grid-column: span 2;">
          <div class="empty-state-icon">🎯</div>
          <div class="empty-state-title">Maqsad yo'q</div>
          <div class="empty-state-text">Yangi maqsad qo'shib, o'zingizning rivojlanishingizni kuzating!</div>
          <button class="btn btn-primary" id="empty-add-goal">+ Yangi maqsad</button>
        </div>
      `}
    </div>
  `;

  // Bind events
  container.querySelectorAll('#goal-tabs .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      goalTab = tab.dataset.type;
      renderGoals(container);
    });
  });

  container.querySelector('#add-goal-btn').addEventListener('click', () => showGoalModal());
  
  const emptyBtn = container.querySelector('#empty-add-goal');
  if (emptyBtn) emptyBtn.addEventListener('click', () => showGoalModal());

  // Goal card clicks
  container.querySelectorAll('.goal-card').forEach(card => {
    card.addEventListener('click', () => {
      const goal = Store.getFromCollection(Store.KEYS.GOALS, card.dataset.id);
      if (goal) showGoalModal(goal);
    });
  });

  // Progress sliders are now read-only or removed if auto
  container.querySelectorAll('.goal-progress-slider').forEach(slider => {
    slider.addEventListener('input', (e) => {
      e.stopPropagation();
      // Manual override if needed, but we prefer auto
      const id = slider.dataset.id;
      const value = parseInt(e.target.value);
      Store.updateInCollection(Store.KEYS.GOALS, id, { manualProgress: value });
      renderGoals(container);
    });
  });

  // AI advice
  container.querySelector('#ai-goals-btn').addEventListener('click', async () => {
    const goals = Store.getCollection(Store.KEYS.GOALS);
    if (goals.length === 0) {
      showToast({ type: 'warning', title: "Avval maqsad qo'shing" });
      return;
    }
    
    try {
      showToast({ type: 'info', title: '🤖 AI tahlil qilmoqda...' });
      const res = await fetch('/api/gemini/goal-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goals })
      });
      const data = await res.json();
      
      if (data.success) {
        showModal({
          title: '🤖 AI Maqsadlar bo\'yicha maslahat',
          body: `<div style="white-space: pre-wrap; font-size: var(--font-sm); line-height: 1.8; color: var(--text-secondary);">${data.advice}</div>`,
          width: 650
        });
      } else {
        showToast({ type: 'error', title: 'AI xatosi', text: data.error });
      }
    } catch (err) {
      showToast({ type: 'error', title: 'Server bilan bog\'lanishda xatolik' });
    }
  });
}

function renderGoalCard(goal) {
  const typeLabels = { daily: '📅 Kunlik', monthly: '📆 Oylik', yearly: '🗓️ Yillik' };
  const progress = goal.progress || 0;
  const colorClass = getProgressColor(progress);
  
  const goals = Store.getCollection(Store.KEYS.GOALS);
  const tasks = Store.getCollection(Store.KEYS.TASKS);
  
  // Calculate Level (Katta, O'rta, Kichik)
  let levelLabel = 'Katta Maqsad';
  let levelClass = 'primary';
  if (goal.parentId) {
    const parent = goals.find(g => g.id === goal.parentId);
    if (parent && parent.parentId) {
      levelLabel = 'Kichik Maqsad';
      levelClass = 'accent';
    } else {
      levelLabel = 'O\'rta Maqsad';
      levelClass = 'info';
    }
  }

  const subGoalsCount = goals.filter(g => g.parentId === goal.id).length;
  const tasksCount = tasks.filter(t => t.goalId === goal.id).length;
  const projects = Store.getCollection(Store.KEYS.PROJECTS);
  const projectsCount = projects.filter(p => p.goalId === goal.id).length;

  return `
    <div class="glass-card goal-card" data-id="${goal.id}" style="cursor: pointer; position: relative; overflow: hidden; border-left: 4px solid var(--${levelClass});">
      ${progress >= 100 ? '<div style="position: absolute; top: 12px; right: 12px; font-size: 1.5rem;">🏆</div>' : ''}
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-md);">
        <div class="flex gap-xs flex-wrap">
          <span class="badge badge-ghost">${getCategoryIcon(goal.category)} ${goal.category?.toUpperCase() || ''}</span>
          <span class="badge badge-${levelClass}">${levelLabel}</span>
          <span class="badge badge-ghost">${typeLabels[goal.type] || goal.type}</span>
          ${goal.deadline ? `<span class="badge badge-ghost">📅 ${formatDateUz(goal.deadline)}</span>` : ''}
        </div>
      </div>
      <h3 style="font-size: var(--font-lg); font-weight: 700; margin-bottom: var(--space-xs);">${goal.title}</h3>
      ${goal.description ? `<p class="text-sm text-secondary" style="margin-bottom: var(--space-md); opacity: 0.8;">${goal.description}</p>` : ''}
      
      <div class="flex gap-md mb-md">
         ${subGoalsCount > 0 ? `<span class="text-xs text-secondary">🎯 ${subGoalsCount} sub-maqsad</span>` : ''}
         ${tasksCount > 0 ? `<span class="text-xs text-secondary">✅ ${tasksCount} vazifa</span>` : ''}
         ${projectsCount > 0 ? `<span class="text-xs text-secondary">🏗️ ${projectsCount} loyiha</span>` : ''}
      </div>

      <div style="display: flex; align-items: center; gap: var(--space-md); margin-bottom: var(--space-sm);">
        <div class="progress-bar" style="flex: 1;">
          <div class="progress-bar-fill ${colorClass}" style="width: ${progress}%;"></div>
        </div>
        <span class="goal-progress-label" style="font-size: var(--font-lg); font-weight: 800; min-width: 48px; text-align: right; color: var(--${colorClass === 'green' ? 'success' : colorClass === 'yellow' ? 'warning' : 'danger'}); flex-shrink: 0;">${progress}%</span>
      </div>
      
      <input type="range" class="goal-progress-slider" data-id="${goal.id}" min="0" max="100" value="${progress}" 
        style="width: 100%; accent-color: var(--primary); cursor: pointer; ${subGoalsCount > 0 || tasksCount > 0 || projectsCount > 0 ? 'opacity: 0.3; pointer-events: none;' : ''}" 
        onclick="event.stopPropagation();" />
      <div class="text-xs text-tertiary mt-xs">${subGoalsCount > 0 || tasksCount > 0 || projectsCount > 0 ? '✨ Avtomatik hisoblanmoqda' : '☝️ Qo\'lda o\'zgartirish mumkin'}</div>
    </div>
  `;
}

function getProgressColor(progress) {
  if (progress >= 71) return 'green';
  if (progress >= 31) return 'yellow';
  return 'red';
}

export function showGoalModal(goal = null) {
  const isEdit = !!goal;

  const body = `
    <div class="form-group">
      <label class="form-label">Maqsad nomi</label>
      <input type="text" class="form-input" id="goal-title" value="${goal?.title || ''}" placeholder="Masalan: Savdo hajmini 2x oshirish" />
    </div>
    <div class="form-group">
      <label class="form-label">Maqsad turi (Darajasi)</label>
      <div class="tabs" id="goal-level-selector" style="width: 100%;">
        <button class="tab ${!goal?.parentId ? 'active' : ''}" data-level="large" style="flex: 1;">Katta</button>
        <button class="tab ${goal?.parentId && !Store.getCollection(Store.KEYS.GOALS).find(x => x.id === goal.parentId)?.parentId ? 'active' : ''}" data-level="medium" style="flex: 1;">O'rta</button>
        <button class="tab ${goal?.parentId && Store.getCollection(Store.KEYS.GOALS).find(x => x.id === goal.parentId)?.parentId ? 'active' : ''}" data-level="small" style="flex: 1;">Kichik</button>
      </div>
    </div>

    <div class="form-group" id="parent-goal-group" style="${!goal?.parentId && !isEdit ? 'display: none;' : ''}">
      <label class="form-label" id="parent-label">Yuqori maqsad (Bog'langan)</label>
      <select class="form-select" id="goal-parent">
        <option value="">-- Tanlang --</option>
        ${Store.getCollection(Store.KEYS.GOALS)
          .filter(g => g.id !== goal?.id)
          .map(g => `<option value="${g.id}" ${goal?.parentId === g.id ? 'selected' : ''} data-level="${!g.parentId ? 'large' : 'medium'}">${g.title}</option>`).join('')}
      </select>
    </div>
    <div class="grid-2">
      <div class="form-group">
        <label class="form-label">Muddat</label>
        <input type="date" class="form-input" id="goal-deadline" value="${goal?.deadline || ''}" />
      </div>
      <div class="form-group">
        <label class="form-label">Turi</label>
        <select class="form-select" id="goal-type">
          <option value="daily" ${goal?.type === 'daily' ? 'selected' : ''}>📅 Kunlik</option>
          <option value="monthly" ${goal?.type === 'monthly' ? 'selected' : ''}>📆 Oylik</option>
          <option value="yearly" ${goal?.type === 'yearly' ? 'selected' : ''}>🗓️ Yillik</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Kategoriya (Soha)</label>
        <select class="form-select" id="goal-category">
          <option value="business" ${goal?.category === 'business' ? 'selected' : ''}>💼 Biznes / Ish</option>
          <option value="personal" ${goal?.category === 'personal' ? 'selected' : ''}>🎯 Shaxsiy o'sish</option>
          <option value="finance" ${goal?.category === 'finance' ? 'selected' : ''}>💰 Moliya</option>
          <option value="health" ${goal?.category === 'health' ? 'selected' : ''}>🏃 Salomatlik / Sport</option>
          <option value="family" ${goal?.category === 'family' ? 'selected' : ''}>🏠 Oilaviy / Uy</option>
        </select>
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">Qo'lda bajarilish (${goal?.manualProgress || goal?.progress || 0}%)</label>
      <input type="range" class="form-input" id="goal-progress" min="0" max="100" value="${goal?.manualProgress || goal?.progress || 0}" 
        style="accent-color: var(--primary);" oninput="this.previousElementSibling.textContent = 'Qo\'lda bajarilish (' + this.value + '%)'"/>
    </div>
    <div class="form-group">
      <label class="form-label">Tavsif</label>
      <textarea class="form-textarea" id="goal-desc" placeholder="Maqsad haqida batafsil...">${goal?.description || ''}</textarea>
    </div>
  `;

  const footer = `
    ${isEdit ? '<button class="btn btn-ghost" style="color: var(--danger);" id="goal-delete">🗑 O\'chirish</button>' : ''}
    <button class="btn btn-ghost" id="goal-cancel">Bekor qilish</button>
    <button class="btn btn-primary" id="goal-save">${isEdit ? 'Saqlash' : 'Qo\'shish'}</button>
  `;

  const overlay = showModal({
    title: isEdit ? '✏️ Maqsadni tahrirlash' : '🎯 Yangi maqsad',
    body,
    footer,
    width: 520
  });

  const levelSelector = overlay.querySelector('#goal-level-selector');
  const parentGroup = overlay.querySelector('#parent-goal-group');
  const parentSelect = overlay.querySelector('#goal-parent');
  const parentLabel = overlay.querySelector('#parent-label');

  const updateParentFilter = (level) => {
    const options = parentSelect.querySelectorAll('option');
    let hasVisible = false;

    if (level === 'large') {
      parentGroup.style.display = 'none';
      parentSelect.value = '';
    } else {
      parentGroup.style.display = 'block';
      parentLabel.textContent = level === 'medium' ? 'Yuqori maqsad (Katta maqsadni tanlang)' : 'Yuqori maqsad (O\'rta maqsadni tanlang)';
      
      const targetParentLevel = level === 'medium' ? 'large' : 'medium';
      
      options.forEach(opt => {
        if (!opt.dataset.level && opt.value !== '') { // fallback
          opt.style.display = 'none';
        } else if (opt.dataset.level === targetParentLevel || opt.value === '') {
          opt.style.display = 'block';
          if (opt.value !== '') hasVisible = true;
        } else {
          opt.style.display = 'none';
        }
      });
      
      if (!hasVisible && !isEdit) {
        parentSelect.innerHTML = '<option value="">-- Muvofiq yuqori maqsad topilmadi --</option>';
      }
    }
  };

  levelSelector.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
      levelSelector.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      updateParentFilter(btn.dataset.level);
    });
  });

  // Initial filter
  const initialLevel = levelSelector.querySelector('.active')?.dataset.level || 'large';
  updateParentFilter(initialLevel);

  overlay.querySelector('#goal-cancel').addEventListener('click', closeModal);

  overlay.querySelector('#goal-save').addEventListener('click', () => {
    const title = overlay.querySelector('#goal-title').value.trim();
    if (!title) {
      showToast({ type: 'warning', title: 'Maqsad nomini kiriting' });
      return;
    }

    const data = {
      title,
      parentId: overlay.querySelector('#goal-parent').value || null,
      type: overlay.querySelector('#goal-type').value,
      deadline: overlay.querySelector('#goal-deadline').value || null,
      manualProgress: parseInt(overlay.querySelector('#goal-progress').value),
      category: overlay.querySelector('#goal-category').value,
      description: overlay.querySelector('#goal-desc').value,
    };

    if (isEdit) {
      Store.updateInCollection(Store.KEYS.GOALS, goal.id, data);
      showToast({ type: 'success', title: 'Maqsad yangilandi!' });
    } else {
      Store.addToCollection(Store.KEYS.GOALS, data);
      showToast({ type: 'success', title: 'Yangi maqsad qo\'shildi!' });
    }

    closeModal();
    renderGoals(document.getElementById('main-content'));
  });

  if (isEdit) {
    overlay.querySelector('#goal-delete').addEventListener('click', async () => {
      const yes = await showConfirm({
        title: "O'chirish",
        message: `"${goal.title}" maqsadini o'chirmoqchimisiz?`
      });
      if (yes) {
        Store.removeFromCollection(Store.KEYS.GOALS, goal.id);
        showToast({ type: 'info', title: "Maqsad o'chirildi" });
        renderGoals(document.getElementById('main-content'));
      }
    });
  }
}
export function calculateGoalProgress(goalId) {
  const goals = Store.getCollection(Store.KEYS.GOALS);
  const tasks = Store.getCollection(Store.KEYS.TASKS);
  const goal = goals.find(g => g.id === goalId);
  if (!goal) return 0;

  const subGoals = goals.filter(g => g.parentId === goalId);
  const linkedTasks = tasks.filter(t => t.goalId === goalId);
  const projects = Store.getCollection(Store.KEYS.PROJECTS);
  const linkedProjects = projects.filter(p => p.goalId === goalId);

  // If no children, no tasks, and no projects
  if (subGoals.length === 0 && linkedTasks.length === 0 && linkedProjects.length === 0) {
    const goal = Store.getFromCollection(Store.KEYS.GOALS, goalId);
    return goal?.manualProgress || 0;
  }

  // Calculate Sub-goals progress
  let subGoalsProgress = 0;
  if (subGoals.length > 0) {
    const total = subGoals.reduce((sum, sg) => sum + calculateGoalProgress(sg.id), 0);
    subGoalsProgress = total / subGoals.length;
  }

  // Calculate Tasks progress
  let tasksProgress = 0;
  if (linkedTasks.length > 0) {
    const completed = linkedTasks.filter(t => t.completed).length;
    tasksProgress = (completed / linkedTasks.length) * 100;
  }

  // Calculate Projects progress
  let projectsProgress = 0;
  if (linkedProjects.length > 0) {
    const total = linkedProjects.reduce((sum, lp) => sum + calculateProjectProgress(lp.id), 0);
    projectsProgress = total / linkedProjects.length;
  }

  const items = [];
  if (subGoals.length > 0) items.push(subGoalsProgress);
  if (linkedTasks.length > 0) items.push(tasksProgress);
  if (linkedProjects.length > 0) items.push(projectsProgress);

  if (items.length === 0) return goal.manualProgress || 0;
  return Math.round(items.reduce((s, i) => s + i, 0) / items.length);
}

function getCategoryIcon(cat) {
  const icons = {
    business: '💼',
    personal: '🎯',
    finance: '💰',
    health: '🏃',
    family: '🏠'
  };
  return icons[cat] || '🎯';
}
