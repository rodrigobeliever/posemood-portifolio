/*
# [Function] increment_clicks
Cria uma função para incrementar de forma atômica a contagem de cliques de uma imagem. Isso é mais seguro e eficiente do que permitir atualizações diretas do cliente, evitando condições de corrida e contornando políticas de segurança restritivas de atualização (RLS).

## Query Description: "Esta operação cria uma nova função de banco de dados `increment_clicks` que recebe um ID de imagem como entrada e aumenta seu contador de `clicks` em um. Esta é uma operação segura e não destrutiva que adiciona funcionalidade para rastrear a popularidade da imagem. Não afeta os dados existentes."

## Metadata:
- Schema-Category: ["Structural"]
- Impact-Level: ["Low"]
- Requires-Backup: [false]
- Reversible: [true] (Pode ser removida com `DROP FUNCTION increment_clicks(uuid);`)

## Structure Details:
- Function: `public.increment_clicks(image_id_to_update uuid)`

## Security Implications:
- RLS Status: [Not Applicable]
- Policy Changes: [No]
- Auth Requirements: [Pode ser chamada pelas roles `authenticated` e `anon` conforme as permissões padrão]

## Performance Impact:
- Indexes: [Not Applicable]
- Triggers: [Not Applicable]
- Estimated Impact: [Baixo. A função executa uma atualização simples e indexada.]
*/

CREATE OR REPLACE FUNCTION increment_clicks(image_id_to_update uuid)
RETURNS void
LANGUAGE plpgsql
-- SECURITY DEFINER permite que a função ignore a RLS para esta operação específica,
-- garantindo que a contagem de cliques possa ser atualizada por qualquer usuário.
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.images
  SET clicks = clicks + 1
  WHERE id = image_id_to_update;
END;
$$;

-- Concede direitos de execução para as roles anon e authenticated
GRANT EXECUTE ON FUNCTION public.increment_clicks(uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.increment_clicks(uuid) TO authenticated;
