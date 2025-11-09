import { supabase } from '../../supabaseClient.js';

let suggestions = [];

async function fetchSuggestions() {
  const { data, error } = await supabase.from('suggestions').select('*').order('created_at', { ascending: false });
  if (error) console.error('Error fetching suggestions:', error);
  else suggestions = data;
  render();
}

async function handleDelete(suggestionId) {
  if (confirm('Tem certeza que deseja deletar esta sugestão?')) {
    const { error } = await supabase.from('suggestions').delete().eq('id', suggestionId);
    if (error) alert(`Erro: ${error.message}`);
    else fetchSuggestions();
  }
}

function attachListeners() {
  document.querySelectorAll('[data-action="delete-sug"]').forEach(btn => {
    btn.addEventListener('click', () => handleDelete(btn.dataset.id));
  });
}

function render() {
  const container = document.getElementById('suggestion-viewer-container');
  if (!container) return;

  container.innerHTML = `
    <h3 class="text-2xl font-bold text-light-gray mb-6">Sugestões Recebidas (${suggestions.length})</h3>
    <div class="space-y-4">
      ${suggestions.map(sug => `
        <div class="bg-dark-lighter p-6 rounded-lg border border-gray-700">
          <div class="flex justify-between items-start">
            <div>
              <p class="text-lg font-semibold text-light-gray">${sug.theme}</p>
              <p class="text-sm text-gray-400">por <span class="font-medium text-neon-blue">${sug.name}</span> em <span class="text-gray-500">${new Date(sug.created_at).toLocaleDateString('pt-BR')}</span></p>
              <p class="text-sm text-gray-400">Categoria sugerida: <span class="font-medium">${sug.category_suggestion}</span></p>
            </div>
            <button data-action="delete-sug" data-id="${sug.id}" class="text-red-500 hover:text-red-400" title="Deletar sugestão">&times;</button>
          </div>
          <div class="mt-4 pt-4 border-t border-gray-700 space-y-2">
            <div>
              <h4 class="text-xs uppercase text-gray-500 font-bold">Descrição</h4>
              <p class="text-gray-300">${sug.description}</p>
            </div>
            ${sug.prompt_suggestion ? `
              <div>
                <h4 class="text-xs uppercase text-gray-500 font-bold">Sugestão de Prompt</h4>
                <p class="text-gray-300 font-mono text-sm">${sug.prompt_suggestion}</p>
              </div>
            ` : ''}
          </div>
        </div>
      `).join('') || `<div class="text-center py-12"><p class="text-gray-500">Nenhuma sugestão recebida ainda.</p></div>`}
    </div>
  `;
  attachListeners();
}

export function SuggestionViewer() {
  setTimeout(fetchSuggestions, 0);
  return `<div id="suggestion-viewer-container"><div class="text-center p-8">Carregando sugestões...</div></div>`;
}
