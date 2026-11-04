# Kynex — Gestão Financeira

Primeira versão do painel web responsivo do Kynex.

## Executar
Abra `index.html` em um navegador ou publique o repositório com GitHub Pages.

## Funcionalidades desta versão
- Navegação entre visão geral, transações, contas, cartões, contas a pagar, orçamentos, metas, investimentos, relatórios e configurações.
- Cadastro e exclusão de registros nas seções disponíveis.
- Indicadores de receitas, despesas e saldo calculados pelas transações.
- Exportação de transações CSV.
- Backup e restauração em JSON.
- Layout adaptável para celular e computador.
- Persistência local usando localStorage.

## Limitações importantes
- Os dados ficam no navegador e não sincronizam entre dispositivos.
- Não há autenticação/login ou modo casal nesta versão.
- Pluggy/Open Finance ainda não está conectado. A integração exige backend seguro e credenciais configuradas como variáveis de ambiente; nunca inserir Client Secret no HTML.
- Cartões, contas a pagar, orçamentos e investimentos ainda usam cadastro manual; não há importação bancária.

## Próximas etapas
1. Separar frontend e backend.
2. Configurar autenticação e banco de dados remoto.
3. Implementar endpoints server-side para Pluggy Connect.
4. Testar operações, validações e segurança antes de uso com dados reais.
