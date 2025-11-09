import { supabase } from '../supabaseClient.js';
import { ImageCard } from '../components/ImageCard.js';
import { Modal } from '../components/Modal.js';

let currentCategory = 'all';
let searchQuery = '';
let allImages = [];
let allCategories = [];

async function fetchData() {
  const gallery = document.getElementById('gallery');
  if (gallery) gallery.innerHTML = SkeletonLoader(12);

  const [imagesRes, categoriesRes] = await Promise.all([
    supabase.from('images').select('*').order('created_at', { ascending: false }),
    supabase.from('categories').select('*').order('name')
  ]);

  if (imagesRes.error) {
    console.error('Error fetching images:', imagesRes.error);
    document.getElementById('gallery').innerHTML = `<p class="text-red-400">Erro ao carregar imagens.</p>`;
  } else {
    allImages = imagesRes.data;
  }

  if (categoriesRes.error) {
    console.error('Error fetching categories:', categoriesRes.error);
  } else {
    allCategories = categoriesRes.data;
  }

  renderCategories();
  renderGallery();
}

function renderCategories() {
  const categoriesContainer = document.getElementById('categories-grid');
  if (!categoriesContainer) return;
  
  const categoryButtons = allCategories.map(cat => `
    <button data-category="${cat.id}" class="category-btn">
      ${cat.name}
    </button>
  `).join('');

  categoriesContainer.innerHTML = `
    <button data-category="all" class="category-btn active">
      Todas
    </button>
    ${categoryButtons}
  `;
  
  const catBtns = document.querySelectorAll('.category-btn');
  catBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      catBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.dataset.category;
      renderGallery();
    });
  });
}

function renderGallery() {
  const gallery = document.getElementById('gallery');
  const noResults = document.getElementById('no-results');
  const imageCount = document.getElementById('image-count');
  
  if (!gallery || !noResults || !imageCount) return;

  let filteredImages = allImages;
  
  if (currentCategory !== 'all') {
    filteredImages = filteredImages.filter(img => img.category_id === currentCategory);
  }
  
  if (searchQuery) {
    const lowerCaseQuery = searchQuery.toLowerCase();
    filteredImages = filteredImages.filter(img => 
      img.title.toLowerCase().includes(lowerCaseQuery) ||
      img.prompt.toLowerCase().includes(lowerCaseQuery) ||
      (img.full_prompt && img.full_prompt.toLowerCase().includes(lowerCaseQuery)) ||
      img.description.toLowerCase().includes(lowerCaseQuery)
    );
  }
  
  if (filteredImages.length === 0) {
    gallery.innerHTML = '';
    gallery.classList.add('hidden');
    noResults.classList.remove('hidden');
    imageCount.textContent = '0 imagens';
    return;
  }
  
  gallery.classList.remove('hidden');
  noResults.classList.add('hidden');
  imageCount.textContent = `${filteredImages.length} ${filteredImages.length === 1 ? 'imagem' : 'imagens'}`;
  
  gallery.innerHTML = filteredImages.map(image => ImageCard(image)).join('');
  
  const imageCards = document.querySelectorAll('[data-image-id]');
  imageCards.forEach(card => {
    card.addEventListener('click', () => {
      const imageId = card.dataset.imageId;
      const image = allImages.find(img => img.id === imageId);
      if (image) {
          openModal(image);
      }
    });
  });
}

