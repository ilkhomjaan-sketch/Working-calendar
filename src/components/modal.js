// =============================================
// MODAL Component — Reusable Modal Dialog
// =============================================

export function showModal({ title, body, footer, width }) {
  // Remove existing
  closeModal();

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'modal-overlay';

  overlay.innerHTML = `
    <div class="modal" style="${width ? `max-width: ${width}px` : ''}">
      <div class="modal-header">
        <h3 class="modal-title">${title}</h3>
        <button class="modal-close" id="modal-close-btn">&times;</button>
      </div>
      <div class="modal-body">${body}</div>
      ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
    </div>
  `;

  document.body.appendChild(overlay);

  // Close handlers
  overlay.querySelector('#modal-close-btn').addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', handleEscape);

  return overlay;
}

function handleEscape(e) {
  if (e.key === 'Escape') closeModal();
}

export function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  if (overlay) {
    overlay.style.opacity = '0';
    setTimeout(() => overlay.remove(), 150);
  }
  document.removeEventListener('keydown', handleEscape);
}

// --- Toast Notifications ---
let toastContainer = null;

export function showToast({ type = 'info', title, text, duration = 4000 }) {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);
  }

  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type]}</span>
    <div class="toast-content">
      <div class="toast-title">${title}</div>
      ${text ? `<div class="toast-text">${text}</div>` : ''}
    </div>
    <button class="toast-close">&times;</button>
  `;

  toastContainer.appendChild(toast);

  toast.querySelector('.toast-close').addEventListener('click', () => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100px)';
    setTimeout(() => toast.remove(), 200);
  });

  if (duration > 0) {
    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100px)';
        setTimeout(() => toast.remove(), 200);
      }
    }, duration);
  }
}

// --- Confirm Dialog ---
export function showConfirm({ title, message, confirmText = 'Ha', cancelText = "Yo'q" }) {
  return new Promise(resolve => {
    const body = `<p style="color: var(--text-secondary); font-size: var(--font-sm);">${message}</p>`;
    const footer = `
      <button class="btn btn-ghost" id="confirm-cancel">${cancelText}</button>
      <button class="btn btn-primary" id="confirm-ok">${confirmText}</button>
    `;

    const overlay = showModal({ title, body, footer, width: 420 });

    overlay.querySelector('#confirm-cancel').addEventListener('click', () => {
      closeModal();
      resolve(false);
    });

    overlay.querySelector('#confirm-ok').addEventListener('click', () => {
      closeModal();
      resolve(true);
    });
  });
}
