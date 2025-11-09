import { Header } from './components/Header.js';
import { Footer } from './components/Footer.js';
import { supabase, checkIsAdmin } from './supabaseClient.js';
import { router } from './router.js';

export let userProfile = {
  user: null,
  isAdmin: false,
};

function renderAppLayout() {
  const app = document.getElementById('app');
  if (app.innerHTML === '') {
    app.innerHTML = `
      <div id="loading-overlay" class="fixed inset-0 bg-dark z-[9999] flex items-center justify-center transition-opacity duration-500">
        <div class="w-16 h-16 border-4 border-t-transparent border-neon-blue rounded-full animate-spin"></div>
      </div>
      <div class="min-h-screen flex flex-col">
        <div id="header-container"></div>
        <main id="main-content" class="flex-grow">
          <!-- O conteúdo será injetado aqui pelo router -->
        </main>
        ${Footer()}
      </div>
    `;
  }
}

function renderHeader() {
  const headerContainer = document.getElementById('header-container');
  if (headerContainer) {
    headerContainer.innerHTML = Header(userProfile);
    attachHeaderListeners();
  }
}

function attachHeaderListeners() {
  const logoutButton = document.querySelector('[data-action="logout"]');
  if (logoutButton) {
    logoutButton.addEventListener('click', async (e) => {
      e.preventDefault();
      await supabase.auth.signOut();
      // onAuthStateChange will handle the rest
    });
  }

  const userMenuButton = document.getElementById('user-menu-button');
  const userMenuDropdown = document.getElementById('user-menu-dropdown');

  if (userMenuButton && userMenuDropdown) {
    userMenuButton.addEventListener('click', (e) => {
      e.stopPropagation();
      userMenuDropdown.classList.toggle('hidden');
    });
  }
  
  document.addEventListener('click', (e) => {
    if (userMenuDropdown && !userMenuDropdown.classList.contains('hidden')) {
      if (!userMenuButton.contains(e.target) && !userMenuDropdown.contains(e.target)) {
        userMenuDropdown.classList.add('hidden');
      }
    }
  });
}

async function updateUserProfile(session) {
  if (session?.user) {
    userProfile.user = session.user;
    userProfile.isAdmin = await checkIsAdmin();
  } else {
    userProfile.user = null;
    userProfile.isAdmin = false;
  }
}

async function handleInitialAuth() {
  const { data: { session } } = await supabase.auth.getSession();
  await updateUserProfile(session);
  renderHeader();
  router.init();
  
  const loadingOverlay = document.getElementById('loading-overlay');
  if(loadingOverlay) {
    loadingOverlay.style.opacity = '0';
    setTimeout(() => loadingOverlay.remove(), 500);
  }
}

export function initializeApp() {
  renderAppLayout();
  
  handleInitialAuth();

  supabase.auth.onAuthStateChange(async (event, session) => {
    const wasLoggedIn = !!userProfile.user;
    const wasAdmin = userProfile.isAdmin;

    await updateUserProfile(session);

    const isLoggedIn = !!userProfile.user;
    const isAdmin = userProfile.isAdmin;

    renderHeader();
    
    if (event === 'SIGNED_IN' && window.location.pathname === '/login') {
      router.navigate('/');
    }
    
    if (event === 'SIGNED_OUT') {
      router.navigate(window.location.pathname);
    }
    
    if(wasLoggedIn !== isLoggedIn || wasAdmin !== isAdmin) {
      router.navigate(window.location.pathname, false);
    }
  });
}
