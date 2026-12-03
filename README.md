# KYNEX — Gestão Financeira

Aplicação web responsiva de gestão financeira pessoal, em desenvolvimento.

## Publicação
- Frontend estático: Render
- Repositório: fabriciokynex/kynex-financeiro
- Branch de desenvolvimento: feature/individual-workspaces
- Banco e autenticação: Supabase

## Módulos presentes na interface
Visão geral, transações, receitas, contas, cartões, contas a pagar, valores a receber, empréstimos, orçamentos, metas, investimentos, relatórios e configurações.

## Persistência e segurança
- Dados locais ficam no navegador.
- Após autenticação, os módulos atualmente mapeados sincronizam com tabelas do Supabase.
- O banco utiliza Row Level Security (RLS) com políticas por proprietário e painel financeiro individual.
- Cada usuário pode manter vários painéis financeiros privados sob o mesmo login; os módulos financeiros são isolados por workspace_id no Supabase e no armazenamento local.
- Painéis podem ser criados, selecionados, renomeados, definidos como padrão, arquivados e restaurados.
- A primeira entrada de uma conta pode importar dados locais antigos para o espaço dessa conta, mantendo uma cópia automática no navegador.
- Nunca incluir chaves secretas ou service_role no frontend.

## Limitações ainda abertas
- Faturas detalhadas de cartão (card_invoices) ainda não possuem fluxo completo de cadastro e sincronização no frontend.
- Painéis individuais dependem da aplicação da migração `202612020001_individual_financial_workspaces.sql` no Supabase e de testes completos antes da publicação.
- Não há compartilhamento, convites ou múltiplos usuários por painel.
- Open Finance não está conectado.
- Notificações push, importação bancária automática e integrações externas ainda não estão disponíveis.
- A interface precisa de testes funcionais em Safari/iOS e navegadores desktop antes de uso com dados financeiros reais.

## Desenvolvimento
Abra `index.html` em um servidor HTTP local ou publique pelo Render. Não abra como arquivo local (`file://`) para testar autenticação e callbacks.
