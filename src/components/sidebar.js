// =============================================
// SIDEBAR Component
// =============================================

import { Router } from '../router.js';
import { Store } from '../store.js';

const menuItems = [
  { section: 'Asosiy', items: [
    { id: 'dashboard', icon: '🏠', label: 'Asosiy Dashboard', page: 'dashboard' },
    { id: 'calendar', icon: '📅', label: 'Rejalar Kundaligi', page: 'calendar' },
    { id: 'tasks', icon: '✅', label: 'Vazifalar', page: 'tasks', badgeKey: 'tasks' },
    { id: 'goals', icon: '🎯', label: 'Maqsadlar', page: 'goals' },
  ]},
  { section: 'Kontent', items: [
    { id: 'content', icon: '📱', label: 'Kontent Kalendar', page: 'content' },
    { id: 'social', icon: '📊', label: 'Ijtimoiy Tarmoqlar', page: 'social' },
  ]},
  { section: 'Boshqaruv', items: [
    { id: 'projects', icon: '🏗️', label: 'Loyihalar', page: 'projects' },
    { id: 'archive', icon: '🏆', label: 'Arxiv', page: 'archive' },
  ]},
  { section: 'Tahlil', items: [
    { id: 'analytics', icon: '📈', label: 'Tahlil va Hisobot', page: 'analytics' },
    { id: 'resources', icon: '📚', label: 'Resurslar', page: 'resources' },
  ]},
];

export function renderSidebar() {
  const sidebar = document.getElementById('sidebar');
  
  // Brand
  let html = `
    <div class="sidebar-brand">
      <div class="sidebar-brand-icon">AW</div>
      <div class="sidebar-brand-text">
        <span class="sidebar-brand-name">Abdusattor</span>
        <span class="sidebar-brand-sub">Working Calendar</span>
      </div>
    </div>
  `;

  // Menu sections
  menuItems.forEach(section => {
    html += `
      <div class="sidebar-section">
        <div class="sidebar-section-title">${section.section}</div>
        <nav class="sidebar-nav">
    `;
    
    section.items.forEach(item => {
      const badge = item.badgeKey ? getBadgeCount(item.badgeKey) : '';
      html += `
        <div class="sidebar-item" data-page="${item.page}" id="nav-${item.id}">
          <span class="sidebar-item-icon">${item.icon}</span>
          <span>${item.label}</span>
          ${badge ? `<span class="sidebar-item-badge">${badge}</span>` : ''}
        </div>
      `;
    });

    html += `</nav></div>`;
  });

  // Bottom section: date & time
  html += `
    <div class="sidebar-divider"></div>
    <div style="padding: 0 var(--space-lg); margin-top: auto;">
      <div style="font-size: var(--font-xs); color: var(--text-tertiary); margin-bottom: 4px;">Bugun</div>
      <div id="sidebar-date" style="font-size: var(--font-sm); font-weight: 600; color: var(--text-primary);"></div>
      <div id="sidebar-time" style="font-size: var(--font-2xl); font-weight: 800; background: var(--gradient-primary); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;"></div>
    </div>
  `;

  sidebar.innerHTML = html;

  // Bind clicks
  sidebar.querySelectorAll('.sidebar-item').forEach(item => {
    item.addEventListener('click', () => {
      Router.navigate(item.dataset.page);
    });
  });

  // Update time
  updateDateTime();
  setInterval(updateDateTime, 1000);
}

function getBadgeCount(key) {
  if (key === 'tasks') {
    const tasks = Store.getCollection(Store.KEYS.TASKS);
    const pending = tasks.filter(t => !t.completed).length;
    return pending > 0 ? pending : '';
  }
  return '';
}

function updateDateTime() {
  const now = new Date();
  const dateEl = document.getElementById('sidebar-date');
  const timeEl = document.getElementById('sidebar-time');
  
  if (dateEl) {
    const months = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
    const days = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
    dateEl.textContent = `${days[now.getDay()]}, ${now.getDate()}-${months[now.getMonth()]}`;
  }
  
  if (timeEl) {
    timeEl.textContent = now.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
}

export function updateSidebarBadges() {
  const tasksItem = document.getElementById('nav-tasks');
  if (tasksItem) {
    const badge = tasksItem.querySelector('.sidebar-item-badge');
    const count = getBadgeCount('tasks');
    if (count) {
      if (badge) {
        badge.textContent = count;
      } else {
        tasksItem.insertAdjacentHTML('beforeend', `<span class="sidebar-item-badge">${count}</span>`);
      }
    } else if (badge) {
      badge.remove();
    }
  }
}
