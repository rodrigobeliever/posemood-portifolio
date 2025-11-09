import { ImageManager } from '../components/admin/ImageManager.js';
import { CategoryManager } from '../components/admin/CategoryManager.js';
import { SuggestionViewer } from '../components/admin/SuggestionViewer.js';

const tabs = {
  images: { name: 'Gerenciar Imagens', component: ImageManager, icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />' },
  categories: { name: 'Gerenciar Categorias', component: CategoryManager, icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />' },
  suggestions: { name: 'Ver Sugestões', component: SuggestionViewer, icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />' },
};

let currentTab = 'images';

function render() {
  const adminContent = document.getElementById('admin-content');
  if (adminContent) {
    adminContent.innerHTML = tabs[currentTab].component();
  }
}

function handleTabClick(e) {
  const tabId = e.currentTarget.dataset.tab;
  if (tabId && tabId !== currentTab) {
    currentTab = tabId;
    document.querySelectorAll('[data-tab]').forEach(btn => btn.classList.remove('active'));
    e.currentTarget.classList.add('active');
    render();
  }
}

function initializeAdminPage() {
  render();
  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', handleTabClick);
  });
}

export function AdminPage() {
  setTimeout(initializeAdminPage, 0);

  return `
    <div class="container mx-auto px-4 py-12">
      <div class="text-center mb-12">
        <h1 class="text-4xl md:text-5xl font-bold mb-3">Painel de <span class="gradient-text">Administração</span></h1>
        <p class="text-lg text-gray-400">Gerencie o conteúdo do Pose Mood.</p>
      </div>

      <div class="bg-dark-card rounded-xl shadow-card p-4 sm:p-6 md:p-8">
        <div class="mb-8 border-b border-gray-700">
          <nav class="-mb-px flex flex-wrap gap-x-6 gap-y-2" aria-label="Tabs">
            ${Object.entries(tabs).map(([id, { name, icon }]) => `
              <button data-tab="${id}" class="category-btn whitespace-nowrap py-3 px-1 flex items-center space-x-2 ${id === currentTab ? 'active' : ''}">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">${icon}</svg>
                <span>${name}</span>
              </button>
            `).join('')}
          </nav>
        </div>

        <div id="admin-content">
          <!-- O conteúdo da aba será renderizado aqui -->
        </div>
      </div>
    </div>
    <div id="admin-modal-container"></div>
  `;
}
