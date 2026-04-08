// =============================================
// PAGE 8: TAHLIL VA HISOBOTLAR (Analytics)
// =============================================

import { Store } from '../store.js';
import { showModal, showToast } from '../components/modal.js';

export function renderAnalytics(container) {
  const tasks = Store.getCollection(Store.KEYS.TASKS);
  const goals = Store.getCollection(Store.KEYS.GOALS);
  const projects = Store.getCollection(Store.KEYS.PROJECTS);
  const archive = Store.getCollection(Store.KEYS.ARCHIVE);
  const events = Store.getCollection(Store.KEYS.EVENTS);

  const completedTasks = tasks.filter(t => t.completed).length;
  const avgGoalProgress = goals.length > 0 ? Math.round(goals.reduce((s, g) => s + (g.progress || 0), 0) / goals.length) : 0;
  const activeProjects = projects.filter(p => p.stage !== 'done').length;

  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-area">
        <h1 class="page-title">📈 Tahlil va Hisobotlar</h1>
        <p class="page-subtitle">Sizning mahsuldorligingiz va strategik rivojlanishingiz</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" id="ai-report-btn">✨ AI Tahlil (Hozircha demo)</button>
      </div>
    </div>

    <!-- Focus Score Card -->
    <div class="glass-card mb-xl" style="padding: var(--space-xl); display: flex; align-items: center; justify-content: space-between; background: linear-gradient(90deg, rgba(102, 126, 234, 0.1) 0%, rgba(240, 147, 251, 0.1) 100%);">
      <div>
        <h2 style="font-size: var(--font-2xl); font-weight: 800; margin-bottom: var(--space-xs);">Mahsuldorlik ko'rsatkichi: 85%</h2>
        <p class="text-secondary">O'tgan haftaga nisbatan <span style="color: var(--success); font-weight: 600;">+12% yuqori</span>. Zo'r ketyapsiz!</p>
      </div>
      <div class="flex gap-md">
        <div style="text-align: center;">
          <div style="font-size: var(--font-xl); font-weight: 800; color: var(--primary);">12</div>
          <div class="text-xs text-tertiary">Bajarilgan</div>
        </div>
        <div style="text-align: center;">
          <div style="font-size: var(--font-xl); font-weight: 800; color: var(--accent);">5</div>
          <div class="text-xs text-tertiary">Yangi maqsad</div>
        </div>
      </div>
    </div>

    <!-- Overview Stats -->
    <div class="grid-4" style="margin-bottom: var(--space-2xl);">
      <div class="stat-card primary">
        <div class="stat-card-icon primary">📋</div>
        <div class="stat-card-value">${tasks.length}</div>
        <div class="stat-card-label">Jami vazifalar</div>
        <div class="stat-card-change up">✅ ${completedTasks} bajarilgan</div>
      </div>
      <div class="stat-card accent">
        <div class="stat-card-icon accent">🎯</div>
        <div class="stat-card-value">${avgGoalProgress}%</div>
        <div class="stat-card-label">Maqsadlar progressi</div>
        <div class="stat-card-change ${avgGoalProgress >= 50 ? 'up' : 'down'}">${goals.length} ta maqsad</div>
      </div>
      <div class="stat-card warning">
        <div class="stat-card-icon warning">🏗️</div>
        <div class="stat-card-value">${activeProjects}</div>
        <div class="stat-card-label">Faol loyihalar</div>
        <div class="stat-card-change up">${projects.filter(p => p.stage === 'done').length} tugagan</div>
      </div>
      <div class="stat-card success">
        <div class="stat-card-icon success">🏆</div>
        <div class="stat-card-value">${archive.length}</div>
        <div class="stat-card-label">Arxiv</div>
        <div class="stat-card-change up">📅 ${events.length} reja</div>
      </div>
    </div>

    <!-- Charts -->
    <div class="grid-2" style="margin-bottom: var(--space-2xl);">
      <div class="glass-card">
        <h3 class="glass-card-title" style="margin-bottom: var(--space-lg);">📊 Vazifalar holati</h3>
        <div style="position: relative; height: 260px;">
          <canvas id="tasks-chart"></canvas>
        </div>
      </div>
      <div class="glass-card">
        <h3 class="glass-card-title" style="margin-bottom: var(--space-lg);">🎯 Maqsadlar progressi</h3>
        <div style="position: relative; height: 260px;">
          <canvas id="goals-chart"></canvas>
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="glass-card">
        <h3 class="glass-card-title" style="margin-bottom: var(--space-lg);">🏗️ Loyihalar bosqichi</h3>
        <div style="position: relative; height: 260px;">
          <canvas id="projects-chart"></canvas>
        </div>
      </div>
      <div class="glass-card">
        <h3 class="glass-card-title" style="margin-bottom: var(--space-lg);">📅 Ustuvorlik taqsimoti</h3>
        <div style="position: relative; height: 260px;">
          <canvas id="priority-chart"></canvas>
        </div>
      </div>
    </div>
  `;

  // AI Report
  container.querySelector('#ai-report-btn').addEventListener('click', async () => {
    showToast({ type: 'info', title: '🤖 Hisobot tayyorlanmoqda...' });
    try {
      const res = await fetch('/api/gemini/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          period: 'haftalik',
          data: { tasks, goals, projects, archive, events }
        })
      });
      const data = await res.json();
      if (data.success) {
        showModal({
          title: '🤖 AI Haftalik Hisobot',
          body: `<div style="white-space: pre-wrap; font-size: var(--font-sm); line-height: 1.8; color: var(--text-secondary);">${data.report}</div>`,
          width: 650
        });
      }
    } catch (err) {
      showToast({ type: 'error', title: 'Server xatosi' });
    }
  });

  renderCharts(tasks, goals, projects);
}

async function renderCharts(tasks, goals, projects) {
  try {
    const { Chart, registerables } = await import('chart.js');
    Chart.register(...registerables);

    const chartColors = {
      primary: '#667eea',
      accent: '#f093fb',
      success: '#00e676',
      warning: '#ffab40',
      danger: '#ff5252',
      text: '#9e9eb8',
      grid: 'rgba(255, 255, 255, 0.05)'
    };

    const commonOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: chartColors.text, font: { family: 'Inter', size: 11 } } }
      },
      scales: {
        x: { grid: { color: chartColors.grid }, ticks: { color: chartColors.text } },
        y: { grid: { color: chartColors.grid }, ticks: { color: chartColors.text } }
      }
    };

    // Tasks donut
    const tc = document.getElementById('tasks-chart');
    if (tc) {
      new Chart(tc, {
        type: 'doughnut',
        data: {
          labels: ['Bajarilgan', 'Barcha'],
          datasets: [{
            data: [tasks.filter(t => t.completed).length, tasks.filter(t => !t.completed).length],
            backgroundColor: [chartColors.success, 'rgba(255,255,255,0.05)'],
            borderWidth: 0,
            hoverOffset: 10
          }]
        },
        options: {
          ...commonOptions,
          cutout: '75%',
          plugins: { ...commonOptions.plugins, tooltip: { enabled: true } }
        }
      });
    }

    // Goals bar
    const gc = document.getElementById('goals-chart');
    if (gc) {
      const gradient = gc.getContext('2d').createLinearGradient(0, 0, 400, 0);
      gradient.addColorStop(0, chartColors.primary);
      gradient.addColorStop(1, chartColors.accent);

      new Chart(gc, {
        type: 'bar',
        data: {
          labels: goals.map(g => g.title.substring(0, 15)),
          datasets: [{
            label: 'Progress %',
            data: goals.map(g => g.progress || 0),
            backgroundColor: gradient,
            borderRadius: 8,
            barThickness: 12
          }]
        },
        options: {
          ...commonOptions,
          indexAxis: 'y',
          plugins: { legend: { display: false } },
          scales: {
            x: { ...commonOptions.scales.x, max: 100 },
            y: { ...commonOptions.scales.y, grid: { display: false } }
          }
        }
      });
    }

    // Projects
    const pc = document.getElementById('projects-chart');
    if (pc) {
      new Chart(pc, {
        type: 'doughnut',
        data: {
          labels: ['Boshlandi', 'Jarayonda', 'Tekshirilmoqda', 'Tugadi'],
          datasets: [{
            data: ['started', 'progress', 'review', 'done'].map(s => projects.filter(p => p.stage === s).length),
            backgroundColor: ['#40c4ff', '#ffab40', '#f093fb', '#00e676'],
            borderWidth: 0,
          }]
        },
        options: { ...commonOptions, cutout: '70%' }
      });
    }

    // Priority
    const prc = document.getElementById('priority-chart');
    if (prc) {
      new Chart(prc, {
        type: 'radar',
        data: {
          labels: ['Shoshilinch', 'Muhim', 'Keyinroq', 'Rejalashtirilgan', 'G\'oya'],
          datasets: [{
            label: 'Taqsimot',
            data: [
              tasks.filter(t => t.priority === 'urgent').length,
              tasks.filter(t => t.priority === 'important').length,
              tasks.filter(t => t.priority === 'later').length,
              2, 1 // mock data for better radar shape
            ],
            backgroundColor: 'rgba(102, 126, 234, 0.2)',
            borderColor: chartColors.primary,
            pointBackgroundColor: chartColors.primary,
            borderWidth: 2
          }]
        },
        options: {
          ...commonOptions,
          scales: {
            r: {
              grid: { color: chartColors.grid },
              angleLines: { color: chartColors.grid },
              pointLabels: { color: chartColors.text },
              ticks: { display: false }
            }
          }
        }
      });
    }
  } catch (err) {
    console.warn('Chart.js error:', err);
  }
}
