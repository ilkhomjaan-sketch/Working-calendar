// =============================================
// PAGE 1: REJALAR KUNDALIGI (Calendar Planner)
// =============================================

import { Store } from '../store.js';
import { showModal, closeModal, showToast } from '../components/modal.js';
import { formatDate, formatDateUz } from '../utils.js';

let currentDate = new Date();
let viewMode = 'month'; // month, week, year

export function renderCalendar(container) {
  container.innerHTML = getCalendarHTML();
  bindCalendarEvents(container);
  renderCalendarGrid(container);
}

function getCalendarHTML() {
  return `
    <div class="page-header">
      <div class="page-title-area">
        <h1 class="page-title">📅 Rejalar Kundaligi</h1>
        <p class="page-subtitle">Barcha ishlaringizni vaqt o'lchovida boshqaring</p>
      </div>
      <div class="page-actions">
        <div class="tabs" id="calendar-tabs">
          <button class="tab ${viewMode === 'month' ? 'active' : ''}" data-view="month">Oy</button>
          <button class="tab ${viewMode === 'week' ? 'active' : ''}" data-view="week">Hafta</button>
          <button class="tab ${viewMode === 'year' ? 'active' : ''}" data-view="year">Yil</button>
        </div>
        <button class="btn btn-primary" id="add-event-btn">
          <span>+</span> Yangi reja
        </button>
      </div>
    </div>

    <div class="calendar-nav" style="margin-bottom: var(--space-lg);">
      <button class="calendar-nav-btn" id="cal-prev">‹</button>
      <span class="calendar-current" id="cal-current"></span>
      <button class="calendar-nav-btn" id="cal-next">›</button>
      <button class="btn btn-ghost btn-sm" id="cal-today" style="margin-left: var(--space-md);">Bugun</button>
    </div>

    <div id="calendar-container"></div>
  `;
}

function bindCalendarEvents(container) {
  // View tabs
  container.querySelectorAll('#calendar-tabs .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      viewMode = tab.dataset.view;
      container.querySelectorAll('#calendar-tabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderCalendarGrid(container);
    });
  });

  // Navigation
  container.querySelector('#cal-prev').addEventListener('click', () => {
    if (viewMode === 'month') currentDate.setMonth(currentDate.getMonth() - 1);
    else if (viewMode === 'week') currentDate.setDate(currentDate.getDate() - 7);
    else currentDate.setFullYear(currentDate.getFullYear() - 1);
    renderCalendarGrid(container);
  });

  container.querySelector('#cal-next').addEventListener('click', () => {
    if (viewMode === 'month') currentDate.setMonth(currentDate.getMonth() + 1);
    else if (viewMode === 'week') currentDate.setDate(currentDate.getDate() + 7);
    else currentDate.setFullYear(currentDate.getFullYear() + 1);
    renderCalendarGrid(container);
  });

  container.querySelector('#cal-today').addEventListener('click', () => {
    currentDate = new Date();
    renderCalendarGrid(container);
  });

  // Add event
  container.querySelector('#add-event-btn').addEventListener('click', () => {
    showEventModal();
  });
}

