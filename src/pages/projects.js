// =============================================
// PAGE 6: LOYIHALAR BOSHQARUVI (Project Manager)
// =============================================

import { Store } from '../store.js';
import { showModal, closeModal, showToast, showConfirm } from '../components/modal.js';
import { formatDateUz } from '../utils.js';

const stages = [
  { id: 'started', label: 'Boshlandi', icon: '🚀', color: 'info' },
  { id: 'progress', label: 'Jarayonda', icon: '⚙️', color: 'warning' },
  { id: 'review', label: 'Tekshirilmoqda', icon: '🔍', color: 'accent' },
  { id: 'done', label: 'Tugadi', icon: '✅', color: 'success' },
];

export function renderProjects(container) {
  const projects = Store.getCollection(Store.KEYS.PROJECTS);

  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-area">
        <h1 class="page-title">🏗️ Loyihalar Boshqaruvi</h1>
        <p class="page-subtitle">Yirik loyihalaringizni bosqichma-bosqich boshqaring</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost" id="ai-project-btn">🤖 AI Tahlil</button>
        <button class="btn btn-primary" id="add-project-btn">
          <span>+</span> Yangi loyiha
        </button>
      </div>
    </div>

    <!-- Kanban Board -->
    <div class="kanban-board" id="kanban-board">
      ${stages.map(stage => {
        const stageProjects = projects.filter(p => p.stage === stage.id);
        return `
          <div class="kanban-column" data-stage="${stage.id}">
            <div class="kanban-column-header">
              <span class="kanban-column-title" style="color: var(--${stage.color === 'accent' ? 'accent' : stage.color});">
                ${stage.icon} ${stage.label}
              </span>
              <span class="kanban-column-count">${stageProjects.length}</span>
            </div>
            <div class="kanban-cards" data-stage="${stage.id}">
              ${stageProjects.map(project => {
                const progress = calculateProjectProgress(project.id);
                const parentGoal = project.goalId ? Store.getFromCollection(Store.KEYS.GOALS, project.goalId) : null;
                return `
                  <div class="kanban-card" data-id="${project.id}" draggable="true">
                    <div class="flex justify-between items-start mb-xs">
                      <div class="kanban-card-title">${project.title}</div>
                      ${parentGoal ? `<span class="badge badge-ghost" style="font-size: 9px; opacity: 0.7;">🎯 ${parentGoal.title.substring(0, 10)}...</span>` : ''}
                    </div>
                    ${project.description ? `<div class="kanban-card-desc">${project.description.substring(0, 80)}...</div>` : ''}
                    
                    <div class="progress-bar mb-sm mt-xs" style="height: 4px;">
                      <div class="progress-fill" style="width: ${progress}%"></div>
                    </div>

                    <div class="kanban-card-footer">
                      <span class="kanban-card-date">${project.deadline ? formatDateUz(project.deadline) : ''}</span>
                      <span class="badge badge-${stage.color}">${progress}%</span>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  // Bind events
  container.querySelector('#add-project-btn').addEventListener('click', () => showProjectModal());

  // Card click to edit
  container.querySelectorAll('.kanban-card').forEach(card => {
    card.addEventListener('click', () => {
      const project = Store.getFromCollection(Store.KEYS.PROJECTS, card.dataset.id);
      if (project) showProjectModal(project);
    });
  });

  // Drag and Drop
  setupDragAndDrop(container);

  // AI Analysis
  container.querySelector('#ai-project-btn').addEventListener('click', async () => {
    const projects = Store.getCollection(Store.KEYS.PROJECTS);
    if (projects.length === 0) {
      showToast({ type: 'warning', title: "Avval loyiha qo'shing" });
      return;
    }

    showToast({ type: 'info', title: '🤖 AI tahlil qilmoqda...' });
    try {
      const res = await fetch('/api/gemini/project-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: projects })
      });
      const data = await res.json();
      if (data.success) {
        showModal({
          title: '🤖 AI Loyiha Tahlili',
          body: `<div style="white-space: pre-wrap; font-size: var(--font-sm); line-height: 1.8; color: var(--text-secondary);">${data.analysis}</div>`,
          width: 650
        });
      }
    } catch (err) {
      showToast({ type: 'error', title: 'Server xatosi' });
    }
  });
}

function setupDragAndDrop(container) {
  const cards = container.querySelectorAll('.kanban-card');
  const columns = container.querySelectorAll('.kanban-cards');

  cards.forEach(card => {
    card.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', card.dataset.id);
      card.classList.add('dragging');
    });

    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
      columns.forEach(col => col.classList.remove('drag-over'));
    });
  });

  columns.forEach(column => {
    column.addEventListener('dragover', (e) => {
      e.preventDefault();
      column.classList.add('drag-over');
    });

    column.addEventListener('dragleave', () => {
      column.classList.remove('drag-over');
    });

    column.addEventListener('drop', (e) => {
      e.preventDefault();
      column.classList.remove('drag-over');
      const projectId = e.dataTransfer.getData('text/plain');
      const newStage = column.dataset.stage;
      
      Store.updateInCollection(Store.KEYS.PROJECTS, projectId, { stage: newStage });
      
      // If moved to done, offer to archive
      if (newStage === 'done') {
        showToast({ type: 'success', title: 'Loyiha tugallandi! 🎉' });
      }
      
      renderProjects(document.getElementById('main-content'));
    });
  });
}

