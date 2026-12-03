# KYNEX — Painéis individuais: implantação e QA

## Escopo
- Um único usuário autenticado por conta.
- Vários painéis privados pertencentes ao mesmo usuário.
- Sem compartilhamento, convites, membros ou logins extras.
- Todos os módulos financeiros isolados por `workspace_id`.

## Antes de aplicar a migração
1. Confirmar backup restaurável do projeto Supabase.
2. Exportar contagens por tabela e guardar o resultado.
3. Confirmar que a migração `202612020001_individual_financial_workspaces.sql` ainda não foi aplicada.
4. Revisar as políticas RLS e confirmar que as políticas antigas `*_owner_all` serão substituídas.
5. Aplicar primeiro em ambiente de teste, nunca diretamente em produção.

## Validação do banco após migração
- Cada usuário tem pelo menos um painel padrão não arquivado.
- Nenhuma tabela financeira tem `workspace_id IS NULL`.
- Cada registro mantém o mesmo `id`, `owner_id` e conteúdo antes/depois.
- Contagens esperadas no snapshot de auditoria de 2026-12-02:
  - accounts: 0
  - transactions: 22
  - cards: 2
  - card_invoices: 0
  - bills: 0
  - budgets: 0
  - goals: 1
  - investments: 0
  - receivables: 5
  - loans: 2
- As políticas RLS impedem SELECT/INSERT/UPDATE/DELETE em painel de outro usuário ou painel arquivado.
- O usuário não consegue alterar `owner_id` para outro usuário.

## Testes funcionais no navegador
1. Entrar com a conta existente; autenticação, 2FA e códigos de recuperação devem permanecer inalterados.
2. Confirmar que os dados antigos aparecem no primeiro painel.
3. Criar um segundo painel vazio.
4. Criar transação, conta, cartão, conta a pagar, recebível, empréstimo, meta e investimento no segundo painel.
5. Alternar entre os painéis; nenhum registro deve aparecer no painel errado.
6. Atualizar a página e entrar em outro dispositivo/navegador; o painel selecionado e seus dados devem carregar corretamente.
7. Renomear o painel e definir painel padrão; validar persistência após novo login.
8. Arquivar painel não padrão; confirmar que os dados continuam no banco e não aparecem no painel ativo.
9. Restaurar painel arquivado; confirmar que seus dados reaparecem sem duplicação.
10. Exportar e restaurar backup local; confirmar que o backup do painel não mistura registros de outro painel.
11. Validar P&L, relatórios, cálculos, PDFs, filtros mensais e dashboard em cada painel.
12. Testar desktop, Safari/iOS e mobile.

## Critérios de aceite
- Zero perda de registros.
- Zero mistura entre painéis.
- Zero gravações sem `workspace_id`.
- RLS validado no banco, não apenas no frontend.
- Autenticação, 2FA, recuperação, P&L e PDFs sem regressões.

## Limitações conhecidas a validar
- O módulo detalhado de faturas de cartão não tem fluxo completo no frontend atual.
- As funções de backup/restauração existentes precisam ser testadas explicitamente com a nova separação por painel.
- A sincronização local/nuvem precisa de teste com falha de rede e retomada.

## Segurança de implantação
Esta branch não aplica migrações, não modifica dados do Supabase de produção, não faz merge para `main` e não publica no Render. Essas ações exigem revisão e autorização explícita.
