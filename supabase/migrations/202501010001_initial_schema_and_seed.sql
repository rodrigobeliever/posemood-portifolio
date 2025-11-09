/*
# [Estrutura Inicial do Banco de Dados e Carga de Dados]
Este script cria as tabelas essenciais para o Pose Mood (`categories`, `images`, `suggestions`), configura a segurança de acesso (RLS) e insere os dados de exemplo iniciais.

## Descrição da Consulta:
- **Criação de Tabelas:** Define a estrutura para armazenar categorias, imagens e sugestões de usuários.
- **Segurança (RLS):** Ativa a Row Level Security para proteger os dados. As políticas permitem leitura pública para imagens/categorias, mas restringem a escrita a administradores e a inserção de sugestões a usuários logados.
- **Carga de Dados (Seeding):** Popula as tabelas `categories` e `images` com os dados que estavam no código-fonte. A cláusula `ON CONFLICT DO NOTHING` previne erros caso o script seja executado mais de uma vez.
- **Impacto:** Esta operação é segura para um banco de dados novo. Ela adiciona tabelas e dados. Não há risco de perda de dados existentes, pois as tabelas são criadas com `IF NOT EXISTS`.

## Metadados:
- Categoria do Esquema: Structural, Data
- Nível de Impacto: Low
- Requer Backup: false
- Reversível: true (pode-se usar DROP TABLE)

## Detalhes da Estrutura:
- **Tabelas Criadas:** `public.categories`, `public.images`, `public.suggestions`
- **Políticas RLS:** Criadas para todas as tabelas para garantir o acesso seguro.

## Implicações de Segurança:
- Status RLS: Ativado para todas as tabelas.
- Mudanças de Política: Sim, políticas de acesso são definidas.
- Requisitos de Autenticação: A inserção de sugestões requer um usuário autenticado. A escrita em imagens/categorias requer um `service_role`.

## Impacto no Desempenho:
- Índices: Chaves primárias e constraints `UNIQUE` criam índices automaticamente, o que é bom para o desempenho das consultas.
- Triggers: Nenhum.
- Impacto Estimado: Mínimo. Otimiza a leitura de dados.
*/

-- CRIAÇÃO DAS TABELAS

-- Tabela de Categorias
-- Armazena as categorias para organizar as imagens.
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE, -- Adicionada constraint UNIQUE para evitar duplicatas e corrigir o erro.
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Tabela de Imagens
-- Armazena os detalhes de cada imagem, incluindo prompts e links.
CREATE TABLE IF NOT EXISTS public.images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category_slug TEXT NOT NULL REFERENCES public.categories(slug) ON DELETE RESTRICT,
  image_url TEXT NOT NULL UNIQUE, -- Adicionada constraint UNIQUE para usar no ON CONFLICT.
  prompt TEXT NOT NULL,
  full_prompt TEXT NOT NULL,
  description TEXT,
  clicks INT DEFAULT 0 NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Tabela de Sugestões
-- Armazena sugestões enviadas pelos usuários.
CREATE TABLE IF NOT EXISTS public.suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT,
  category_suggestion TEXT NOT NULL,
  theme TEXT NOT NULL,
  description TEXT NOT NULL,
  prompt_idea TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- CONFIGURAÇÃO DE SEGURANÇA (ROW LEVEL SECURITY)

-- Ativar RLS para todas as tabelas
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suggestions ENABLE ROW LEVEL SECURITY;

-- Políticas para `categories`
DROP POLICY IF EXISTS "Permitir acesso de leitura público para categorias" ON public.categories;
CREATE POLICY "Permitir acesso de leitura público para categorias" ON public.categories
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Permitir que administradores gerenciem categorias" ON public.categories;
CREATE POLICY "Permitir que administradores gerenciem categorias" ON public.categories
  FOR ALL USING (auth.role() = 'service_role');

-- Políticas para `images`
DROP POLICY IF EXISTS "Permitir acesso de leitura público para imagens" ON public.images;
CREATE POLICY "Permitir acesso de leitura público para imagens" ON public.images
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Permitir que administradores gerenciem imagens" ON public.images;
CREATE POLICY "Permitir que administradores gerenciem imagens" ON public.images
  FOR ALL USING (auth.role() = 'service_role');

-- Políticas para `suggestions`
DROP POLICY IF EXISTS "Permitir que usuários logados enviem sugestões" ON public.suggestions;
CREATE POLICY "Permitir que usuários logados enviem sugestões" ON public.suggestions
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Permitir que usuários vejam suas próprias sugestões" ON public.suggestions;
CREATE POLICY "Permitir que usuários vejam suas próprias sugestões" ON public.suggestions
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Permitir que administradores gerenciem sugestões" ON public.suggestions;
CREATE POLICY "Permitir que administradores gerenciem sugestões" ON public.suggestions
  FOR ALL USING (auth.role() = 'service_role');


