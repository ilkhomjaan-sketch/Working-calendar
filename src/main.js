// =============================================
// MAIN.JS — App Entry Point
// =============================================

import { Store } from './store.js';
import { Router } from './router.js';
import { renderSidebar } from './components/sidebar.js';
import { showToast } from './components/modal.js';

// Import pages
import { renderCalendar } from './pages/calendar.js';
import { renderTasks } from './pages/tasks.js';
import { renderGoals } from './pages/goals.js';
import { renderContent } from './pages/content.js';
import { renderSocial } from './pages/social.js';
import { renderProjects } from './pages/projects.js';
import { renderArchive } from './pages/archive.js';
import { renderAnalytics } from './pages/analytics.js';
import { renderResources } from './pages/resources.js';
import { renderDashboard } from './pages/dashboard.js';

// =============================================
// INITIALIZATION
// =============================================

async function init() {
  // Sync with cloud database
  await Store.pullFromCloud();

  // Initialize default data
  if (!Store.get('initialized')) {
    Store.initDefaults();
  }

  // Render sidebar
  renderSidebar();

  // Register routes
  Router.register('calendar', renderCalendar);
  Router.register('tasks', renderTasks);
  Router.register('goals', renderGoals);
  Router.register('content', renderContent);
  Router.register('social', renderSocial);
  Router.register('projects', renderProjects);
  Router.register('archive', renderArchive);
  Router.register('analytics', renderAnalytics);
  Router.register('resources', renderResources);
  Router.register('dashboard', renderDashboard);

  // Initialize router
  Router.init('dashboard');

  // Setup AI Panel
  setupAIPanel();

  // Welcome toast
  showToast({
    type: 'success',
    title: 'Xush kelibsiz, Abdusattor! 👋',
    text: 'Working Calendar tayyor',
    duration: 3000,
  });
}

// =============================================
// AI PANEL
// =============================================

function setupAIPanel() {
  const toggle = document.getElementById('ai-toggle');
  const panel = document.getElementById('ai-panel');
  const closeBtn = document.getElementById('ai-panel-close');
  const input = document.getElementById('ai-input');
  const sendBtn = document.getElementById('ai-send');
  const messages = document.getElementById('ai-messages');

  // Toggle panel
  toggle.addEventListener('click', () => {
    panel.classList.toggle('hidden');
    if (!panel.classList.contains('hidden')) {
      input.focus();
      if (messages.children.length === 0) {
        addAIMessage('assistant', "Salom, Abdusattor! 👋\n\nMen sizning AI yordamchingizman. Quyidagilarda yordam bera olaman:\n\n• Vazifalar tahlili\n• Maqsadlar bo'yicha maslahat\n• Kontent g'oyalari\n• Loyiha tahlili\n• Haftalik hisobot\n\nSavolingizni yozing!");
      }
    }
  });

  // Close panel
  closeBtn.addEventListener('click', () => {
    panel.classList.add('hidden');
  });

  // Send message
  async function sendMessage() {
    const text = input.value.trim();
    if (!text) return;

    addAIMessage('user', text);
    input.value = '';

    // Show loading
    const loadingEl = addAIMessage('loading', '');

    // Build context
    const context = buildContext();

    try {
      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, context }),
      });
      const data = await res.json();
      loadingEl.remove();

      if (data.success) {
        addAIMessage('assistant', data.response);
      } else {
        addAIMessage('assistant', `❌ Xatolik: ${data.error}`);
      }
    } catch (err) {
      loadingEl.remove();
      addAIMessage('assistant', '❌ Server bilan bog\'lanishda xatolik. Server ishga tushganligini tekshiring.');
    }
  }

  sendBtn.addEventListener('click', sendMessage);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });
}

function addAIMessage(type, text) {
  const messages = document.getElementById('ai-messages');
  const div = document.createElement('div');
  div.className = `ai-message ${type}`;

  if (type === 'loading') {
    div.innerHTML = '<div class="dots"><span></span><span></span><span></span></div>';
  } else {
    div.textContent = text;
  }

  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
  return div;
}

function buildContext() {
  const tasks = Store.getCollection(Store.KEYS.TASKS);
  const goals = Store.getCollection(Store.KEYS.GOALS);
  const projects = Store.getCollection(Store.KEYS.PROJECTS);
  const currentPage = Router.getCurrentPage();

  return `
Joriy sahifa: ${currentPage}
Vazifalar soni: ${tasks.length} (${tasks.filter(t => t.completed).length} bajarilgan)
Maqsadlar soni: ${goals.length}
Loyihalar soni: ${projects.length}
Sana: ${new Date().toLocaleDateString('uz-UZ')}
  `.trim();
}

// =============================================
// START APP
// =============================================

document.addEventListener('DOMContentLoaded', init);
