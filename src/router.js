// =============================================
// ROUTER — Simple SPA Router
// =============================================

const routes = {};
let currentPage = null;

export const Router = {
  register(path, renderFn) {
    routes[path] = renderFn;
  },

  navigate(path) {
    if (currentPage === path) return;
    
    const renderFn = routes[path];
    if (!renderFn) {
      console.warn(`Route not found: ${path}`);
      return;
    }

    currentPage = path;
    window.location.hash = path;

    // Update sidebar active state
    document.querySelectorAll('.sidebar-item').forEach(item => {
      item.classList.toggle('active', item.dataset.page === path);
    });

    // Render page
    const mainContent = document.getElementById('main-content');
    mainContent.innerHTML = '';
    mainContent.style.opacity = '0';
    
    renderFn(mainContent);

    // Fade in animation
    requestAnimationFrame(() => {
      mainContent.style.transition = 'opacity 0.3s ease';
      mainContent.style.opacity = '1';
    });
  },

  getCurrentPage() {
    return currentPage;
  },

  init(defaultPage) {
    // Handle hash changes
    window.addEventListener('hashchange', () => {
      const hash = window.location.hash.slice(1) || defaultPage;
      this.navigate(hash);
    });

    // Initial route
    const initialHash = window.location.hash.slice(1) || defaultPage;
    this.navigate(initialHash);
  }
};
