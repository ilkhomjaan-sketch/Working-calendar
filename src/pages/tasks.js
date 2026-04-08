// =============================================
// PAGE 2: VAZIFALAR RO'YXATI (Task Manager)
// =============================================

import { Store } from '../store.js';
import { showModal, closeModal, showToast, showConfirm } from '../components/modal.js';
import { updateSidebarBadges } from '../components/sidebar.js';
import { formatDateUz, isOverdue } from '../utils.js';

let filterMode = 'all'; // all, active, completed

export function renderTasks(container) {
  const tasks = Store.getCollection(Store.KEYS.TASKS);
  
  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-area">
        <h1 class="page-title">✅ Vazifalar Ro'yxati</h1>
        <p class="page-subtitle">Ishlaringizni ustuvorligiga qarab boshqaring</p>
      </div>
      <div class="page-actions">
        <div class="tabs" id="task-filter">
          <button class="tab ${filterMode === 'all' ? 'active' : ''}" data-filter="all">Barchasi</button>
          <button class="tab ${filterMode === 'active' ? 'active' : ''}" data-filter="active">Faol</button>
          <button class="tab ${filterMode === 'completed' ? 'active' : ''}" data-filter="completed">Bajarilgan</button>
        </div>
        <button class="btn btn-primary" id="add-task-btn">
          <span>+</span> Yangi vazifa
        </button>
      </div>
    </div>

    <!-- Stats -->
    <div class="grid-4" style="margin-bottom: var(--space-2xl);">
      <div class="stat-card primary">
        <div class="stat-card-icon primary">📋</div>
        <div class="stat-card-value">${tasks.length}</div>
        <div class="stat-card-label">Jami vazifalar</div>
      </div>
      <div class="stat-card success">
        <div class="stat-card-icon success">✅</div>
        <div class="stat-card-value">${tasks.filter(t => t.completed).length}</div>
        <div class="stat-card-label">Bajarilgan</div>
      </div>
      <div class="stat-card warning">
        <div class="stat-card-icon warning">⏳</div>
        <div class="stat-card-value">${tasks.filter(t => !t.completed).length}</div>
        <div class="stat-card-label">Kutilmoqda</div>
      </div>
      <div class="stat-card accent">
        <div class="stat-card-icon accent">🔥</div>
        <div class="stat-card-value">${tasks.filter(t => t.priority === 'urgent' && !t.completed).length}</div>
        <div class="stat-card-label">Shoshilinch</div>
      </div>
    </div>

    <!-- Task Columns -->
    <div style="overflow-x: auto; padding-bottom: var(--space-md); -webkit-overflow-scrolling: touch;">
      <div class="grid-3" id="task-columns" style="min-width: 1000px; display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-lg);">
        ${renderTaskColumn('urgent', '🔴 Zudlik bilan muhim', tasks)}
        ${renderTaskColumn('important', '🟡 Muhim, shoshilinch emas', tasks)}
        ${renderTaskColumn('later', '🟢 Keyinroq qilsa bo\'ladigan', tasks)}
      </div>
    </div>
  `;

  // Bind events
  container.querySelectorAll('#task-filter .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      filterMode = tab.dataset.filter;
      renderTasks(container);
    });
  });

  container.querySelector('#add-task-btn').addEventListener('click', () => showTaskModal());

  // Button toggles
  container.querySelectorAll('.task-toggle-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation(); // Don't open detail modal
      const task = Store.getFromCollection(Store.KEYS.TASKS, btn.dataset.id);
      if (task) {
        Store.updateInCollection(Store.KEYS.TASKS, btn.dataset.id, { completed: !task.completed });
        updateSidebarBadges();
        renderTasks(container);
      }
    });
  });

  // Task click
  container.querySelectorAll('.task-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.classList.contains('task-checkbox') || e.target.tagName === 'INPUT') return;
      const task = Store.getFromCollection(Store.KEYS.TASKS, card.dataset.id);
      if (task) showTaskModal(task);
    });
  });
}

function renderTaskColumn(priority, title, allTasks) {
  let tasks = allTasks.filter(t => t.priority === priority);
  
  if (filterMode === 'active') tasks = tasks.filter(t => !t.completed);
  if (filterMode === 'completed') tasks = tasks.filter(t => t.completed);

  const colors = { urgent: 'danger', important: 'warning', later: 'success' };

  return `
    <div class="glass-card" style="padding: var(--space-md);">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-lg);">
        <h3 style="font-size: var(--font-sm); font-weight: 700;">${title}</h3>
        <span class="badge badge-${colors[priority]}">${tasks.length}</span>
      </div>
      <div style="display: flex; flex-direction: column; gap: var(--space-sm);">
        ${tasks.length > 0 ? tasks.map(task => `
          <div class="task-card" data-id="${task.id}" style="background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius-md); padding: var(--space-md); cursor: pointer; transition: all var(--transition-fast);">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: var(--space-md);">
              <div style="flex: 1; min-width: 0;">
                <div style="font-size: var(--font-sm); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; ${task.completed ? 'text-decoration: line-through; color: var(--text-tertiary);' : ''}">${task.title}</div>
                ${task.description ? `<div class="text-xs text-secondary" style="margin-top: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${task.description}</div>` : ''}
                ${task.dueDate ? `<div class="text-xs" style="margin-top: 6px; color: ${isOverdue(task.dueDate) && !task.completed ? 'var(--danger)' : 'var(--text-tertiary)'};">📅 ${formatDateUz(task.dueDate)}</div>` : ''}
              </div>
              <button class="btn ${task.completed ? 'btn-success' : 'btn-ghost'} btn-sm task-toggle-btn" data-id="${task.id}" style="flex-shrink: 0; min-width: 100px;">
                ${task.completed ? '✅ Bajarildi' : '⏳ Bajarish'}
              </button>
            </div>
          </div>
        `).join('') : `
          <div class="empty-state" style="padding: var(--space-xl);">
            <div style="font-size: 2rem; margin-bottom: var(--space-sm);">🎉</div>
            <div class="text-xs text-secondary">Vazifa yo'q</div>
          </div>
        `}
      </div>
    </div>
  `;
}

export function showTaskModal(task = null) {
  const isEdit = !!task;
  
  const body = `
    <div class="form-group">
      <label class="form-label">Vazifa nomi</label>
      <input type="text" class="form-input" id="task-title" value="${task?.title || ''}" placeholder="Masalan: Taqdimot tayyorlash" />
    </div>
    <div class="grid-2">
      <div class="form-group">
        <label class="form-label">Ustuvorlik</label>
        <select class="form-select" id="task-priority">
          <option value="urgent" ${task?.priority === 'urgent' ? 'selected' : ''}>🔴 Zudlik bilan muhim</option>
          <option value="important" ${task?.priority === 'important' ? 'selected' : ''}>🟡 Muhim, shoshilinch emas</option>
          <option value="later" ${task?.priority === 'later' ? 'selected' : ''}>🟢 Keyinroq</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Tugash muddati</label>
        <input type="date" class="form-input" id="task-due" value="${task?.dueDate || ''}" />
      </div>
    </div>
    <div class="grid-2">
      <div class="form-group">
        <label class="form-label">Maqsadga bog'lash</label>
        <select class="form-select" id="task-goal">
          <option value="">-- Maqsadni tanlang --</option>
          ${Store.getCollection(Store.KEYS.GOALS).map(g => `<option value="${g.id}" ${task?.goalId === g.id ? 'selected' : ''}>${g.title}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Loyihaga bog'lash</label>
        <select class="form-select" id="task-project">
          <option value="">-- Loyihani tanlang --</option>
          ${Store.getCollection(Store.KEYS.PROJECTS).map(p => `<option value="${p.id}" ${task?.projectId === p.id ? 'selected' : ''}>${p.title}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">Tavsif</label>
      <textarea class="form-textarea" id="task-desc" placeholder="Vazifa haqida batafsil...">${task?.description || ''}</textarea>
    </div>
  `;

  const footer = `
    ${isEdit ? '<button class="btn btn-ghost" style="color: var(--danger);" id="task-delete">🗑 O\'chirish</button>' : ''}
    <button class="btn btn-ghost" id="task-cancel">Bekor qilish</button>
    <button class="btn btn-primary" id="task-save">${isEdit ? 'Saqlash' : 'Qo\'shish'}</button>
  `;

  const overlay = showModal({
    title: isEdit ? '✏️ Vazifani tahrirlash' : '✅ Yangi vazifa',
    body,
    footer,
    width: 520
  });

  overlay.querySelector('#task-cancel').addEventListener('click', closeModal);

  overlay.querySelector('#task-save').addEventListener('click', () => {
    const title = overlay.querySelector('#task-title').value.trim();
    if (!title) {
      showToast({ type: 'warning', title: 'Vazifa nomini kiriting' });
      return;
    }

    const data = {
      title,
      priority: overlay.querySelector('#task-priority').value,
      dueDate: overlay.querySelector('#task-due').value,
      goalId: overlay.querySelector('#task-goal').value || null,
      projectId: overlay.querySelector('#task-project').value || null,
      description: overlay.querySelector('#task-desc').value,
      completed: task?.completed || false,
    };

    if (isEdit) {
      Store.updateInCollection(Store.KEYS.TASKS, task.id, data);
      showToast({ type: 'success', title: 'Vazifa yangilandi!' });
    } else {
      Store.addToCollection(Store.KEYS.TASKS, data);
      showToast({ type: 'success', title: 'Yangi vazifa qo\'shildi!' });
    }

    closeModal();
    updateSidebarBadges();
    renderTasks(document.getElementById('main-content'));
  });

  if (isEdit) {
    overlay.querySelector('#task-delete').addEventListener('click', async () => {
      const yes = await showConfirm({ 
        title: "O'chirish", 
        message: `"${task.title}" vazifasini o'chirmoqchimisiz?` 
      });
      if (yes) {
        Store.removeFromCollection(Store.KEYS.TASKS, task.id);
        showToast({ type: 'info', title: "Vazifa o'chirildi" });
        updateSidebarBadges();
        renderTasks(document.getElementById('main-content'));
      }
    });
  }
}