-- CARGA DE DADOS INICIAIS (SEEDING)

-- Inserir Categorias
INSERT INTO public.categories (name, slug) VALUES
('Ensaio Feminino', 'ensaio-feminino'),
('Ensaio Masculino', 'ensaio-masculino'),
('Retrato Feminino', 'retrato-feminino'),
('Retrato Masculino', 'retrato-masculino')
ON CONFLICT (slug) DO NOTHING;

-- Inserir Imagens de Exemplo
INSERT INTO public.images (title, category_slug, image_url, prompt, full_prompt, description, clicks) VALUES
('Retrato Cinematográfico Noir', 'retrato-feminino', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800&h=1000&fit=crop', 'cinematic portrait of a woman in film noir style, dramatic lighting, black and white, 1940s aesthetic, high contrast, moody atmosphere', 'A cinematic portrait of a woman in classic film noir style, captured with dramatic side lighting creating deep shadows. Black and white photography with high contrast, channeling the aesthetic of 1940s Hollywood. The subject wears period-appropriate clothing with her face turned slightly away from camera, creating an air of mystery. Moody atmosphere with cigarette smoke wisps, vintage film grain texture, shot on medium format camera with shallow depth of field.', 'Um retrato dramático inspirado no cinema noir dos anos 40, com iluminação lateral intensa e alto contraste.', 1247),
('Guerreiro Urbano', 'retrato-masculino', 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=800&h=1000&fit=crop', 'cinematic portrait of a man with intense gaze, urban background, dramatic lighting, shallow depth of field, moody tones', 'A powerful cinematic portrait of a man with a beard and an intense, soulful gaze. The background is a gritty, out-of-focus urban environment at dusk. Dramatic, low-key lighting highlights the contours of his face, creating a sense of depth and character. Moody color grading with desaturated tones and high contrast. Photorealistic, 8k resolution, shot on a prime lens with a very shallow depth of field.', 'Retrato cinematográfico de um homem com olhar intenso em um cenário urbano, com iluminação dramática e tons melancólicos.', 2103),
('Explorador Futurista', 'retrato-masculino', 'https://images.unsplash.com/photo-1564564321837-a57b7070ac4f?w=800&h=1000&fit=crop', 'cinematic portrait of a male explorer in a futuristic setting, neon lights reflecting on his face, determined expression', 'A cinematic portrait of a rugged male explorer in a futuristic, cyberpunk-inspired setting. His face, showing a determined expression, is illuminated by the reflection of blue and pink neon lights from the city around him. He wears practical, high-tech gear. The atmosphere is dark and atmospheric, with a sense of adventure and danger. Highly detailed, photorealistic, Blade Runner aesthetic.', 'Um retrato cinematográfico de um explorador em uma cidade futurista, com seu rosto iluminado por luzes neon.', 1876),
('Retrato Vintage Anos 70', 'ensaio-feminino', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&h=1000&fit=crop', '1970s vintage portrait, warm tones, film photography, bohemian fashion, natural lighting', 'A vintage portrait photograph from the 1970s featuring a young woman with long flowing hair and bohemian fashion. Shot on 35mm film with natural golden hour lighting streaming through a window. Warm color grading with slightly faded tones characteristic of aged film. The subject wears a flowy floral dress and natural makeup. Soft focus background with plants and macrame decorations. Authentic film grain texture, slight vignette, nostalgic atmosphere.', 'Fotografia vintage com estética dos anos 70, tons quentes e moda boêmia capturada em filme 35mm.', 1532),
('Rainha Cósmica', 'retrato-feminino', 'https://images.unsplash.com/photo-1581044777550-4cfa6ce6702e?w=800&h=1000&fit=crop', 'cinematic portrait of a powerful woman with galaxy and stars painted on her face, ethereal lighting, dark background', 'An ethereal cinematic portrait of a powerful woman. Her face is adorned with intricate face paint depicting a swirling galaxy with stars and nebulae. The lighting is soft and mystical, creating a divine glow around her. The background is completely dark, focusing all attention on her cosmic beauty. She has a serene yet commanding expression. Digital art, hyper-realistic, 8k resolution.', 'Retrato etéreo de uma mulher com uma galáxia pintada em seu rosto, sob uma iluminação mística.', 1654),
('Estilo Casual Urbano', 'ensaio-masculino', 'https://images.unsplash.com/photo-1552374196-c4e7ffc6e126?w=800&h=1000&fit=crop', 'fashion photoshoot of a man in casual urban style, city street background, confident pose, natural afternoon light', 'A full-body fashion photoshoot of a stylish man in a casual urban outfit, posing confidently on a city street. The background shows a blurred view of the city with warm afternoon light. He is wearing a stylish jacket, jeans, and sneakers. The photo has a natural and authentic feel. Shot with a 50mm lens, shallow depth of field, magazine editorial quality.', 'Ensaio fotográfico de um homem com estilo casual e pose confiante em uma rua da cidade.', 2456),
('Ensaio Fashion Editorial', 'ensaio-feminino', 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=800&h=1200&fit=crop', 'high fashion editorial photoshoot, elegant pose, minimalist background, professional lighting', 'A high-end fashion editorial photograph featuring a model in an elegant pose wearing avant-garde designer clothing. Shot against a clean minimalist white background with professional studio lighting creating subtle shadows. The model has dramatic makeup and styled hair. Clothing features bold architectural shapes and luxurious fabrics. Shot on medium format camera with shallow depth of field. Magazine-quality composition, sharp focus on the subject, soft bokeh background. Vogue-style aesthetic, ultra-high resolution.', 'Sessão fotográfica de moda editorial com pose elegante e iluminação profissional de estúdio.', 1789),
('Homem na Natureza', 'ensaio-masculino', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&h=1000&fit=crop', 'photoshoot of a man in a forest, sunlight filtering through the trees, thoughtful expression, natural and rustic style', 'A captivating photoshoot of a man with a beard in a lush green forest. Golden sunlight filters through the canopy of trees, creating beautiful light rays and a magical atmosphere. He has a thoughtful, introspective expression. The style is natural and rustic, emphasizing the connection with nature. Shot with a shallow depth of field to isolate the subject from the background foliage. Warm, earthy tones.', 'Ensaio de um homem em uma floresta, com a luz do sol filtrando por entre as árvores.', 1923),
('Mulher Vintage Pin-up', 'ensaio-feminino', 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=800&h=1000&fit=crop', '1950s pin-up style portrait, retro fashion, classic makeup, vintage color grading', 'A classic 1950s pin-up style portrait featuring a woman with victory rolls hairstyle and red lipstick. She wears a polka dot halter dress in vintage fashion. Shot with authentic 1950s photography techniques including soft focus and warm color grading typical of Kodachrome film. The pose is playful and confident, matching the pin-up aesthetic. Background features a solid pastel color. Professional studio lighting creates glamorous highlights. Nostalgic atmosphere with period-accurate styling and makeup.', 'Retrato no estilo pin-up clássico dos anos 50 com moda vintage e cores características da época.', 1445),
('O Pensador Moderno', 'retrato-masculino', 'https://images.unsplash.com/photo-1521119989659-a83eee488004?w=800&h=1000&fit=crop', 'dramatic cinematic portrait of a pensive man, high contrast black and white, looking away, studio lighting', 'A dramatic, high-contrast black and white cinematic portrait of a pensive man. He is looking away from the camera, lost in thought. The lighting is carefully controlled in a studio environment to sculpt his features with deep shadows and bright highlights, creating a powerful and emotional mood. The image has a timeless, classic feel. Reminiscent of classic Hollywood portraits. Ultra-sharp details, 8k resolution.', 'Retrato cinematográfico em preto e branco de um homem pensativo, com alto contraste e iluminação de estúdio.', 1567),
('Olhar Penetrante', 'retrato-feminino', 'https://images.unsplash.com/photo-1596434300655-e48d3434d7b0?w=800&h=1000&fit=crop', 'intense close-up portrait of a woman, piercing eyes, freckles, photorealistic, shallow depth of field', 'An intense and intimate close-up portrait of a woman with piercing green eyes and natural freckles. The focus is razor-sharp on her eyes, while the rest of the image falls into a soft blur due to a very shallow depth of field. The lighting is soft and natural, highlighting the texture of her skin. The mood is captivating and soulful. Photorealistic, macro lens detail, 8k resolution.', 'Um retrato em close-up intenso de uma mulher, destacando seus olhos penetrantes e sardas naturais.', 2234),
('Elegância Clássica', 'ensaio-masculino', 'https://images.unsplash.com/photo-1615109398623-88346a601842?w=800&h=1000&fit=crop', 'classic men''s fashion photoshoot, man in a suit, elegant pose, monochromatic background, studio shot', 'A classic men''s fashion photoshoot in a studio. A handsome man in a perfectly tailored dark suit stands against a solid monochromatic gray background. The pose is elegant and confident. Professional studio lighting creates a sophisticated look, with soft shadows defining his form. The image has a timeless and luxurious feel, suitable for a high-end magazine cover. Black and white or desaturated color palette.', 'Ensaio de moda masculina clássica, com um homem em um terno elegante e iluminação de estúdio.', 1998)
ON CONFLICT (image_url) DO NOTHING;
