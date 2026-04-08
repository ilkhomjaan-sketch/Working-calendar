// =============================================
// PAGE 4: KONTENT KALENDAR (Content Calendar)
// =============================================

import { Store } from '../store.js';
import { showModal, closeModal, showToast, showConfirm } from '../components/modal.js';

const platforms = [
  { id: 'instagram', label: 'Instagram', icon: '📸', color: 'accent' },
  { id: 'youtube', label: 'YouTube', icon: '▶️', color: 'danger' },
  { id: 'telegram', label: 'Telegram', icon: '✈️', color: 'info' },
  { id: 'linkedin', label: 'LinkedIn', icon: '💼', color: 'primary' },
];

const statuses = [
  { id: 'planned', label: 'Rejalashtirilgan', color: 'warning' },
  { id: 'preparing', label: 'Tayyorlanmoqda', color: 'info' },
  { id: 'published', label: 'Joylashtirildi', color: 'success' },
];

export function renderContent(container) {
  const plans = Store.getCollection(Store.KEYS.CONTENT_PLANS);

  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-area">
        <h1 class="page-title">📱 Kontent Kalendar</h1>
        <p class="page-subtitle">Ijtimoiy tarmoqlar uchun kontent rejangiz</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost" id="ai-content-btn">🤖 AI G'oyalar</button>
        <button class="btn btn-primary" id="add-content-btn">
          <span>+</span> Yangi kontent
        </button>
      </div>
    </div>

    <!-- Stats -->
    <div class="grid-4" style="margin-bottom: var(--space-2xl);">
      ${platforms.map(p => {
        const count = plans.filter(pl => pl.platform === p.id).length;
        return `
          <div class="stat-card ${p.color}">
            <div class="stat-card-icon ${p.color}">${p.icon}</div>
            <div class="stat-card-value">${count}</div>
            <div class="stat-card-label">${p.label}</div>
          </div>
        `;
      }).join('')}
    </div>

    <!-- Content List -->
    <div id="content-list">
      ${plans.length > 0 ? plans.sort((a, b) => new Date(a.date) - new Date(b.date)).map(plan => {
        const platform = platforms.find(p => p.id === plan.platform) || platforms[0];
        const status = statuses.find(s => s.id === plan.status) || statuses[0];
        
        return `
          <div class="glass-card content-card" data-id="${plan.id}" style="margin-bottom: var(--space-md); cursor: pointer;">
            <div style="display: flex; align-items: center; gap: var(--space-lg); flex-wrap: wrap;">
              <div style="display: flex; align-items: center; gap: var(--space-sm); min-width: 130px;">
                <span style="font-size: 1.5rem;">${platform.icon}</span>
                <div>
                  <div class="font-bold text-sm">${platform.label}</div>
                  <div class="text-xs text-secondary">${plan.date ? formatDateUz(plan.date) : "Sana yo'q"}</div>
                </div>
              </div>
              <div style="flex: 1; min-width: 200px;">
                <div class="font-bold" style="margin-bottom: 2px;">${plan.topic || "Mavzu yo'q"}</div>
                ${plan.script ? `<div class="text-xs text-secondary">${plan.script.substring(0, 120)}...</div>` : ''}
              </div>
              <div style="display: flex; align-items: center; gap: var(--space-sm);">
                <button class="btn btn-primary btn-xs view-scenario" data-id="${plan.id}" style="padding: 6px 14px; font-size: 11px; font-weight: 800; background: linear-gradient(135deg, #6366f1, #8b5cf6); border: none; box-shadow: 0 4px 12px rgba(99, 102, 241, 0.4); border-radius: 8px; color: white; display: flex; align-items: center; gap: 4px; pointer-events: auto; position: relative; z-index: 10;">
                  <span>📄</span> Ssenariy
                </button>
                <span class="badge badge-${status.color}">${status.label}</span>
              </div>
            </div>
          </div>
        `;
      }).join('') : `
        <div class="empty-state">
          <div class="empty-state-icon">📱</div>
          <div class="empty-state-title">Kontent rejasi yo'q</div>
          <div class="empty-state-text">Ijtimoiy tarmoqlar uchun kontent rejangizni shu yerda boshqaring</div>
          <button class="btn btn-primary" id="empty-add-content">+ Yangi kontent</button>
        </div>
      `}
    </div>
  `;

  // Bind events
  container.querySelector('#add-content-btn').addEventListener('click', () => showContentModal());
  
  const emptyBtn = container.querySelector('#empty-add-content');
  if (emptyBtn) emptyBtn.addEventListener('click', () => showContentModal());

  container.querySelectorAll('.content-card').forEach(card => {
    card.addEventListener('click', (e) => {
      // Prevent opening edit modal if clicking scenario button
      if (e.target.closest('.view-scenario')) {
        e.stopPropagation();
        const plan = Store.getFromCollection(Store.KEYS.CONTENT_PLANS, e.target.closest('.view-scenario').dataset.id);
        if (plan) showScenarioReader(plan);
        return;
      }
      
      const plan = Store.getFromCollection(Store.KEYS.CONTENT_PLANS, card.dataset.id);
      if (plan) showContentModal(plan);
    });
  });

  // AI Content Ideas
  container.querySelector('#ai-content-btn').addEventListener('click', () => showAIContentModal());
}

export function showContentModal(plan = null) {
  const isEdit = !!plan;

  const body = `
    <div class="grid-2">
      <div class="form-group">
        <label class="form-label">Platforma</label>
        <select class="form-select" id="content-platform">
          ${platforms.map(p => `<option value="${p.id}" ${plan?.platform === p.id ? 'selected' : ''}>${p.icon} ${p.label}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Sana</label>
        <input type="date" class="form-input" id="content-date" value="${plan?.date || ''}" />
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">Mavzu</label>
      <input type="text" class="form-input" id="content-topic" value="${plan?.topic || ''}" placeholder="Masalan: Tashqi mebellar haqida infografika" />
    </div>
    <div class="form-group">
      <label class="form-label">Ssenariy / Matn</label>
      <textarea class="form-textarea" id="content-script" rows="5" placeholder="Post matni yoki video ssenariysi...">${plan?.script || ''}</textarea>
    </div>
    <div class="form-group">
      <label class="form-label">Media (rasm/video havolasi)</label>
      <input type="text" class="form-input" id="content-media" value="${plan?.media || ''}" placeholder="Rasm yoki video havola" />
    </div>
    <div class="grid-2">
      <div class="form-group">
        <label class="form-label">Holat</label>
        <select class="form-select" id="content-status">
          ${statuses.map(s => `<option value="${s.id}" ${plan?.status === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Tayyorgarlik eslatmasi</label>
        <input type="text" class="form-input" id="content-notes" value="${plan?.notes || ''}" placeholder="Kerakli materiallar..." />
      </div>
    </div>
  `;

  const footer = `
    ${isEdit ? '<button class="btn btn-ghost" style="color: var(--danger);" id="content-delete">🗑 O\'chirish</button>' : ''}
    <button class="btn btn-ghost" id="content-cancel">Bekor qilish</button>
    <button class="btn btn-primary" id="content-save">${isEdit ? 'Saqlash' : 'Qo\'shish'}</button>
  `;

  const overlay = showModal({
    title: isEdit ? '✏️ Kontent rejasini tahrirlash' : '📱 Yangi kontent rejasi',
    body,
    footer,
    width: 580
  });

  overlay.querySelector('#content-cancel').addEventListener('click', closeModal);

  overlay.querySelector('#content-save').addEventListener('click', () => {
    const topic = overlay.querySelector('#content-topic').value.trim();
    if (!topic) {
      showToast({ type: 'warning', title: 'Mavzuni kiriting' });
      return;
    }

    const data = {
      platform: overlay.querySelector('#content-platform').value,
      date: overlay.querySelector('#content-date').value,
      topic,
      script: overlay.querySelector('#content-script').value,
      media: overlay.querySelector('#content-media').value,
      status: overlay.querySelector('#content-status').value,
      notes: overlay.querySelector('#content-notes').value,
    };

    if (isEdit) {
      Store.updateInCollection(Store.KEYS.CONTENT_PLANS, plan.id, data);
      showToast({ type: 'success', title: 'Kontent rejasi yangilandi!' });
    } else {
      Store.addToCollection(Store.KEYS.CONTENT_PLANS, data);
      showToast({ type: 'success', title: 'Yangi kontent rejasi qo\'shildi!' });
    }

    closeModal();
    renderContent(document.getElementById('main-content'));
  });

  if (isEdit) {
    overlay.querySelector('#content-delete').addEventListener('click', async () => {
      const yes = await showConfirm({
        title: "O'chirish",
        message: `"${plan.topic}" kontentni o'chirmoqchimisiz?`
      });
      if (yes) {
        Store.removeFromCollection(Store.KEYS.CONTENT_PLANS, plan.id);
        showToast({ type: 'info', title: "Kontent o'chirildi" });
        renderContent(document.getElementById('main-content'));
      }
    });
  }
}

