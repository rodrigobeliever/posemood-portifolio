import { supabase } from '../../supabaseClient.js';

let categories = [];

async function fetchCategories() {
  const { data, error } = await supabase.from('categories').select('*').order('name');
  if (error) console.error('Error fetching categories:', error);
  else categories = data;
  render();
}

async function handleFormSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const formData = new FormData(form);
  const id = formData.get('id');
  const isEditing = !!id;

  const categoryData = {
    name: formData.get('name'),
    slug: formData.get('slug'),
  };

  let error;
  if (isEditing) {
    const { error: updateError } = await supabase.from('categories').update(categoryData).eq('id', id);
    error = updateError;
  } else {
    const { error: insertError } = await supabase.from('categories').insert(categoryData);
    error = insertError;
  }

  if (error) alert(`Erro: ${error.message}`);
  else {
    form.reset();
    document.getElementById('category-form-title').textContent = 'Adicionar Nova Categoria';
    document.querySelector('#category-form input[name="id"]').value = '';
    fetchCategories();
  }
}

async function handleDelete(categoryId) {
  if (confirm('Tem certeza que deseja deletar esta categoria? Imagens associadas a ela podem ficar órfãs.')) {
    const { error } = await supabase.from('categories').delete().eq('id', categoryId);
    if (error) alert(`Erro: ${error.message}`);
    else fetchCategories();
  }
}

function handleEdit(categoryId) {
  const category = categories.find(cat => cat.id === categoryId);
  if (category) {
    document.getElementById('category-form-title').textContent = 'Editar Categoria';
    document.querySelector('#category-form input[name="id"]').value = category.id;
    document.querySelector('#category-form input[name="name"]').value = category.name;
    document.querySelector('#category-form input[name="slug"]').value = category.slug;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function attachListeners() {
  document.getElementById('category-form')?.addEventListener('submit', handleFormSubmit);
  document.querySelectorAll('[data-action="edit-cat"]').forEach(btn => {
    btn.addEventListener('click', () => handleEdit(btn.dataset.id));
  });
  document.querySelectorAll('[data-action="delete-cat"]').forEach(btn => {
    btn.addEventListener('click', () => handleDelete(btn.dataset.id));
  });
}

function render() {
  const container = document.getElementById('category-manager-container');
  if (!container) return;

  container.innerHTML = `
    <div class="grid md:grid-cols-3 gap-8">
      <div class="md:col-span-1">
        <div class="bg-dark-lighter p-6 rounded-lg">
          <h3 id="category-form-title" class="text-xl font-bold text-light-gray mb-4">Adicionar Nova Categoria</h3>
          <form id="category-form" class="space-y-4">
            <input type="hidden" name="id">
            <div>
              <label for="name" class="block mb-2 text-sm font-medium text-gray-300">Nome da Categoria</label>
              <input type="text" name="name" class="input-field" required>
            </div>
            <div>
              <label for="slug" class="block mb-2 text-sm font-medium text-gray-300">Slug (identificador único)</label>
              <input type="text" name="slug" class="input-field" required pattern="[a-z0-9-]+">
              <p class="text-xs text-gray-500 mt-1">Use apenas letras minúsculas, números e hífens.</p>
            </div>
            <button type="submit" class="btn-primary w-full">Salvar</button>
          </form>
        </div>
      </div>
      <div class="md:col-span-2">
        <h3 class="text-2xl font-bold text-light-gray mb-4">Categorias Existentes (${categories.length})</h3>
        <div class="overflow-x-auto bg-dark-lighter rounded-lg">
          <table class="min-w-full text-sm text-left text-gray-400">
            <thead class="text-xs text-gray-300 uppercase bg-gray-700/50">
              <tr>
                <th scope="col" class="px-6 py-3">Nome</th>
                <th scope="col" class="px-6 py-3">Slug</th>
                <th scope="col" class="px-6 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              ${categories.map(cat => `
                <tr class="border-b border-gray-700 hover:bg-gray-800/50">
                  <th scope="row" class="px-6 py-4 font-medium text-light-gray">${cat.name}</th>
                  <td class="px-6 py-4 font-mono">${cat.slug}</td>
                  <td class="px-6 py-4 text-right space-x-2">
                    <button data-action="edit-cat" data-id="${cat.id}" class="font-medium text-neon-blue hover:underline">Editar</button>
                    <button data-action="delete-cat" data-id="${cat.id}" class="font-medium text-red-500 hover:underline">Deletar</button>
                  </td>
                </tr>
              `).join('') || `<tr><td colspan="3" class="text-center py-8">Nenhuma categoria encontrada.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
  attachListeners();
}

export function CategoryManager() {
  setTimeout(fetchCategories, 0);
  return `<div id="category-manager-container"><div class="text-center p-8">Carregando categorias...</div></div>`;
}