function renderCalendarGrid(container) {
  const calContainer = container.querySelector('#calendar-container');
  const currentLabel = container.querySelector('#cal-current');
  
  const months = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];

  if (viewMode === 'month') {
    currentLabel.textContent = `${months[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    renderMonthView(calContainer);
  } else if (viewMode === 'week') {
    const weekStart = getWeekStart(currentDate);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    currentLabel.textContent = `${weekStart.getDate()} ${months[weekStart.getMonth()]} — ${weekEnd.getDate()} ${months[weekEnd.getMonth()]} ${weekEnd.getFullYear()}`;
    renderWeekView(calContainer);
  } else {
    currentLabel.textContent = `${currentDate.getFullYear()}-yil`;
    renderYearView(calContainer);
  }
}

function renderMonthView(container) {
  const days = ['Du', 'Se', 'Cho', 'Pa', 'Ju', 'Sha', 'Ya'];
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const today = new Date();
  const todayStr = formatDate(today);
  
  // Adjust for Monday start
  let startOffset = firstDay.getDay() - 1;
  if (startOffset < 0) startOffset = 6;

  const events = Store.getCollection(Store.KEYS.EVENTS);

  let html = '<div class="calendar-grid">';
  
  // Day headers
  days.forEach(d => {
    html += `<div class="calendar-day-header">${d}</div>`;
  });

  // Previous month days
  for (let i = startOffset - 1; i >= 0; i--) {
    const d = new Date(year, month, -i);
    html += `<div class="calendar-day other-month"><span class="calendar-day-number">${d.getDate()}</span></div>`;
  }

  // Current month days
  for (let day = 1; day <= lastDay.getDate(); day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isToday = dateStr === todayStr;
    const status = getDayStatus(dateStr);

    html += `<div class="calendar-day status-${status} ${isToday ? 'today' : ''}" data-date="${dateStr}">
      <span class="calendar-day-number">${day}</span>
    </div>`;
  }

  // Next month fill
  const totalCells = startOffset + lastDay.getDate();
  const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  for (let i = 1; i <= remaining; i++) {
    html += `<div class="calendar-day other-month"><span class="calendar-day-number">${i}</span></div>`;
  }

  html += '</div>';
  container.innerHTML = html;

  // Click handlers
  container.querySelectorAll('.calendar-day:not(.other-month)').forEach(dayEl => {
    dayEl.addEventListener('click', () => {
      showDayDetails(dayEl.dataset.date);
    });
  });
}

function renderWeekView(container) {
  const weekStart = getWeekStart(currentDate);
  const days = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
  const events = Store.getCollection(Store.KEYS.EVENTS);
  const todayStr = formatDate(new Date());

  let html = '<div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: var(--space-sm);">';

  for (let i = 0; i < 7; i++) {
    const day = new Date(weekStart);
    day.setDate(day.getDate() + i);
    const dateStr = formatDate(day);
    const isToday = dateStr === todayStr;
    const dayEvents = events.filter(e => e.date === dateStr);

    html += `
      <div class="glass-card" style="min-height: 300px; ${isToday ? 'border-color: var(--primary);' : ''}" data-date="${dateStr}">
        <div style="text-align: center; margin-bottom: var(--space-md);">
          <div class="text-xs text-secondary">${days[i]}</div>
          <div style="font-size: var(--font-xl); font-weight: 800; ${isToday ? 'color: var(--primary);' : ''}">${day.getDate()}</div>
        </div>
        <div style="display: flex; flex-direction: column; gap: var(--space-xs);">
    `;

    dayEvents.forEach(evt => {
      const statusColor = getEventStatusColor(evt);
      html += `<div class="calendar-event ${statusColor}" data-id="${evt.id}" style="cursor: pointer;">${evt.time ? evt.time + ' ' : ''}${evt.title}</div>`;
    });

    if (dayEvents.length === 0) {
      html += `<div class="text-xs text-secondary text-center" style="margin-top: var(--space-lg);">Reja yo'q</div>`;
    }

    html += `</div></div>`;
  }

  html += '</div>';
  container.innerHTML = html;

  // Click on events
  container.querySelectorAll('.calendar-event').forEach(el => {
    el.addEventListener('click', () => {
      const evt = Store.getFromCollection(Store.KEYS.EVENTS, el.dataset.id);
      if (evt) showEventModal(evt);
    });
  });

  // Click on card to add
  container.querySelectorAll('.glass-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (!e.target.classList.contains('calendar-event')) {
        showEventModal(null, card.dataset.date);
      }
    });
  });
}

function renderYearView(container) {
  const year = currentDate.getFullYear();
  const months = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
  const events = Store.getCollection(Store.KEYS.EVENTS);

  let html = '<div class="grid-4" style="gap: var(--space-md);">';

  for (let m = 0; m < 12; m++) {
    const monthEvents = events.filter(e => {
      const d = new Date(e.date);
      return d.getFullYear() === year && d.getMonth() === m;
    });

    const isCurrentMonth = new Date().getMonth() === m && new Date().getFullYear() === year;

    html += `
      <div class="glass-card" style="cursor: pointer; ${isCurrentMonth ? 'border-color: var(--primary);' : ''}" data-month="${m}">
        <div style="font-weight: 700; margin-bottom: var(--space-sm); ${isCurrentMonth ? 'color: var(--primary);' : ''}">${months[m]}</div>
        <div style="font-size: var(--font-2xl); font-weight: 800; margin-bottom: var(--space-xs);">${monthEvents.length}</div>
        <div class="text-xs text-secondary">rejalar</div>
        ${monthEvents.length > 0 ? `
          <div style="margin-top: var(--space-sm);">
            ${monthEvents.slice(0, 2).map(e => `<div class="calendar-event ${getEventStatusColor(e)}" style="margin-bottom: 2px;">${e.title}</div>`).join('')}
            ${monthEvents.length > 2 ? `<div class="text-xs text-secondary">+${monthEvents.length - 2} yana</div>` : ''}
          </div>
        ` : ''}
      </div>
    `;
  }

  html += '</div>';
  container.innerHTML = html;

  // Click to navigate to month
  container.querySelectorAll('.glass-card[data-month]').forEach(card => {
    card.addEventListener('click', () => {
      currentDate.setMonth(parseInt(card.dataset.month));
      viewMode = 'month';
      const mainContent = document.getElementById('main-content');
      renderCalendar(mainContent);
    });
  });
}

