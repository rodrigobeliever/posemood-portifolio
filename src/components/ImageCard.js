export function ImageCard(image) {
  // Use image_url from Supabase, fallback for safety
  const imageUrl = image.image_url || image.imageUrl;

  return `
    <div class="masonry-item">
      <div class="card cursor-pointer group" data-image-id="${image.id}">
        <div class="relative overflow-hidden">
          <img 
            src="${imageUrl}" 
            alt="${image.title}"
            class="w-full h-auto object-cover transform group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
          <div class="absolute inset-0 bg-gradient-to-t from-dark/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          
          <div class="absolute bottom-0 left-0 right-0 p-4 transform translate-y-full group-hover:translate-y-0 transition-transform duration-300">
            <div class="w-full btn-primary flex items-center justify-center space-x-2 text-sm">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              <span>Ver Detalhes</span>
            </div>
          </div>
        </div>
        
        <div class="p-4">
          <h3 class="font-semibold text-light-gray mb-2 line-clamp-2">${image.title}</h3>
          <p class="text-sm text-gray-400 mb-3 line-clamp-2">${image.description}</p>
          
          <div class="flex items-center justify-between text-xs text-gray-500">
            <span class="flex items-center space-x-1">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
              </svg>
              <span class="click-count">${(image.clicks || 0).toLocaleString('pt-BR')} cliques</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  `;
}