export function showProjectModal(project = null) {
  const isEdit = !!project;
  const subtasks = project?.subtasks || [];

  const body = `
    <div class="form-group">
      <label class="form-label">Loyiha nomi</label>
      <input type="text" class="form-input" id="project-title" value="${project?.title || ''}" placeholder="Masalan: Maxsus loyiha..." />
    </div>
    <div class="grid-2">
      <div class="form-group">
        <label class="form-label">Bosqich</label>
        <select class="form-select" id="project-stage">
          ${stages.map(s => `<option value="${s.id}" ${project?.stage === s.id ? 'selected' : ''}>${s.icon} ${s.label}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Bog'langan Maqsad</label>
        <select class="form-select" id="project-goal">
          <option value="">-- Maqsadni tanlang --</option>
          ${Store.getCollection(Store.KEYS.GOALS).map(g => `<option value="${g.id}" ${project?.goalId === g.id ? 'selected' : ''}>${g.title}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="grid-2">
      <div class="form-group">
        <label class="form-label">Muddat</label>
        <input type="date" class="form-input" id="project-deadline" value="${project?.deadline || ''}" />
      </div>
       <div class="form-group">
        <label class="form-label">Havolalar (vergul bilan ajratib)</label>
        <input type="text" class="form-input" id="project-links" value="${project?.links || ''}" placeholder="https://..., https://..." />
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">Tavsif</label>
      <textarea class="form-textarea" id="project-desc" placeholder="Loyiha haqida...">${project?.description || ''}</textarea>
    </div>
    
    <!-- Subtasks -->
    <div class="form-group">
      <label class="form-label">Kichik vazifalar</label>
      <div id="subtasks-list" style="display: flex; flex-direction: column; gap: var(--space-xs); margin-bottom: var(--space-sm);">
        ${subtasks.map((st, i) => `
          <div class="flex items-center gap-sm" style="padding: 6px 0;">
            <input type="checkbox" class="checkbox-input subtask-check" data-index="${i}" ${st.done ? 'checked' : ''} />
            <input type="text" class="form-input subtask-text" data-index="${i}" value="${st.text}" style="flex: 1;" />
            <button class="btn-icon subtask-remove" data-index="${i}" title="O'chirish" style="color: var(--danger);">&times;</button>
          </div>
        `).join('')}
      </div>
      <button class="btn btn-ghost btn-sm" id="add-subtask">+ Kichik vazifa</button>
    </div>
  `;

  const footer = `
    ${isEdit ? '<button class="btn btn-ghost" style="color: var(--danger);" id="project-delete">🗑 O\'chirish</button>' : ''}
    ${isEdit && project.stage === 'done' ? '<button class="btn btn-success btn-sm" id="project-archive">🏆 Arxivlash</button>' : ''}
    <button class="btn btn-ghost" id="project-cancel">Bekor qilish</button>
    <button class="btn btn-primary" id="project-save">${isEdit ? 'Saqlash' : 'Qo\'shish'}</button>
  `;

  const overlay = showModal({
    title: isEdit ? '✏️ Loyihani tahrirlash' : '🏗️ Yangi loyiha',
    body,
    footer,
    width: 580
  });

  // Add subtask
  overlay.querySelector('#add-subtask').addEventListener('click', () => {
    const list = overlay.querySelector('#subtasks-list');
    const index = list.children.length;
    const div = document.createElement('div');
    div.className = 'flex items-center gap-sm';
    div.style.padding = '6px 0';
    div.innerHTML = `
      <input type="checkbox" class="checkbox-input subtask-check" data-index="${index}" />
      <input type="text" class="form-input subtask-text" data-index="${index}" value="" placeholder="Vazifa..." style="flex: 1;" />
      <button class="btn-icon subtask-remove" data-index="${index}" title="O'chirish" style="color: var(--danger);">&times;</button>
    `;
    list.appendChild(div);
    
    div.querySelector('.subtask-remove').addEventListener('click', () => div.remove());
  });

  // Remove subtask
  overlay.querySelectorAll('.subtask-remove').forEach(btn => {
    btn.addEventListener('click', () => btn.closest('.flex').remove());
  });

  overlay.querySelector('#project-cancel').addEventListener('click', closeModal);

  overlay.querySelector('#project-save').addEventListener('click', () => {
    const title = overlay.querySelector('#project-title').value.trim();
    if (!title) {
      showToast({ type: 'warning', title: 'Loyiha nomini kiriting' });
      return;
    }

    // Collect subtasks
    const subtasksList = [];
    overlay.querySelectorAll('#subtasks-list > div').forEach(row => {
      const text = row.querySelector('.subtask-text')?.value.trim();
      const done = row.querySelector('.subtask-check')?.checked || false;
      if (text) subtasksList.push({ text, done });
    });

    const data = {
      title,
      stage: overlay.querySelector('#project-stage').value,
      goalId: overlay.querySelector('#project-goal').value || null,
      deadline: overlay.querySelector('#project-deadline').value,
      description: overlay.querySelector('#project-desc').value,
      links: overlay.querySelector('#project-links').value,
      subtasks: subtasksList,
    };

    if (isEdit) {
      Store.updateInCollection(Store.KEYS.PROJECTS, project.id, data);
      showToast({ type: 'success', title: 'Loyiha yangilandi!' });
    } else {
      Store.addToCollection(Store.KEYS.PROJECTS, data);
      showToast({ type: 'success', title: 'Yangi loyiha qo\'shildi!' });
    }

    closeModal();
    renderProjects(document.getElementById('main-content'));
  });

  // Delete
  if (isEdit) {
    const delBtn = overlay.querySelector('#project-delete');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        const yes = await showConfirm({
          title: "O'chirish",
          message: `"${project.title}" loyihasini o'chirmoqchimisiz?`
        });
        if (yes) {
          Store.removeFromCollection(Store.KEYS.PROJECTS, project.id);
          showToast({ type: 'info', title: "Loyiha o'chirildi" });
          renderProjects(document.getElementById('main-content'));
        }
      });
    }

    // Archive
    const archBtn = overlay.querySelector('#project-archive');
    if (archBtn) {
      archBtn.addEventListener('click', () => {
        Store.addToCollection(Store.KEYS.ARCHIVE, {
          title: project.title,
          problem: project.description || '',
          solution: `Loyiha muvaffaqiyatli yakunlandi`,
          benefit: '',
          projectId: project.id,
          completedAt: new Date().toISOString(),
        });
        Store.removeFromCollection(Store.KEYS.PROJECTS, project.id);
        showToast({ type: 'success', title: '🏆 Loyiha arxivlandi!' });
        closeModal();
        renderProjects(document.getElementById('main-content'));
      });
    }
  }
}

export function calculateProjectProgress(projectId) {
  const tasks = Store.getCollection(Store.KEYS.TASKS);
  const projectTasks = tasks.filter(t => t.projectId === projectId);
  
  // Also consider internal subtasks for now if project exists
  const projects = Store.getCollection(Store.KEYS.PROJECTS);
  const project = projects.find(p => p.id === projectId);
  const internalSubtasks = project?.subtasks || [];

  const totalPoints = projectTasks.length + internalSubtasks.length;
  if (totalPoints === 0) return 0;

  const completedPoints = projectTasks.filter(t => t.completed).length + internalSubtasks.filter(s => s.done).length;
  return Math.round((completedPoints / totalPoints) * 100);
}