async function openModal(image) {
  const modalContainer = document.getElementById('image-modal');
  if (!modalContainer) return;

  // Increment click count
  const { error } = await supabase.rpc('increment_clicks', { image_id_to_update: image.id });
  if (error) console.error('Error incrementing clicks:', error);
  else {
    // Optimistically update UI
    const cardClickCount = document.querySelector(`[data-image-id="${image.id}"] .click-count`);
    if(cardClickCount) {
        const currentClicks = parseInt(cardClickCount.textContent.replace(/\./g, ''));
        cardClickCount.textContent = (currentClicks + 1).toLocaleString('pt-BR');
    }
    image.clicks++;
  }

  modalContainer.innerHTML = Modal(image);
  
  const modal = document.getElementById('modal');
  const closeBtn = document.getElementById('close-modal');
  const copyBtn = document.getElementById('copy-prompt');
  const copyLinkBtn = document.getElementById('copy-link');
  
  if (!modal || !closeBtn || !copyBtn || !copyLinkBtn) return;

  document.body.style.overflow = 'hidden';
  
  const closeModal = () => {
    modal.classList.add('opacity-0');
    modal.addEventListener('transitionend', () => {
      document.body.style.overflow = 'auto';
      modalContainer.innerHTML = '';
    }, { once: true });
  };
  
  // Animate modal in
  requestAnimationFrame(() => {
    modal.classList.remove('opacity-0');
    modal.classList.remove('scale-95');
  });

  closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  
  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(image.full_prompt);
    const originalHTML = copyBtn.innerHTML;
    copyBtn.innerHTML = `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>Copiado!`;
    setTimeout(() => { copyBtn.innerHTML = originalHTML; }, 2000);
  });
  
  copyLinkBtn.addEventListener('click', () => {
    const link = `${window.location.origin}/?image=${image.id}`;
    navigator.clipboard.writeText(link);
    const originalHTML = copyLinkBtn.innerHTML;
    copyLinkBtn.innerHTML = `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>Copiado!`;
    setTimeout(() => { copyLinkBtn.innerHTML = originalHTML; }, 2000);
  });
  
  const shareButtons = document.querySelectorAll('[data-share]');
  shareButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const platform = btn.dataset.share;
      const text = `Confira esta incrível imagem IA do Pose Mood: ${image.title}`;
      const url = `${window.location.origin}/?image=${image.id}`;
      
      let shareUrl = '';
      switch(platform) {
        case 'tiktok': alert('Compartilhamento direto no TikTok não é suportado. Copie o link e cole no seu vídeo!'); navigator.clipboard.writeText(url); return;
        case 'instagram': alert('Para compartilhar no Instagram, copie o link e cole em sua história ou bio!'); navigator.clipboard.writeText(url); return;
        case 'twitter': shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`; break;
        case 'threads': shareUrl = `https://threads.net/intent/post?text=${encodeURIComponent(text + ' ' + url)}`; break;
      }
      if (shareUrl) window.open(shareUrl, '_blank', 'width=600,height=400');
    });
  });
}

function initializeHomePage() {
  fetchData();
  
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        searchQuery = e.target.value.toLowerCase();
        renderGallery();
      }, 300);
    });
  }
}

function SkeletonLoader(count) {
  return Array(count).fill(0).map(() => `
    <div class="masonry-item animate-pulse">
      <div class="card">
        <div class="w-full bg-gray-700" style="height: 300px;"></div>
        <div class="p-4 space-y-3">
          <div class="h-4 bg-gray-700 rounded w-3/4"></div>
          <div class="h-3 bg-gray-700 rounded w-full"></div>
          <div class="h-3 bg-gray-700 rounded w-5/6"></div>
          <div class="h-3 bg-gray-700 rounded w-1/2 pt-2"></div>
        </div>
      </div>
    </div>
  `).join('');
}


export function HomePage() {
  setTimeout(initializeHomePage, 0);
  
  return `
    <div class="w-full">
      <section class="text-center py-20 md:py-28">
        <div class="container mx-auto px-4">
          <h1 class="text-4xl md:text-6xl font-bold mb-4">Galeria <span class="gradient-text">Pose Mood</span></h1>
          <p class="text-xl text-gray-300">Explore prompts e inspire-se com criações de IA.</p>
        </div>
      </section>

      <section class="container mx-auto px-4 sticky top-[73px] z-30 bg-dark py-4 mb-8 border-b border-gray-800">
        <div class="max-w-4xl mx-auto">
          <div class="relative mb-6">
            <input type="text" id="search-input" placeholder="Pesquisar por prompts, estilos, etc..." class="input-field pl-12 pr-4 py-3"/>
            <svg class="w-6 h-6 text-gray-400 absolute left-4 top-1/2 transform -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
          <div class="flex flex-wrap items-center justify-center gap-x-6 gap-y-3" id="categories-grid">
            <div class="flex space-x-6 animate-pulse">
              <div class="h-4 bg-gray-700 rounded w-20"></div>
              <div class="h-4 bg-gray-700 rounded w-24"></div>
              <div class="h-4 bg-gray-700 rounded w-28"></div>
              <div class="h-4 bg-gray-700 rounded w-24"></div>
            </div>
          </div>
        </div>
      </section>

      <section class="container mx-auto px-4 py-4">
        <div class="flex justify-between items-center mb-8">
          <h2 class="text-3xl font-bold">Imagens</h2>
          <div class="text-gray-400" id="image-count"></div>
        </div>
        <div class="masonry-grid" id="gallery"></div>
        <div id="no-results" class="hidden text-center py-20">
          <svg class="w-20 h-20 text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          <h3 class="text-2xl font-bold text-gray-400 mb-2">Nenhum resultado encontrado</h3>
          <p class="text-gray-500">Tente outra palavra-chave ou categoria</p>
        </div>
      </section>

      <div id="image-modal"></div>
    </div>
  `;
}
