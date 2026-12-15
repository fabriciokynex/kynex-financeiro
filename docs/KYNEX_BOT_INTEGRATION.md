# KYNEX Documentos Inteligentes — contrato de integração v1

Status: preparação de interface e contrato. O bot e a API ainda não estão implantados.

## Escopo funcional

Tipos aceitos:
- NF-e / DANFE: priorizar XML autorizado; PDF/imagem via OCR como fallback.
- NFC-e: QR Code e dados fiscais disponíveis; imagem/PDF via OCR como fallback.
- Comprovantes: PIX, transferência, boleto e comprovantes de pagamento.

Fora do escopo: canhotos de entrega.

## Arquitetura prevista

1. Telegram Bot recebe arquivo ou imagem por webhook HTTPS.
2. Serviço independente FastAPI valida remetente, tamanho e formato.
3. Fila assíncrona executa extração (XML, QR Code, OCR) e validações.
4. Serviço verifica duplicidade e tenta relacionar comprovantes a documentos.
5. Documento aprovado é armazenado em bucket privado e metadados são persistidos.
6. Integração financeira só cria ou atualiza lançamentos quando as regras de negócio determinarem, evitando dupla contagem.

O token do Telegram, segredo do webhook e credenciais de backend ficam exclusivamente em secrets do serviço no Render. Nunca devem ser enviados ao frontend.

## Contrato de dados previsto

Entidades lógicas (ainda não criadas no Supabase):
- documents: owner_id, workspace_id, document_type, source, status, issued_at, received_at, access_key, document_number, issuer_tax_id, issuer_name, recipient_tax_id, total_amount, currency, storage_path, checksum, extraction_confidence, validation_summary.
- document_items: document_id, product_code, description, quantity, unit, unit_price, total.
- document_parties: document_id, role, tax_id, name.
- document_relations: source_document_id, target_document_id, relation_type, confidence.
- document_processing_logs: document_id, stage, status, message, created_at.
- document_review_queue: document_id, reason, fields_to_review, status.
- telegram_users: telegram_user_id, telegram_chat_id, owner_id, authorized_at, is_active.

Todas as entidades de negócio devem ser isoladas por owner_id e workspace_id e protegidas por RLS. O vínculo Telegram → usuário → painel deve ser resolvido no servidor; nunca aceitar owner_id/workspace_id arbitrário enviado pelo cliente.

## Estados de processamento

- received: arquivo recebido e armazenado temporariamente.
- processing: extração e validação em andamento.
- review_required: confiança baixa, campo ausente ou divergência.
- approved: validações concluídas; pode persistir os dados estruturados.
- rejected: arquivo inválido, duplicidade confirmada ou inconsistência impeditiva.
- failed: erro técnico recuperável ou não recuperável.

A gravação automática só ocorre após validações determinísticas e verificação de duplicidade. Casos ambíguos seguem para revisão. OCR não deve ser tratado como prova de autenticidade de documento ou pagamento.

## Endpoints previstos para o serviço

Contrato inicial, ainda não implementado:
- POST /webhooks/telegram — entrada do webhook Telegram.
- GET /api/documents — lista paginada no workspace autenticado.
- GET /api/documents/summary — contadores por estado.
- GET /api/documents/{id} — detalhes e dados extraídos.
- POST /api/documents/{id}/review — decisão/correção manual autorizada.
- GET /health — saúde do serviço.

O painel web deverá chamar a API com sessão autenticada e contexto de workspace validado no backend. Não usar o token do bot nem service_role no navegador.

## Regras de integridade

- Chave de acesso da NF-e, identificadores fiscais e checksum para detectar duplicidades.
- Comprovantes podem ser associados a uma nota ou transação, mas não geram despesa automaticamente sem regra explícita.
- Documento fiscal e pagamento são fatos diferentes; não somar os dois como duas despesas.
- Armazenamento privado, URLs assinadas com expiração e política de retenção.
- Limites de upload, validação MIME/extensão, proteção contra arquivos malformados e logs sem dados pessoais desnecessários.
- Registrar trilha de auditoria para extração, aprovação, rejeição e alterações manuais.

## Integração com a interface

A página `#documents` no `index.html` é a camada visual inicial. Os contadores e o histórico exibem estado vazio até que a API exista; não representam conexão ativa nem dados reais. O próximo trabalho de integração é implementar o serviço FastAPI, autenticação entre painel e API, Storage privado, migrations/RLS e substituir os estados estáticos por chamadas autenticadas.

## Restrições de implantação

- O serviço Telegram deve ser independente do site estático.
- Usar serviço/ambiente isolado para testes antes de conectar ao painel de produção.
- Nenhuma migration, tabela, bucket ou dado financeiro foi alterado nesta etapa.
- Publicação do bot e ativação da integração dependem de configuração e testes de segurança.