async function showAIContentModal() {
  const body = `
    <div class="form-group">
      <label class="form-label">Platforma</label>
      <select class="form-select" id="ai-platform">
        ${platforms.map(p => `<option value="${p.label}">${p.icon} ${p.label}</option>`).join('')}
      </select>
    </div>
    <div class="form-group">
      <label class="form-label">Mavzu / Soha</label>
      <input type="text" class="form-input" id="ai-topic" placeholder="Masalan: Mebel savdosi, uy dizayni" />
    </div>
    <div class="form-group">
      <label class="form-label">Maqsadli auditoriya</label>
      <input type="text" class="form-input" id="ai-audience" placeholder="Masalan: 25-40 yoshdagi uy egalari" />
    </div>
    <div id="ai-results" style="display: none; margin-top: var(--space-lg);">
      <div class="form-label" style="margin-bottom: var(--space-sm);">AI natijalari:</div>
      <div id="ai-results-text" style="background: var(--surface); border-radius: var(--radius-md); padding: var(--space-md); font-size: var(--font-sm); line-height: 1.8; white-space: pre-wrap; max-height: 300px; overflow-y: auto; color: var(--text-secondary);"></div>
    </div>
  `;

  const footer = `
    <button class="btn btn-ghost" id="ai-content-cancel">Yopish</button>
    <button class="btn btn-primary" id="ai-content-generate">🤖 G'oyalar generatsiya qilish</button>
  `;

  const overlay = showModal({
    title: '🤖 AI Kontent G\'oyalari',
    body,
    footer,
    width: 600
  });

  overlay.querySelector('#ai-content-cancel').addEventListener('click', closeModal);

  overlay.querySelector('#ai-content-generate').addEventListener('click', async () => {
    const platform = overlay.querySelector('#ai-platform').value;
    const topic = overlay.querySelector('#ai-topic').value;
    const audience = overlay.querySelector('#ai-audience').value;

    const btn = overlay.querySelector('#ai-content-generate');
    btn.disabled = true;
    btn.textContent = '⏳ Generatsiya qilinmoqda...';

    try {
      const res = await fetch('/api/gemini/content-ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform, topic, audience })
      });
      const data = await res.json();

      if (data.success) {
        const results = overlay.querySelector('#ai-results');
        results.style.display = 'block';
        overlay.querySelector('#ai-results-text').textContent = data.ideas;
      } else {
        showToast({ type: 'error', title: 'Xatolik', text: data.error });
      }
    } catch (err) {
      showToast({ type: 'error', title: 'Server bilan bog\'lanishda xatolik' });
    }

    btn.disabled = false;
    btn.textContent = '🤖 G\'oyalar generatsiya qilish';
  });
}

