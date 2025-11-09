/*
          # [Admin Role Setup]
          Cria a estrutura para um sistema de administradores, permitindo que usuários designados gerenciem o conteúdo do site.

          ## Query Description: Este script cria uma tabela `admins` para armazenar os IDs dos usuários administradores, uma função `is_admin()` para verificar o status de administrador de forma segura e atualiza as políticas de segurança (RLS) das tabelas `images`, `categories` e `suggestions` para conceder permissões de escrita (INSERT, UPDATE, DELETE) apenas para administradores. As permissões de leitura (SELECT) para todos os usuários são mantidas. Nenhuma informação será perdida.

          ## Metadata:
          - Schema-Category: "Structural"
          - Impact-Level: "Low"
          - Requires-Backup: false
          - Reversible: true

          ## Structure Details:
          - Cria a tabela `public.admins`.
          - Cria a função `public.is_admin()`.
          - Altera as políticas de RLS para as tabelas `images`, `categories`, `suggestions`.

          ## Security Implications:
          - RLS Status: Habilitado e Modificado
          - Policy Changes: Sim
          - Auth Requirements: Apenas administradores poderão modificar dados.
*/

-- 1. Criar a tabela para armazenar os IDs dos administradores
CREATE TABLE IF NOT EXISTS public.admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 2. Habilitar RLS na tabela de admins
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;

-- 3. Criar políticas para a tabela de admins
-- Permite que administradores vejam quem são os outros administradores.
CREATE POLICY "Admins can view other admins"
ON public.admins
FOR SELECT
USING (public.is_admin());

-- Permite que cada usuário verifique se ele mesmo é um admin (essencial para a função is_admin).
CREATE POLICY "Users can check if they are an admin"
ON public.admins
FOR SELECT
USING (auth.uid() = user_id);

-- 4. Criar a função para verificar se o usuário atual é um admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admins
    WHERE user_id = auth.uid()
  );
$$ LANGUAGE SQL SECURITY DEFINER;

-- 5. Atualizar políticas de segurança para a tabela `images`
-- Primeiro, remove a política antiga que só permitia leitura.
DROP POLICY IF EXISTS "Allow public read access to images" ON public.images;

-- Cria a nova política de leitura para todos.
CREATE POLICY "Allow public read access to images"
ON public.images
FOR SELECT
USING (true);

-- Cria a política de escrita (INSERT, UPDATE, DELETE) apenas para administradores.
CREATE POLICY "Allow admin full access to images"
ON public.images
FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 6. Atualizar políticas de segurança para a tabela `categories`
DROP POLICY IF EXISTS "Allow public read access to categories" ON public.categories;

CREATE POLICY "Allow public read access to categories"
ON public.categories
FOR SELECT
USING (true);

CREATE POLICY "Allow admin full access to categories"
ON public.categories
FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- 7. Atualizar políticas de segurança para a tabela `suggestions`
DROP POLICY IF EXISTS "Allow users to insert their own suggestions" ON public.suggestions;
DROP POLICY IF EXISTS "Allow users to view their own suggestions" ON public.suggestions;
DROP POLICY IF EXISTS "Allow admin read access to all suggestions" ON public.suggestions;


-- Permite que usuários logados insiram sugestões.
CREATE POLICY "Allow authenticated users to insert suggestions"
ON public.suggestions
FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

-- Permite que administradores leiam todas as sugestões e deletem.
CREATE POLICY "Allow admin full access to suggestions"
ON public.suggestions
FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());
