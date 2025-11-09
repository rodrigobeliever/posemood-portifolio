import { supabase } from '../../supabaseClient.js';

let images = [];
let categories = [];
let formModal = null;

async function fetchData() {
  const [imagesRes, categoriesRes] = await Promise.all([
    supabase.from('images').select('*, categories(name)').order('created_at', { ascending: false }),
    supabase.from('categories').select('id, name').order('name')
  ]);

  if (imagesRes.error) console.error('Error fetching images:', imagesRes.error);
  else images = imagesRes.data;

  if (categoriesRes.error) console.error('Error fetching categories:', categoriesRes.error);
  else categories = categoriesRes.data;

  renderTable();
}

function renderTable() {
  const container = document.getElementById('image-manager-container');
  if (!container) return;

  container.innerHTML = `
    <div class="flex justify-between items-center mb-6">
      <h3 class="text-2xl font-bold text-light-gray">Imagens (${images.length})</h3>
      <button id="add-new-image" class="btn-primary text-sm flex items-center space-x-2">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
        <span>Adicionar Nova</span>
      </button>
    </div>
    <div class="overflow-x-auto bg-dark-lighter rounded-lg">
      <table class="min-w-full text-sm text-left text-gray-400">
        <thead class="text-xs text-gray-300 uppercase bg-gray-700/50">
          <tr>
            <th scope="col" class="px-6 py-3">Imagem</th>
            <th scope="col" class="px-6 py-3">Título</th>
            <th scope="col" class="px-6 py-3">Categoria</th>
            <th scope="col" class="px-6 py-3 text-right">Ações</th>
          </tr>
        </thead>
        <tbody>
          ${images.map(image => `
            <tr class="border-b border-gray-700 hover:bg-gray-800/50">
              <td class="px-6 py-4">
                <img src="${image.image_url}" alt="${image.title}" class="w-16 h-16 object-cover rounded-md"/>
              </td>
              <th scope="row" class="px-6 py-4 font-medium text-light-gray whitespace-nowrap">${image.title}</th>
              <td class="px-6 py-4">${image.categories?.name || 'N/A'}</td>
              <td class="px-6 py-4 text-right space-x-2">
                <button data-action="edit" data-id="${image.id}" class="font-medium text-neon-blue hover:underline">Editar</button>
                <button data-action="delete" data-id="${image.id}" class="font-medium text-red-500 hover:underline">Deletar</button>
              </td>
            </tr>
          `).join('') || `<tr><td colspan="4" class="text-center py-8">Nenhuma imagem encontrada.</td></tr>`}
        </tbody>
      </table>
    </div>
  `;
  attachListeners();
}

function openFormModal(image = null) {
  const modalContainer = document.getElementById('admin-modal-container');
  if (!modalContainer) return;

  const isEditing = image !== null;
  
  modalContainer.innerHTML = `
    <div id="image-form-modal" class="fixed inset-0 z-[60] bg-dark/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div class="bg-dark-card rounded-xl shadow-lg w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div class="flex items-center justify-between p-6 border-b border-gray-700">
          <h4 class="text-xl font-bold text-light-gray">${isEditing ? 'Editar Imagem' : 'Adicionar Nova Imagem'}</h4>
          <button id="close-form-modal" class="text-gray-400 hover:text-white">&times;</button>
        </div>
        <form id="image-form" class="p-6 space-y-4 overflow-y-auto">
          <input type="hidden" name="id" value="${image?.id || ''}">
          <div>
            <label for="title" class="block mb-2 text-sm font-medium text-gray-300">Título</label>
            <input type="text" name="title" class="input-field" value="${image?.title || ''}" required>
          </div>
          <div>
            <label for="image_url" class="block mb-2 text-sm font-medium text-gray-300">URL da Imagem</label>
            <input type="url" name="image_url" class="input-field" value="${image?.image_url || ''}" required>
          </div>
          <div>
            <label for="category_id" class="block mb-2 text-sm font-medium text-gray-300">Categoria</label>
            <select name="category_id" class="input-field" required>
              <option value="">Selecione uma categoria</option>
              ${categories.map(cat => `<option value="${cat.id}" ${image?.category_id === cat.id ? 'selected' : ''}>${cat.name}</option>`).join('')}
            </select>
          </div>
          <div>
            <label for="description" class="block mb-2 text-sm font-medium text-gray-300">Descrição</label>
            <textarea name="description" rows="3" class="input-field">${image?.description || ''}</textarea>
          </div>
          <div>
            <label for="prompt" class="block mb-2 text-sm font-medium text-gray-300">Prompt Resumido</label>
            <textarea name="prompt" rows="3" class="input-field">${image?.prompt || ''}</textarea>
          </div>
          <div>
            <label for="full_prompt" class="block mb-2 text-sm font-medium text-gray-300">Prompt Completo</label>
            <textarea name="full_prompt" rows="6" class="input-field">${image?.full_prompt || ''}</textarea>
          </div>
        </form>
        <div class="p-6 border-t border-gray-700 mt-auto">
          <button type="submit" form="image-form" class="btn-primary w-full">${isEditing ? 'Salvar Alterações' : 'Criar Imagem'}</button>
        </div>
      </div>
    </div>
  `;

  formModal = document.getElementById('image-form-modal');
  document.getElementById('close-form-modal').addEventListener('click', closeFormModal);
  document.getElementById('image-form').addEventListener('submit', handleFormSubmit);
}

function closeFormModal() {
  if (formModal) {
    formModal.remove();
    formModal = null;
  }
}

async function handleFormSubmit(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const id = formData.get('id');
  const isEditing = !!id;

  const imageData = {
    title: formData.get('title'),
    image_url: formData.get('image_url'),
    category_id: formData.get('category_id'),
    description: formData.get('description'),
    prompt: formData.get('prompt'),
    full_prompt: formData.get('full_prompt'),
  };

  let error;
  if (isEditing) {
    const { error: updateError } = await supabase.from('images').update(imageData).eq('id', id);
    error = updateError;
  } else {
    const { error: insertError } = await supabase.from('images').insert(imageData);
    error = insertError;
  }

  if (error) {
    alert(`Erro: ${error.message}`);
  } else {
    closeFormModal();
    fetchData(); // Refresh data
  }
}

async function handleDelete(imageId) {
  if (confirm('Tem certeza que deseja deletar esta imagem? Esta ação não pode ser desfeita.')) {
    const { error } = await supabase.from('images').delete().eq('id', imageId);
    if (error) alert(`Erro: ${error.message}`);
    else fetchData();
  }
}

function attachListeners() {
  document.getElementById('add-new-image')?.addEventListener('click', () => openFormModal());
  
  document.querySelectorAll('[data-action="edit"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const image = images.find(img => img.id === btn.dataset.id);
      if (image) openFormModal(image);
    });
  });

  document.querySelectorAll('[data-action="delete"]').forEach(btn => {
    btn.addEventListener('click', () => handleDelete(btn.dataset.id));
  });
}

export function ImageManager() {
  setTimeout(fetchData, 0);
  return `<div id="image-manager-container"><div class="text-center p-8">Carregando imagens...</div></div>`;
}