function formatDateUz(dateStr) {
  const months = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
  const d = new Date(dateStr);
  return `${d.getDate()} ${months[d.getMonth()]}`;
}

export function showScenarioReader(plan) {
  if (!plan.script || plan.script.trim() === "") {
    showToast({ type: 'info', title: 'Ssenariy hali yo\'q', text: 'Ssenariy qo\'shish uchun tahrirlash oynasini oching.' });
    showContentModal(plan);
    return;
  }

  const body = `
    <div style="padding: var(--space-xl); position: relative;">
      <div style="background: rgba(255, 255, 255, 0.03); border-radius: 24px; padding: var(--space-2xl); border: 1px solid var(--white-10); backdrop-filter: blur(20px); box-shadow: inset 0 0 40px rgba(255,255,255,0.02);">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: var(--space-xl); border-bottom: 2px solid rgba(99, 102, 241, 0.5); padding-bottom: var(--space-md);">
          <div>
            <div style="text-transform: uppercase; font-size: 11px; font-weight: 800; color: #8b5cf6; letter-spacing: 2px; margin-bottom: 8px;">Ssenariy / Matn</div>
            <h2 style="font-size: 24px; font-weight: 800; color: #fff; margin: 0;">${plan.platform === 'instagram' ? '📸' : plan.platform === 'youtube' ? '▶️' : '📱'} ${plan.topic}</h2>
          </div>
          <div style="display: flex; align-items: center; gap: 15px;">
            <div style="display: flex; align-items: center; background: rgba(0,0,0,0.2); border-radius: 8px; padding: 4px; border: 1px solid var(--white-10);">
              <button class="btn btn-ghost btn-xs" id="decrease-font" style="padding: 2px 10px; font-size: 14px; font-weight: bold; border-radius: 6px; color: #9ca3af;">A-</button>
              <div style="width: 1px; height: 16px; background: var(--white-10); margin: 0 4px;"></div>
              <button class="btn btn-ghost btn-xs" id="increase-font" style="padding: 2px 10px; font-size: 16px; font-weight: bold; border-radius: 6px; color: #f3f4f6;">A+</button>
            </div>
            <div class="text-xs" style="color: rgba(255,255,255,0.5);">${plan.date ? formatDateUz(plan.date) : "Sana yo'q"}</div>
          </div>
        </div>
        <div id="scenario-text-content" style="font-size: 18px; line-height: 1.8; color: #f3f4f6; white-space: pre-wrap; font-family: 'Inter', sans-serif; letter-spacing: 0.3px; transition: font-size 0.2s ease;">${plan.script}</div>
      </div>
    </div>
  `;

  const footer = `
    <div style="display: flex; gap: var(--space-md); width: 100%; justify-content: flex-end;">
      <button class="btn btn-ghost" id="scenario-copy" style="border: 1px solid var(--white-10);">📋 Nusxa olish</button>
      <button class="btn btn-primary" id="scenario-close" style="padding: 0 40px;">Yopish</button>
    </div>
  `;

  const overlay = showModal({
    title: '📄 Fokus Rejimi',
    body,
    footer,
    width: 900
  });

  overlay.querySelector('#scenario-close').addEventListener('click', closeModal);
  overlay.querySelector('#scenario-copy').addEventListener('click', () => {
    navigator.clipboard.writeText(plan.script || "").then(() => {
      const btn = overlay.querySelector('#scenario-copy');
      btn.textContent = "✅ Nusxa olindi";
      btn.style.color = "#10b981";
      btn.style.borderColor = "#10b981";
      setTimeout(() => {
        btn.textContent = "📋 Nusxa olish";
        btn.style.color = "";
        btn.style.borderColor = "var(--white-10)";
      }, 2000);
    });
  });

  let currentFontSize = 18;
  const textContent = overlay.querySelector('#scenario-text-content');

  overlay.querySelector('#increase-font').addEventListener('click', () => {
    if (currentFontSize < 48) {
      currentFontSize += 2;
      textContent.style.fontSize = `${currentFontSize}px`;
    }
  });

  overlay.querySelector('#decrease-font').addEventListener('click', () => {
    if (currentFontSize > 12) {
      currentFontSize -= 2;
      textContent.style.fontSize = `${currentFontSize}px`;
    }
  });
}
