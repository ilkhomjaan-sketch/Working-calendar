// =============================================
// PAGE 7: ARXIV (Achievement Archive)
// =============================================

import { Store } from '../store.js';
import { showModal, closeModal, showToast, showConfirm } from '../components/modal.js';

let searchQuery = '';

export function renderArchive(container) {
  let items = Store.getCollection(Store.KEYS.ARCHIVE);
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    items = items.filter(item =>
      item.title?.toLowerCase().includes(q) ||
      item.problem?.toLowerCase().includes(q) ||
      item.solution?.toLowerCase().includes(q)
    );
  }
  items.sort((a, b) => new Date(b.completedAt || b.createdAt) - new Date(a.completedAt || a.createdAt));

  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-area">
        <h1 class="page-title">🏆 Tugatilgan Ishlar Arxivi</h1>
        <p class="page-subtitle">Muvaffaqiyatlaringizni saqlang va kelajakda foydalaning</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" id="add-archive-btn">+ Yangi yozuv</button>
      </div>
    </div>
    <div class="search-box" style="margin-bottom: var(--space-xl); max-width: 500px;">
      <span class="search-box-icon">🔍</span>
      <input type="text" id="archive-search" value="${searchQuery}" placeholder="Arxivda qidirish..." />
    </div>
    <div id="archive-list">
      ${items.length > 0 ? items.map(item => `
        <div class="glass-card archive-item" data-id="${item.id}" style="margin-bottom: var(--space-md); cursor: pointer;">
          <h3 style="font-weight: 700; margin-bottom: var(--space-sm);">🏆 ${item.title}</h3>
          <div class="text-xs text-secondary mb-md">${formatDateFull(item.completedAt || item.createdAt)}</div>
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-md);">
            <div style="padding: var(--space-sm); background: rgba(255,82,82,0.06); border-radius: var(--radius-sm);">
              <div class="text-xs font-bold" style="color: var(--danger); margin-bottom: 4px;">❓ Muammo</div>
              <div class="text-xs text-secondary">${(item.problem || '-').substring(0, 150)}</div>
            </div>
            <div style="padding: var(--space-sm); background: rgba(64,196,255,0.06); border-radius: var(--radius-sm);">
              <div class="text-xs font-bold" style="color: var(--info); margin-bottom: 4px;">💡 Yechim</div>
              <div class="text-xs text-secondary">${(item.solution || '-').substring(0, 150)}</div>
            </div>
            <div style="padding: var(--space-sm); background: rgba(0,230,118,0.06); border-radius: var(--radius-sm);">
              <div class="text-xs font-bold" style="color: var(--success); margin-bottom: 4px;">📈 Foyda</div>
              <div class="text-xs text-secondary">${(item.benefit || '-').substring(0, 150)}</div>
            </div>
          </div>
        </div>
      `).join('') : `
        <div class="empty-state">
          <div class="empty-state-icon">🏆</div>
          <div class="empty-state-title">Arxiv bo'sh</div>
          <div class="empty-state-text">Muvaffaqiyatlaringizni saqlang!</div>
        </div>
      `}
    </div>
  `;

  container.querySelector('#add-archive-btn').addEventListener('click', () => showArchiveModal());
  container.querySelector('#archive-search').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderArchive(container);
  });
  container.querySelectorAll('.archive-item').forEach(el => {
    el.addEventListener('click', () => {
      const data = Store.getFromCollection(Store.KEYS.ARCHIVE, el.dataset.id);
      if (data) showArchiveModal(data);
    });
  });
}

function showArchiveModal(item = null) {
  const isEdit = !!item;
  const body = `
    <div class="form-group"><label class="form-label">Nomi</label>
      <input type="text" class="form-input" id="archive-title" value="${item?.title || ''}" placeholder="Sarlavha" /></div>
    <div class="form-group"><label class="form-label">❓ Muammo</label>
      <textarea class="form-textarea" id="archive-problem">${item?.problem || ''}</textarea></div>
    <div class="form-group"><label class="form-label">💡 Yechim</label>
      <textarea class="form-textarea" id="archive-solution">${item?.solution || ''}</textarea></div>
    <div class="form-group"><label class="form-label">📈 Foyda</label>
      <textarea class="form-textarea" id="archive-benefit">${item?.benefit || ''}</textarea></div>
    <div class="form-group"><label class="form-label">Sana</label>
      <input type="date" class="form-input" id="archive-date" value="${item?.completedAt ? item.completedAt.split('T')[0] : new Date().toISOString().split('T')[0]}" /></div>
  `;
  const footer = `
    ${isEdit ? '<button class="btn btn-ghost" style="color:var(--danger);" id="archive-delete">🗑 O\'chirish</button>' : ''}
    <button class="btn btn-ghost" id="archive-cancel">Bekor qilish</button>
    <button class="btn btn-primary" id="archive-save">${isEdit ? 'Saqlash' : 'Qo\'shish'}</button>
  `;
  const overlay = showModal({ title: isEdit ? '✏️ Tahrirlash' : '🏆 Yangi yozuv', body, footer, width: 540 });

  overlay.querySelector('#archive-cancel').addEventListener('click', closeModal);
  overlay.querySelector('#archive-save').addEventListener('click', () => {
    const title = overlay.querySelector('#archive-title').value.trim();
    if (!title) { showToast({ type: 'warning', title: 'Sarlavha kiriting' }); return; }
    const data = {
      title, problem: overlay.querySelector('#archive-problem').value,
      solution: overlay.querySelector('#archive-solution').value,
      benefit: overlay.querySelector('#archive-benefit').value,
      completedAt: overlay.querySelector('#archive-date').value + 'T00:00:00.000Z',
    };
    if (isEdit) { Store.updateInCollection(Store.KEYS.ARCHIVE, item.id, data); }
    else { Store.addToCollection(Store.KEYS.ARCHIVE, data); }
    showToast({ type: 'success', title: isEdit ? 'Yangilandi!' : 'Qo\'shildi!' });
    closeModal();
    renderArchive(document.getElementById('main-content'));
  });

  if (isEdit) {
    overlay.querySelector('#archive-delete')?.addEventListener('click', async () => {
      if (await showConfirm({ title: "O'chirish", message: `"${item.title}" o'chirilsinmi?` })) {
        Store.removeFromCollection(Store.KEYS.ARCHIVE, item.id);
        closeModal();
        renderArchive(document.getElementById('main-content'));
      }
    });
  }
}

function formatDateFull(dateStr) {
  if (!dateStr) return '';
  const months = ['Yan','Fev','Mar','Apr','May','Iyn','Iyl','Avg','Sen','Okt','Noy','Dek'];
  const d = new Date(dateStr);
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}