export function showEventModal(event = null, date = null) {
  const isEdit = !!event;
  
  const body = `
    <div class="form-group">
      <label class="form-label">Reja nomi</label>
      <input type="text" class="form-input" id="event-title" value="${event?.title || ''}" placeholder="Masalan: Mijoz bilan uchrashuv" />
    </div>
    <div class="grid-2">
      <div class="form-group">
        <label class="form-label">Sana</label>
        <input type="date" class="form-input" id="event-date" value="${event?.date || date || formatDate(new Date())}" />
      </div>
      <div class="form-group">
        <label class="form-label">Vaqt</label>
        <input type="time" class="form-input" id="event-time" value="${event?.time || ''}" />
      </div>
    </div>
    <div class="grid-2">
      <div class="form-group">
        <label class="form-label">Maqsadga bog'lash</label>
        <select class="form-select" id="event-goal">
          <option value="">-- Maqsadni tanlang --</option>
          ${Store.getCollection(Store.KEYS.GOALS).map(g => `<option value="${g.id}" ${event?.goalId === g.id ? 'selected' : ''}>${g.title}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Loyihaga bog'lash</label>
        <select class="form-select" id="event-project">
          <option value="">-- Loyihani tanlang --</option>
          ${Store.getCollection(Store.KEYS.PROJECTS).map(p => `<option value="${p.id}" ${event?.projectId === p.id ? 'selected' : ''}>${p.title}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">Tavsif</label>
      <textarea class="form-textarea" id="event-desc" placeholder="Qo'shimcha ma'lumot...">${event?.description || ''}</textarea>
    </div>
    <div class="form-group">
       <label class="checkbox">
          <input type="checkbox" class="checkbox-input" id="event-as-task" ${event?.isTask ? 'checked' : ''} />
          <span class="checkbox-label">Vazifalar ro'yxatiga ham qo'shish (📝)</span>
       </label>
    </div>
  `;

  const footer = `
    ${isEdit ? '<button class="btn btn-ghost" style="color: var(--danger);" id="event-delete">🗑 O\'chirish</button>' : ''}
    <button class="btn btn-ghost" id="event-cancel">Bekor qilish</button>
    <button class="btn btn-primary" id="event-save">${isEdit ? 'Saqlash' : 'Qo\'shish'}</button>
  `;

  const overlay = showModal({
    title: isEdit ? '✏️ Rejani tahrirlash' : '📅 Yangi reja',
    body,
    footer,
    width: 500
  });

  overlay.querySelector('#event-cancel').addEventListener('click', closeModal);

  overlay.querySelector('#event-save').addEventListener('click', () => {
    const title = overlay.querySelector('#event-title').value.trim();
    if (!title) {
      showToast({ type: 'warning', title: 'Reja nomini kiriting' });
      return;
    }

    const isTask = overlay.querySelector('#event-as-task').checked;
    
    const data = {
      title,
      date: overlay.querySelector('#event-date').value,
      time: overlay.querySelector('#event-time').value,
      completed: overlay.querySelector('#event-completed')?.checked || false,
      goalId: overlay.querySelector('#event-goal').value || null,
      projectId: overlay.querySelector('#event-project').value || null,
      description: overlay.querySelector('#event-desc').value,
      isTask
    };

    if (isEdit) {
      Store.updateInCollection(Store.KEYS.EVENTS, event.id, data);
      
      // If it's a task, sync with tasks collection
      if (isTask) {
        syncEventToTask(data, event.id);
      }
      
      showToast({ type: 'success', title: 'Reja yangilandi!' });
    } else {
      const newEvent = Store.addToCollection(Store.KEYS.EVENTS, data);
      
      if (isTask) {
        syncEventToTask(data, newEvent.id);
      }
      
      showToast({ type: 'success', title: 'Yangi reja qo\'shildi!' });
    }

    closeModal();
    renderCalendar(document.getElementById('main-content'));
  });

  if (isEdit) {
    overlay.querySelector('#event-delete').addEventListener('click', () => {
      Store.removeFromCollection(Store.KEYS.EVENTS, event.id);
      showToast({ type: 'info', title: "Reja o'chirildi" });
      closeModal();
      renderCalendar(document.getElementById('main-content'));
    });
  }
}

function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}

export function getEventStatusColor(event) {
  if (event.completed) return 'success';
  const todayStr = formatDate(new Date());
  if (event.date < todayStr) return 'danger';
  return 'warning';
}

function getDayStatus(dateStr) {
  const events = Store.getCollection(Store.KEYS.EVENTS).filter(e => e.date === dateStr);
  const tasks = Store.getCollection(Store.KEYS.TASKS).filter(t => t.dueDate === dateStr);
  const goals = Store.getCollection(Store.KEYS.GOALS).filter(g => g.deadline === dateStr);

  const allItems = [
    ...events.map(e => ({ ...e, isDone: !!e.completed })),
    ...tasks.map(t => ({ ...t, isDone: !!t.completed })),
    ...goals.map(g => ({ ...g, isDone: (g.progress || 0) >= 100 }))
  ];

  if (allItems.length === 0) return 'blue';

  const todayStr = formatDate(new Date());
  const isPast = dateStr < todayStr;

  const uncompleted = allItems.filter(i => !i.isDone);
  
  if (isPast && uncompleted.length > 0) return 'red';
  if (uncompleted.length > 0) return 'yellow';
  return 'green';
}

function showDayDetails(date) {
  const events = Store.getCollection(Store.KEYS.EVENTS).filter(e => e.date === date);
  const tasks = Store.getCollection(Store.KEYS.TASKS).filter(t => t.dueDate === date);
  const goals = Store.getCollection(Store.KEYS.GOALS).filter(g => g.deadline === date);

  const body = `
    <div style="margin-bottom: var(--space-xl);">
      <h3 class="text-secondary mb-md" style="font-size: var(--font-sm); text-transform: uppercase; letter-spacing: 1px;">🎯 Maqsadlar</h3>
      ${goals.length > 0 ? goals.map(g => `
        <div class="glass-card mb-sm p-md flex items-center justify-between" style="border-left: 3px solid var(--success);">
          <div>
            <div style="font-weight: 700;">${g.title}</div>
            <div class="text-xs text-tertiary">Progress: ${g.progress || 0}%</div>
          </div>
          <span class="badge badge-success">Maqsad</span>
        </div>
      `).join('') : '<p class="text-xs text-tertiary">Ushbu kunda maqsadlar yo\'q</p>'}
    </div>

    <div style="margin-bottom: var(--space-xl);">
      <h3 class="text-secondary mb-md" style="font-size: var(--font-sm); text-transform: uppercase; letter-spacing: 1px;">📝 Vazifalar</h3>
      ${tasks.length > 0 ? tasks.map(t => `
        <div class="glass-card mb-sm p-md flex items-center justify-between" style="border-left: 3px solid var(--info);">
          <div>
            <div style="font-weight: 700; ${t.completed ? 'text-decoration: line-through; opacity: 0.5;' : ''}">${t.title}</div>
          </div>
          ${t.completed ? '✅' : '<span class="badge badge-info">Vazifa</span>'}
        </div>
      `).join('') : '<p class="text-xs text-tertiary">Ushbu kunda vazifalar yo\'q</p>'}
    </div>

    <div>
      <h3 class="text-secondary mb-md" style="font-size: var(--font-sm); text-transform: uppercase; letter-spacing: 1px;">📅 Rejalar</h3>
      ${events.length > 0 ? events.map(e => `
        <div class="glass-card mb-sm p-md flex items-center justify-between event-item" data-id="${e.id}" style="cursor: pointer; border-left: 3px solid var(--warning);">
          <div>
            <div style="font-weight: 700;">${e.time ? e.time + ' - ' : ''}${e.title}</div>
          </div>
          <span class="badge badge-warning">Reja</span>
        </div>
      `).join('') : '<p class="text-xs text-tertiary">Ushbu kunda rejalar yo\'q</p>'}
    </div>
  `;

  const footer = `
    <div style="display: flex; width: 100%; justify-content: space-between;">
      <button class="btn btn-primary" id="add-day-event">+ Yangi reja qo'shish</button>
      <button class="btn btn-ghost" id="close-details">Yopish</button>
    </div>
  `;

  const overlay = showModal({
    title: `🗓️ ${formatDateUz(date)} — Kun tafsilotlari`,
    body,
    footer,
    width: 500
  });

  overlay.querySelector('#close-details').addEventListener('click', closeModal);
  overlay.querySelector('#add-day-event').addEventListener('click', () => {
    closeModal();
    showEventModal(null, date);
  });

  overlay.querySelectorAll('.event-item').forEach(el => {
    el.addEventListener('click', () => {
      const evt = Store.getFromCollection(Store.KEYS.EVENTS, el.dataset.id);
      closeModal();
      showEventModal(evt);
    });
  });
}

function syncEventToTask(eventData, eventId) {
  const tasks = Store.getCollection(Store.KEYS.TASKS);
  const existingTask = tasks.find(t => t.eventId === eventId);
  
  const taskData = {
    title: eventData.title,
    description: eventData.description,
    priority: 'important',
    dueDate: eventData.date,
    goalId: eventData.goalId,
    projectId: eventData.projectId,
    completed: eventData.completed,
    eventId: eventId
  };

  if (existingTask) {
    Store.updateInCollection(Store.KEYS.TASKS, existingTask.id, taskData);
  } else {
    Store.addToCollection(Store.KEYS.TASKS, taskData);
  }
}
