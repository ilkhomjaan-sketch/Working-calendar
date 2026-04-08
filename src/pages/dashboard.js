// =============================================
// PAGE 0: ASOSIY DASHBOARD
// =============================================

import { Store } from '../store.js';
import { Router } from '../router.js';
import { formatDateUz } from '../utils.js';
import { showEventModal, getEventStatusColor } from './calendar.js';
import { showTaskModal } from './tasks.js';
import { showGoalModal, calculateGoalProgress } from './goals.js';
import { showProjectModal } from './projects.js';
import { showContentModal } from './content.js';
import { showResourceModal } from './resources.js';
import { showSocialEditModal } from './social.js';

export function renderDashboard(container) {
  const tasks = Store.getCollection(Store.KEYS.TASKS);
  const events = Store.getCollection(Store.KEYS.EVENTS);
  const goals = Store.getCollection(Store.KEYS.GOALS);
  const projects = Store.getCollection(Store.KEYS.PROJECTS);
  const content = Store.getCollection(Store.KEYS.CONTENT);
  const social = Store.getCollection(Store.KEYS.SOCIAL);
  const archive = Store.getCollection(Store.KEYS.ARCHIVE);
  const resources = Store.getCollection(Store.KEYS.RESOURCES);

  const todayStr = new Date().toISOString().split('T')[0];
  const todayTasks = tasks.filter(t => t.dueDate === todayStr);
  const todayEvents = events.filter(e => e.date === todayStr);

  const activeProjects = projects.filter(p => p.stage !== 'done');
  const topGoals = goals.map(g => ({ ...g, progress: calculateGoalProgress(g.id) }))
                        .sort((a, b) => (b.progress || 0) - (a.progress || 0)).slice(0, 2);

  // BUGUNGI ISHLARNI RENDER QILISH FUNKSIYASI
  function getTodayItemsHTML() {
    const allToday = [
      ...todayEvents.map(e => ({ ...e, type: 'event' })),
      ...todayTasks.map(t => ({ ...t, type: 'task' }))
    ].sort((a, b) => (a.time || '23:59').localeCompare(b.time || '23:59'));

    if (allToday.length === 0) return '<p class="text-xs text-tertiary">Bugun uchun ishlar yo\'q.</p>';

    return allToday.map(item => {
      const statusColor = item.type === 'event' ? getEventStatusColor(item) : (item.completed ? 'success' : 'warning');
      return `
        <div class="flex justify-between items-center text-xs p-sm glass-card today-item ${item.type}" 
             data-id="${item.id}" data-type="${item.type}" 
             style="margin-bottom: 2px; cursor: pointer; ${item.completed ? 'opacity: 0.6;' : ''}">
          <div class="flex items-center gap-sm">
            ${item.type === 'task' ? `<div class="task-checkbox ${item.completed ? 'checked' : ''}" data-id="${item.id}"></div>` : '🕒'}
            <span style="${item.completed ? 'text-decoration: line-through;' : ''}">${item.title}</span>
          </div>
          <span class="badge badge-${statusColor}">${item.time || (item.completed ? 'Bajarildi' : 'Kutilmoqda')}</span>
        </div>
      `;
    }).join('');
  }

  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-area">
        <h1 class="page-title">Asosiy Dashboard</h1>
        <p class="page-subtitle">Xush kelibsiz, Abdusattor! Barcha bo'limlar bo'yicha qisqacha ma'lumot.</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" id="go-to-calendar">📅 To'liq reja</button>
      </div>
    </div>

    <!-- Bugungi kun va AI -->
    <div class="grid-2 mb-xl">
      <div class="glass-card" style="border-left: 4px solid var(--primary);">
        <div class="glass-card-header" style="cursor: pointer;" id="view-today-full">
          <h3 class="glass-card-title">📅 Bugun: ${formatDateUz(todayStr)}</h3>
          <span class="badge badge-primary">${todayTasks.length + todayEvents.length} ta ish</span>
        </div>
        <div style="display: flex; flex-direction: column; gap: var(--space-sm); max-height: 150px; overflow-y: auto; padding-right: 5px;" id="today-items-list">
          ${getTodayItemsHTML()}
        </div>
      </div>
      <div class="glass-card" style="background: linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1)); display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center;">
        <div style="font-size: 2.5rem; margin-bottom: var(--space-sm);">🤖</div>
        <h4 class="font-bold text-sm mb-xs">AI Tavsiyasi</h4>
        <p class="text-xs text-secondary" style="font-style: italic; max-width: 250px;">"Bugun eng muhim vazifadan boshlash samaradorlikni 40% ga oshiradi. Omad yor bo'lsin!"</p>
        <button class="btn btn-ghost btn-sm mt-md" id="ai-ask-btn">Savol berish</button>
      </div>
    </div>

    <!-- Quick Stats Row -->
    <div class="grid-4 mb-xl">
      <div class="stat-card primary" style="cursor: pointer;" onclick="location.hash='#tasks'">
        <div class="stat-card-icon primary">📋</div>
        <div class="stat-card-value">${tasks.filter(t => !t.completed).length}</div>
        <div class="stat-card-label">Vazifalar</div>
      </div>
      <div class="stat-card accent" style="cursor: pointer;" onclick="location.hash='#goals'">
        <div class="stat-card-icon accent">🎯</div>
        <div class="stat-card-value">${goals.length}</div>
        <div class="stat-card-label">Maqsadlar</div>
      </div>
      <div class="stat-card warning" style="cursor: pointer;" onclick="location.hash='#projects'">
        <div class="stat-card-icon warning">🏗️</div>
        <div class="stat-card-value">${activeProjects.length}</div>
        <div class="stat-card-label">Loyihalar</div>
      </div>
      <div class="stat-card success" style="cursor: pointer;" onclick="location.hash='#archive'">
        <div class="stat-card-icon success">🏆</div>
        <div class="stat-card-value">${archive.length}</div>
        <div class="stat-card-label">Arxiv</div>
      </div>
    </div>

    <!-- Section Summaries Grid -->
    <div class="grid-2 mb-xl">
      <!-- 🎯 Maqsadlar summary -->
      <div class="glass-card">
        <div class="flex justify-between items-center mb-md">
          <h3 class="glass-card-title">🎯 Maqsadlar progressi</h3>
          <button class="btn btn-ghost btn-sm" onclick="location.hash='#goals'">Hammasi</button>
        </div>
        ${topGoals.length > 0 ? topGoals.map(g => `
          <div class="mb-md goal-summary-item" data-id="${g.id}" style="cursor: pointer;">
            <div class="flex justify-between text-xs mb-xs">
              <span>${g.title}</span>
              <span>${g.progress || 0}%</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${g.progress || 0}%"></div>
            </div>
          </div>
        `).join('') : '<p class="text-xs text-tertiary">Maqsadlar kiritilmagan.</p>'}
      </div>

      <!-- 🏗️ Loyihalar summary -->
      <div class="glass-card">
        <div class="flex justify-between items-center mb-md">
          <h3 class="glass-card-title">🏗️ Faol Loyihalar</h3>
          <button class="btn btn-ghost btn-sm" onclick="location.hash='#projects'">Batafsil</button>
        </div>
        <div class="flex flex-col gap-sm">
          ${activeProjects.slice(0, 2).length > 0 ? activeProjects.slice(0, 2).map(p => `
            <div class="flex items-center gap-md project-summary-item" data-id="${p.id}" style="cursor: pointer; transition: transform 0.2s;">
              <span class="badge badge-info" style="width: 80px;">${p.stage === 'started' ? 'Boshlandi' : 'Jarayonda'}</span>
              <span class="text-sm font-bold">${p.title}</span>
            </div>
          `).join('') : '<p class="text-xs text-tertiary">Faol loyihalar yo\'q.</p>'}
        </div>
      </div>
    </div>

    <div class="grid-3 mb-xl">
       <!-- 📱 Kontent summary -->
      <div class="glass-card">
        <div class="flex justify-between items-center mb-md">
           <h3 class="glass-card-title">📱 Kontent Reja</h3>
           <button class="btn btn-ghost btn-xs" onclick="location.hash='#content'">Hammasi</button>
        </div>
        <div class="flex flex-col gap-xs">
          ${content.slice(0, 3).length > 0 ? content.slice(0, 3).map(c => `
             <div class="text-xs border-b border-white-5 pb-xs mb-xs content-summary-item" data-id="${c.id}" style="cursor: pointer;">
                <span class="badge badge-ghost">${c.platform}</span> ${c.title}
             </div>
          `).join('') : '<p class="text-xs text-tertiary">Kontent reja yo\'q.</p>'}
        </div>
      </div>

      <!-- 📊 Social summary -->
      <div class="glass-card" onclick="location.hash='#social'" style="cursor: pointer;">
        <h3 class="glass-card-title mb-md">📊 Social Media</h3>
        <div class="grid-2 text-center" style="gap: var(--space-xs);">
           <div class="p-sm glass-card" onclick="event.stopPropagation(); showSocialEditModal('instagram')">
              <div class="text-xs text-secondary">Instagram</div>
              <div class="font-bold text-success">↑ 12%</div>
           </div>
           <div class="p-sm glass-card" onclick="event.stopPropagation(); showSocialEditModal('telegram')">
              <div class="text-xs text-secondary">Telegram</div>
              <div class="font-bold text-success">↑ 5%</div>
           </div>
        </div>
      </div>

      <!-- 📚 Resurslar summary -->
      <div class="glass-card">
        <div class="flex justify-between items-center mb-md">
           <h3 class="glass-card-title">📚 Resurslar</h3>
           <button class="btn btn-ghost btn-xs" onclick="location.hash='#resources'">Hammasi</button>
        </div>
        <div class="flex flex-col gap-xs">
          ${resources.slice(0, 2).length > 0 ? resources.slice(0, 2).map(r => `
             <div class="text-xs resource-summary-item" data-id="${r.id}" style="cursor: pointer;">
                <span class="text-secondary">#${r.category}</span><br>
                <strong>${r.title}</strong>
             </div>
          `).join('') : '<p class="text-xs text-tertiary">Resurslar yo\'q.</p>'}
        </div>
      </div>
    </div>
  `;

  // --- BIND EVENTS ---

  container.querySelector('#go-to-calendar').addEventListener('click', () => Router.navigate('calendar'));
  
  if (container.querySelector('#view-today-full')) {
    container.querySelector('#view-today-full').addEventListener('click', () => Router.navigate('calendar'));
  }

  const aiBtn = container.querySelector('#ai-ask-btn');
  if (aiBtn) {
    aiBtn.addEventListener('click', () => {
      document.getElementById('ai-panel').classList.remove('hidden');
      document.getElementById('ai-input').focus();
    });
  }

  // Today Items: Checkbox toggle vs Modal open
  container.querySelectorAll('.today-item').forEach(el => {
    el.addEventListener('click', (e) => {
      const id = el.dataset.id;
      const type = el.dataset.type;
      
      // If clicked on checkbox
      if (e.target.classList.contains('task-checkbox')) {
        const task = Store.getFromCollection(Store.KEYS.TASKS, id);
        if (task) {
          Store.updateInCollection(Store.KEYS.TASKS, id, { completed: !task.completed });
          renderDashboard(container);
        }
        return;
      }

      // Otherwise open modal
      if (type === 'task') {
        const task = Store.getFromCollection(Store.KEYS.TASKS, id);
        if (task) showTaskModal(task);
      } else {
        const event = Store.getFromCollection(Store.KEYS.EVENTS, id);
        if (event) showEventModal(event);
      }
    });
  });

  // Goals
  container.querySelectorAll('.goal-summary-item').forEach(el => {
    el.addEventListener('click', () => {
      const goal = Store.getFromCollection(Store.KEYS.GOALS, el.dataset.id);
      if (goal) showGoalModal(goal);
    });
  });

  // Projects
  container.querySelectorAll('.project-summary-item').forEach(el => {
    el.addEventListener('click', () => {
      const project = Store.getFromCollection(Store.KEYS.PROJECTS, el.dataset.id);
      if (project) showProjectModal(project);
    });
  });

  // Content
  container.querySelectorAll('.content-summary-item').forEach(el => {
    el.addEventListener('click', () => {
      const plan = Store.getFromCollection(Store.KEYS.CONTENT, el.dataset.id);
      if (plan) showContentModal(plan);
    });
  });

  // Resources
  container.querySelectorAll('.resource-summary-item').forEach(el => {
    el.addEventListener('click', () => {
      const res = Store.getFromCollection(Store.KEYS.RESOURCES, el.dataset.id);
      if (res) showResourceModal(res);
    });
  });

  // Handle re-rendering when modals save
  // This is a simple way: we can check for closeModal calls or similar if needed. 
  // For now, most modals call render... on the main container.
}

// Attach export to window for simple inline onclicks if needed
window.showSocialEditModal = showSocialEditModal;
