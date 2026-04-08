// =============================================
// PAGE 9: RESURSLAR VA BILIMLAR (Knowledge Base)
// =============================================

import { Store } from '../store.js';
import { showModal, closeModal, showToast, showConfirm } from '../components/modal.js';

const categories = [
  { id: 'ai_prompts', label: '🤖 AI Promptlar', color: 'primary' },
  { id: 'sales_scripts', label: '💰 Savdo Ssenariylari', color: 'accent' },
  { id: 'articles', label: '📰 Maqolalar', color: 'info' },
  { id: 'documents', label: '📋 Hujjatlar', color: 'warning' },
  { id: 'other', label: '📦 Boshqa', color: 'success' },
];

let activeCategory = 'all';
let searchQuery = '';

export function renderResources(container) {
  let resources = Store.getCollection(Store.KEYS.RESOURCES);
  
  if (activeCategory !== 'all') {
    resources = resources.filter(r => r.category === activeCategory);
  }
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    resources = resources.filter(r =>
      r.title?.toLowerCase().includes(q) || r.content?.toLowerCase().includes(q)
    );
  }
  resources.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-area">
        <h1 class="page-title">📚 Resurslar va Bilimlar</h1>
        <p class="page-subtitle">Muhim ma'lumotlar, promptlar va hujjatlar xazinasi</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" id="add-resource-btn">+ Yangi resurs</button>
      </div>
    </div>

    <!-- Categories -->
    <div class="tabs" id="resource-tabs" style="margin-bottom: var(--space-lg); flex-wrap: wrap;">
      <button class="tab ${activeCategory === 'all' ? 'active' : ''}" data-cat="all">Barchasi (${Store.getCollection(Store.KEYS.RESOURCES).length})</button>
      ${categories.map(c => {
        const count = Store.getCollection(Store.KEYS.RESOURCES).filter(r => r.category === c.id).length;
        return `<button class="tab ${activeCategory === c.id ? 'active' : ''}" data-cat="${c.id}">${c.label} (${count})</button>`;
      }).join('')}
    </div>

    <!-- Search -->
    <div class="search-box" style="margin-bottom: var(--space-xl); max-width: 500px;">
      <span class="search-box-icon">🔍</span>
      <input type="text" id="resource-search" value="${searchQuery}" placeholder="Qidirish..." />
    </div>

    <!-- Resource List -->
    <div class="grid-2" id="resource-list">
      ${resources.length > 0 ? resources.map(res => {
        const cat = categories.find(c => c.id === res.category) || categories[4];
        return `
          <div class="glass-card resource-item" data-id="${res.id}" style="cursor: pointer;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom: var(--space-sm);">
              <span class="badge badge-${cat.color}">${cat.label}</span>
              <span class="text-xs text-secondary">${formatDate(res.createdAt)}</span>
            </div>
            <h3 style="font-weight:700; margin-bottom: var(--space-xs); font-size: var(--font-base);">${res.title}</h3>
            <p class="text-xs text-secondary" style="line-height: 1.6;">${(res.content || '').substring(0, 200)}${(res.content || '').length > 200 ? '...' : ''}</p>
          </div>
        `;
      }).join('') : `
        <div class="empty-state" style="grid-column: span 2;">
          <div class="empty-state-icon">📚</div>
          <div class="empty-state-title">Resurslar yo'q</div>
          <div class="empty-state-text">Muhim ma'lumotlarni shu yerda saqlang</div>
        </div>
      `}
    </div>
  `;

  // Bind
  container.querySelectorAll('#resource-tabs .tab').forEach(tab => {
    tab.addEventListener('click', () => { activeCategory = tab.dataset.cat; renderResources(container); });
  });
  container.querySelector('#resource-search').addEventListener('input', (e) => {
    searchQuery = e.target.value; renderResources(container);
  });
  container.querySelector('#add-resource-btn').addEventListener('click', () => showResourceModal());
  container.querySelectorAll('.resource-item').forEach(el => {
    el.addEventListener('click', () => {
      const res = Store.getFromCollection(Store.KEYS.RESOURCES, el.dataset.id);
      if (res) showResourceModal(res);
    });
  });
}

export function showResourceModal(res = null) {
  const isEdit = !!res;
  const body = `
    <div class="form-group"><label class="form-label">Sarlavha</label>
      <input type="text" class="form-input" id="res-title" value="${res?.title || ''}" placeholder="Resurs nomi" /></div>
    <div class="form-group"><label class="form-label">Toifa</label>
      <select class="form-select" id="res-category">
        ${categories.map(c => `<option value="${c.id}" ${res?.category === c.id ? 'selected' : ''}>${c.label}</option>`).join('')}
      </select></div>
    <div class="form-group"><label class="form-label">Mazmun</label>
      <textarea class="form-textarea" id="res-content" rows="8" placeholder="Matn, eslatma, prompt...">${res?.content || ''}</textarea></div>
  `;
  const footer = `
    ${isEdit ? '<button class="btn btn-ghost" style="color:var(--danger);" id="res-delete">🗑 O\'chirish</button>' : ''}
    <button class="btn btn-ghost" id="res-cancel">Bekor qilish</button>
    <button class="btn btn-primary" id="res-save">${isEdit ? 'Saqlash' : 'Qo\'shish'}</button>
  `;
  const overlay = showModal({ title: isEdit ? '✏️ Tahrirlash' : '📚 Yangi resurs', body, footer, width: 560 });
  
  overlay.querySelector('#res-cancel').addEventListener('click', closeModal);
  overlay.querySelector('#res-save').addEventListener('click', () => {
    const title = overlay.querySelector('#res-title').value.trim();
    if (!title) { showToast({ type: 'warning', title: 'Sarlavha kiriting' }); return; }
    const data = {
      title, category: overlay.querySelector('#res-category').value,
      content: overlay.querySelector('#res-content').value,
    };
    if (isEdit) Store.updateInCollection(Store.KEYS.RESOURCES, res.id, data);
    else Store.addToCollection(Store.KEYS.RESOURCES, data);
    showToast({ type: 'success', title: isEdit ? 'Yangilandi!' : 'Qo\'shildi!' });
    closeModal();
    renderResources(document.getElementById('main-content'));
  });
  if (isEdit) {
    overlay.querySelector('#res-delete')?.addEventListener('click', async () => {
      if (await showConfirm({ title: "O'chirish", message: `"${res.title}" o'chirilsinmi?` })) {
        Store.removeFromCollection(Store.KEYS.RESOURCES, res.id);
        closeModal();
        renderResources(document.getElementById('main-content'));
      }
    });
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate()}.${d.getMonth()+1}.${d.getFullYear()}`;
}
