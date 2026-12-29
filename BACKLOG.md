# Backlog da FastFeet API

Este documento registra o estado auditado do repositorio (linha de base em 2026-11-30) e a evolucao em andamento na branch `feature/no-ref/complete-api-for-web-and-mobile` (atualizado em 2026-12-29). Uma story so deve ser marcada como concluida quando seus criterios de aceite estiverem atendidos e os testes relevantes passarem.

## Legenda e estado geral

- **Concluida**: implementacao, seguranca, documentacao e testes exigidos estao presentes.
- **Parcial**: ha implementacao util, mas faltam itens descritos na story ou ha uma falha comprovada.
- **Pendente**: nao ha implementacao funcional suficiente para considerar a story iniciada.
- `[x]` significa concluido e verificado; `[ ]` significa trabalho restante.

| Epic | Estado atual |
| --- | --- |
| Epic 1: Autenticacao e usuarios | Concluido |
| Epic 2: Persistencia e destinos | Concluido |
| Epic 3: Gestao de pacotes | Concluido |
| Epic 4: Notificacoes | Concluido |
| Epic 5: Documentacao e verificacao | Concluido |
| Epic 6: Documentacao de desenvolvimento | Concluido |
| Epic 7: Evolucao de CRUD, filtros e contratos para Web e Mobile | Parcial |
| Epic 8: Ajustes de consistencia, integridade e OpenAPI | Parcial |

### Linha de base verificada (auditoria de 2026-11-30 / base `v1.2.2` + `d1c2460`)

- Os controllers HTTP cobrem cadastro e autenticacao, perfil e usuarios, destinos, o ciclo de vida/listagem de pacotes, comprovantes de entrega e notificacoes (33 operacoes no OpenAPI `1.2.2`).
- Os adapters Prisma de usuarios, destinos, pacotes e notificacoes estao registrados; ha testes de integracao para os repositorios.
- JWT usa RS256 com expiracao configuravel e revalidacao do usuario/papel; acesso aos recursos considera papel e propriedade.
- Fotos de entrega usam storage S3 compativel privado; notificacoes sao criadas nas transicoes de status.
- A documentacao OpenAPI esta disponivel em `/api`, com DTOs para respostas e teste de contrato cobrindo rotas, corpos e parametros, autenticacao Bearer, campos nullable, versao e ausencia de propriedades secretas.
- Commits posteriores a `1.2.2` (`641da41`): `642bd3b` (listagem `GET /packets/awaiting` para entregadores), `e72fc02` (seed expandido), `4b06ca3` e `d1c2460` (`init-s3.sh` executavel, idempotente e com LF).
- Ultima execucao completa registrada (antes das alteracoes dos Epics 7 e 8):
  - `npm run typecheck`: passou.
  - `npm run test`: 37 arquivos e 137 testes passaram.
  - `npm run build`: passou.
  - `npm run test:e2e -- --maxWorkers=1`: 39 arquivos e 231 testes passaram.

## Epic 1: Autenticacao e gestao de usuarios

Objetivo: permitir que cada usuario se autentique e so execute operacoes autorizadas para o proprio papel e identidade.

### Story 1.1: Impedir elevacao de privilegio no cadastro publico (P0)

**Estado: Concluida.** O controller publico ignora o papel enviado e fixa `DELIVERER`; a criacao com papeis privilegiados usa rota autenticada de administrador.

Arquivos verificados: `src/infra/http/controllers/account/account-register.controller.ts`, `src/infra/http/schemas/account-register.schema.ts`, `src/infra/http/controllers/user/user-create.controller.ts`, `src/infra/auth/roles.guard.ts`, `src/infra/http/controllers/account/account-register.controller.e2e-spec.ts`.

- [x] Manter o cadastro publico em `POST /accounts` sem aceitar papel do cliente e criar sempre `DELIVERER`.
- [x] Manter a criacao de qualquer papel em `POST /users`, protegida por `@Roles("ADMIN")`.
- [x] Manter testes E2E para tentativa publica de criar `ADMIN` e `RECIPIENT`, verificando o papel persistido.

Critério de aceite: os testes E2E demonstram que o corpo publico nao consegue criar papel diferente de `DELIVERER`, e um usuario sem token nao consegue usar `POST /users`.

### Story 1.2: Provisionar o primeiro administrador com seguranca (P1)

**Estado: Concluida.** `prisma/seed.ts` usa `APP_ADMIN_CPF` e `APP_ADMIN_PASSWORD`, valida o CPF, faz hash com bcrypt e nao recria um administrador existente. O README documenta o provisionamento local e `test/seed.e2e-spec.ts` valida hash, idempotencia e falhas de configuracao.

Arquivos verificados: `prisma/seed.ts`, `prisma.config.ts`, `package.json`, `.env.example`, `README.md`, `test/setup.e2e.ts` e `test/seed.e2e-spec.ts`.

- [x] Exigir `APP_ADMIN_CPF` valido e `APP_ADMIN_PASSWORD` para criar o administrador inicial; nunca aceitar essa operacao em `POST /accounts`.
- [x] Fazer hash da senha antes de grava-la e encerrar sem alteracao se ja houver administrador.
- [x] Documentar no README como definir `APP_ADMIN_CPF` e `APP_ADMIN_PASSWORD` localmente, executar `npm run prisma:seed`, confirmar o resultado e remover/rotacionar o segredo com seguranca.
- [x] Testar que o seed grava apenas hash, pode ser executado duas vezes sem duplicar/alterar o administrador e falha claramente sem senha ou CPF valido.
- [x] Executar esses testes somente contra banco descartavel de teste; o setup E2E recusa qualquer banco cujo nome nao termine em `-test`.

Critério de aceite: atendido. `npm run test:e2e -- test/seed.e2e-spec.ts` passou (4 testes) e `npm run typecheck` passou.

### Story 1.3: Autenticar usuario com CPF e senha (P1)

**Estado: Concluida.** `POST /auth` usa o caso de uso de autenticacao, retorna `access_token` e a configuracao JWT usa RS256.

Arquivos verificados: `src/infra/http/controllers/auth/authenticate.controller.ts`, `src/infra/auth/auth.module.ts`, `src/infra/auth/jwt.strategy.ts`, `src/infra/http/controllers/auth/authenticate.controller.e2e-spec.ts`.

- [x] Manter `POST /auth` publico e ligado a `UserAuthenticateUseCase`.
- [x] Manter assinatura/verificacao RS256 com as chaves configuradas no ambiente.
- [x] Manter resposta `{ "access_token": "..." }` e resposta `401` para CPF inexistente ou senha incorreta.

Critério de aceite: os tres cenarios E2E existentes passam e nenhum hash de senha e retornado.

### Story 1.4: Aplicar autorizacao por papel e propriedade (P1)

**Estado: Concluida.** Os guards globais autenticam e revalidam a conta; os controllers definem papeis por rota e as operacoes ligadas ao usuario autenticado usam `@CurrentUser()`. Os E2E cobrem autenticacao, papeis e isolamento aplicaveis.

Arquivos verificados: `src/infra/auth/jwt-auth.guard.ts`, `src/infra/auth/roles.guard.ts`, `src/infra/auth/roles-decorator.ts` e controllers/E2E em `src/infra/http/controllers/`.

- [x] Manter autenticacao global; rotas publicas devem ser explicitamente identificadas com `@Public()`.
- [x] Manter `@Roles("ADMIN")` nas rotas administrativas de usuario e na criacao de destino existente.
- [x] Auditar as rotas HTTP existentes e registrar as lacunas nas Stories 1.5, 1.6, 1.7, 2.2 e 5.2.
- [x] Definir se cada rota e publica ou autenticada, papel permitido e regra de propriedade; obter IDs do usuario autenticado via `@CurrentUser()`, sem confiar em `userId`/`delivererId` arbitrario para acesso proprio.
- [x] Verificar em cada rota administrativa se o papel autorizado continua valido no banco; nao tratar o papel dentro de um JWT antigo como fonte definitiva (implementado globalmente na Story 1.7).
- [x] Restringir administracao de destinos e criacao/exclusao de pacotes a `ADMIN`; retirada e entrega a `DELIVERER` conforme Story 3.2.
- [x] Restringir destinatarios a destinos, pacotes e notificacoes ligados ao proprio ID; restringir entregadores aos pacotes atribuidos a eles.
- [x] Cobrir em E2E as politicas com sem token (`401`), papel incorreto (`403`) e tentativa de acessar IDs alheios.

Critério de aceite: todas as rotas existentes e novas tem politica explicita e teste para autenticacao/papel/propriedade aplicavel; nenhuma rota sensivel depende apenas de o token ser valido.

### Story 1.5: Completar gestao de usuarios e operacoes de senha (P1)

**Estado: Concluida.** CRUD administrativo, perfil e rotas de troca/reset existem. A politica minima de 6 caracteres esta aplicada aos quatro fluxos de senha; respostas e schemas estao documentados e os testes E2E cobrem autorizacao, isolamento e ausencia de senha/hash nas respostas.

Arquivos existentes: `src/infra/http/controllers/user/`, `src/infra/http/controllers/profile/`, `src/domain/user/application/use-cases/user-change-password.usecase.ts.ts` (conferir extensao duplicada na Story 8.3), `src/domain/user/application/use-cases/user-reset-password.usecase.ts`, `src/infra/http/schemas/profile-change-password.schema.ts`, `src/infra/http/schemas/user-reset-password.schema.ts`, `src/infra/http/schemas/user-create.schema.ts`, `src/infra/http/schemas/account-register.schema.ts`, `src/infra/http/dtos/user-response.dto.ts`, `src/infra/http/presenters/user-presenter.ts`.

- [x] Manter `GET /users`, `GET /users/:id`, edicao/exclusao administrativa e `GET/PUT/DELETE /profile` registrados em `HttpModule`.
- [x] Manter `PATCH /profile/password` vinculado ao ID do JWT e exigir senha atual antes de gravar hash novo.
- [x] Manter `PATCH /users/:id/password` exclusivo de `ADMIN`, com `404` para usuario inexistente e hash feito na camada de aplicacao.
- [x] Aplicar a politica minima de 6 caracteres em cadastro publico, criacao administrativa, troca propria e reset administrativo; verificar em E2E que 5 caracteres sao rejeitados e exatamente 6 sao aceitos.
- [x] Corrigir `userResetPasswordApiBody` em `src/infra/http/schemas/user-reset-password.schema.ts`: `required` declara `newPassword` e o schema OpenAPI documenta `minLength: 6`.
- [x] Validar `:id` como UUID nas rotas `GET/PUT/DELETE /users/:id` e `PATCH /users/:id/password`; retornar `400` para formato invalido sem deixar erro de validacao do Prisma virar `500`.
- [x] Mapear usuario inexistente para `404` em `PUT /users/:id` e `DELETE /users/:id`; documentar e testar tambem conflito de CPF/e-mail duplicado.
- [x] Adicionar teste E2E explicito de que uma conta nao consegue trocar a senha de outra conta e de que nenhuma rota/resposta expoe `password`/hash.
- [x] Revisar e documentar respostas `400`, `401`, `403` e `404` aplicaveis as rotas de senha e manter Swagger alinhado aos schemas reais.

Critério de aceite: todos os endpoints aplicam a mesma regra de senha; nenhum retorno contem hash; testes cobrem usuario proprio, outro usuario, admin, nao-admin, payload invalido e alvo inexistente.

### Story 1.6: Listar pacotes do proprio usuario (P1)

**Estado: Concluida.** `GET /packets` lista os pacotes do destinatario autenticado e `GET /deliverer/packets` lista os pacotes do entregador autenticado; ambos sao paginados e derivam a identidade do JWT.

Arquivos verificados: controllers e E2E de destinatario/entregador, casos de uso em `src/domain/order/application/use-cases/` e `PrismaPacketsRepository`.

- [x] Manter `GET /packets` para `RECIPIENT`, derivando `recipientId` de `@CurrentUser()` e paginando em paginas de 20.
- [x] Manter teste que confirma que um destinatario nao recebe pacotes de outro destinatario.
- [x] Criar `src/domain/order/application/use-cases/packet-list-by-deliverer.usecase.ts`; buscar somente pacotes cujo `delivererId` seja o ID autenticado.
- [x] Criar `src/infra/http/controllers/packet/packet-list-by-deliverer.controller.ts` e schema de paginacao; usar `@Roles("DELIVERER")` e nunca aceitar `delivererId` no query/body.
- [x] Registrar controller e caso de uso em `src/infra/http/http.module.ts`.
- [x] Criar `src/infra/http/controllers/packet/packet-list-by-deliverer.controller.e2e-spec.ts` cobrindo paginacao, sem token, papel incorreto e isolamento entre entregadores.
- [x] Corrigir `src/infra/http/schemas/packet-list-by-recipient.schema.ts` para aceitar somente pagina inteira finita maior ou igual a 1; cobrir `page=0`, decimal, texto e valor ausente nos testes E2E.

Critério de aceite: destinatario e entregador veem apenas seus proprios pacotes, com paginacao validada e identidade sempre derivada do JWT.

### Story 1.7: Expirar e revalidar tokens de acesso (P1)

**Estado: Concluida.** O TTL e configuravel em `JWT_ACCESS_TOKEN_TTL_SECONDS` (padrao de 900 segundos); a estrategia exige `exp`, confirma o usuario no banco e usa o papel atual. Tokens expirados, sem expiracao ou de contas excluidas sao rejeitados.

Arquivos verificados: `src/infra/auth/auth.module.ts`, `src/infra/auth/jwt.strategy.ts`, `src/infra/database/database.module.ts`, `src/infra/env/env.ts`, `.env.example`, `README.md`, `src/infra/http/controllers/auth/authenticate.controller.e2e-spec.ts`, `src/infra/http/controllers/profile/profile-get.controller.e2e-spec.ts` e `src/infra/http/controllers/user/user-list.controller.e2e-spec.ts`.

- [x] Definir um TTL finito para access tokens e aplica-lo na assinatura JWT; documentar o valor e a configuracao usada.
- [x] Na validacao do bearer token, confirmar que o usuario de `sub` ainda existe e obter seu papel atual do banco; nao autorizar usando somente `role` do payload.
- [x] Rejeitar tokens de usuarios excluidos; se o papel mudou, usar o papel atual para a autorizacao (um token antigo de ADMIN nao pode continuar tendo permissoes de ADMIN).
- [x] Adicionar E2E para token sem expiracao/expirado, usuario excluido e ADMIN rebaixado apos emissao do token; confirmar `401` para identidade invalida e `403` quando a conta existe mas ja nao tem o papel exigido.
- [x] Confirmar que tokens de usuarios validos continuam funcionando em rotas sem papel especifico e que login emite `exp`.

Critério de aceite: atendido. E2Es de perfil (4 testes), autenticacao e lista de usuarios (9 testes) e `npm run typecheck` passaram.

## Epic 2: Persistencia e destinos

Objetivo: concluir a camada de persistencia e tornar o cadastro/consulta/edicao de enderecos utilizavel por HTTP com politica de propriedade segura.

### Story 2.1: Validar repositorios Prisma de destinos e pacotes (P1)

**Estado: Concluida.** `PrismaDestinationsRepository` e `PrismaPacketsRepository` tem mappers, estao registrados e sao cobertos por testes de integracao com PostgreSQL. Os filtros por estado, cidade e bairro sao verificados, inclusive sem combinar estado com os outros filtros e com comparacao case-insensitive.

Arquivos verificados: `src/infra/database/prisma/repositories/prisma-destinations-repository.ts`, `src/infra/database/prisma/repositories/prisma-packets-repository.ts`, `src/infra/database/prisma/mappers/prisma-destination-mapper.ts`, `src/infra/database/prisma/mappers/prisma-packet-mapper.ts`, `src/infra/database/prisma/mappers/prisma-packet-details-mapper.ts`, `src/infra/database/database.module.ts`, `src/infra/database/prisma/repositories/prisma-destinations-repository.e2e-spec.ts` e `src/infra/database/prisma/repositories/prisma-packets-repository.e2e-spec.ts`.

- [x] Manter os adapters e bindings/exportacoes atuais no `DatabaseModule`.
- [x] Em `prisma-packets-repository.ts`, fazer a construcao do filtro de endereco considerar `state` mesmo quando `city` e `neighborhood` nao foram informados; padronizar comparacao de cidade/estado como case-insensitive.
- [x] Criar testes de integracao usando a base `-test` e o setup de `vitest.config.e2e.mts`; nao usar mocks para afirmar comportamento Prisma.
- [x] Testar em destinos: criar, buscar por ID, atualizar, excluir e comportamento para IDs inexistentes.
- [x] Testar em pacotes: criar, buscar por ID/detalhes/aguardando, buscar por destinatario/status/entregador, filtros cidade/estado/bairro, proximidade, paginacao, atualizar e excluir; verificar relacoes e mapeamento decimal de latitude/longitude.
- [x] Acrescentar caso de filtro somente `state`, paginacao vazia/limite e pacotes sem entregador para evitar regressoes.

Critério de aceite: os dois arquivos de integracao passam com PostgreSQL de teste; cada metodo das interfaces tem ao menos um cenario de sucesso e um de ausencia/filtro relevante.

### Story 2.2: Expor CRUD e listagem paginada de destinos (P1)

**Estado: Concluida.** CRUD administrativo e listagem paginada de destinos estao registrados em `HttpModule`; a resposta passa por presenter e possui DTO Swagger.

Arquivos verificados: controllers e schemas de destino em `src/infra/http/`, `DestinationListUseCase`, repositorio Prisma e testes E2E em `src/infra/http/controllers/destination/`.

- [x] Manter `POST /destinations` administrativo e conectado ao caso de uso de criacao.
- [x] Corrigir o controller de criacao para converter destinatario inexistente em `404` em vez de responder `400` generico.
- [x] Criar `GET /destinations/:id`, `PUT /destinations/:id` e `DELETE /destinations/:id`, usando os casos de uso existentes; registrar os controllers e providers em `src/infra/http/http.module.ts`.
- [x] Criar `DestinationListUseCase`, adicionar `findMany` a `DestinationsRepository` e implementar paginacao em `PrismaDestinationsRepository`; expor `GET /destinations?page=1` somente para ADMIN.
- [x] Validar UUIDs, campos obrigatorios nao vazios, ZIP/CEP conforme formato escolhido e latitude entre -90 e 90 / longitude entre -180 e 180; confirmar que o usuario vinculado existe e tem papel `RECIPIENT`.
- [x] Mapear destinatario inexistente para `404`, papel de destinatario invalido para `400` (ou `422`, se esse for o padrao definido) e testar ambos; nao responder `400` sem mensagem para qualquer erro do caso de uso.
- [x] Criar presenter/DTO para manter formato de resposta consistente e documentar os campos publicos no Swagger.
- [x] Criar E2E por rota cobrindo sucesso, payload invalido, destinatario/destino inexistente, `401`, `403`; documentar todos os casos no Swagger.
- [x] Acrescentar E2E para cobrir paginacao e comportamento da listagem em `DestinationListController`.

Critério de aceite: ADMIN consegue criar, listar, consultar, editar e excluir destino; demais papeis nao administram enderecos; entradas e respostas estao documentadas e testadas.

## Epic 3: Gestao de pacotes

Objetivo: expor o ciclo de vida do pacote com transicoes validas, isolamento entre entregadores/destinatarios e consultas uteis.

### Story 3.1: Expor criacao, consulta e exclusao de pacotes (P1)

**Estado: Concluida.** Criacao, consulta e exclusao de pacotes estao expostas por controllers registrados; presenters e DTOs descrevem os formatos publicos.

Arquivos verificados: casos de uso, presenters, DTOs, schemas e controllers/E2E de pacotes em `src/domain/order/application/` e `src/infra/http/`.

- [x] Criar `POST /packets` para ADMIN, validando UUID e existencia de `destinationId`; o status inicial deve ser `AWAITING_WITHDRAWAL` e nao deve ser escolhido pelo cliente.
- [x] Criar `GET /packets/:id`; ADMIN pode consultar qualquer pacote, RECIPIENT so pode consultar pacote ligado ao seu destino, e DELIVERER so pacote atribuido a ele.
- [x] Criar `DELETE /packets/:id` para ADMIN; retornar `404` se ausente e mapear conflito de relacao sem expor erro interno do Prisma.
- [x] Registrar casos de uso/controllers em `src/infra/http/http.module.ts` e aplicar presenter para formatar IDs/status.
- [x] Documentar contrato, papeis, codigos HTTP e erros no Swagger.
- [x] Criar E2E para sucesso, destino invalido, pacote inexistente, papel proibido e consulta cruzada entre destinatarios/entregadores.

Critério de aceite: criar/consultar/excluir e possivel por HTTP com autorizacao por papel e propriedade; nenhuma resposta vaza relacoes ou erros internos.

### Story 3.2: Expor transicoes de status com autorizacao (P1)

**Estado: Concluida.** As quatro transicoes estao expostas com politica por papel, validacao do estado anterior, comprovante obrigatorio na entrega e notificacao idempotente.

Arquivos verificados: quatro casos de uso de transicao e specs, controllers/schemas/E2E em `src/infra/http/` e storage em `src/infra/storage/`.

- [x] Usar esta matriz de autorizacao: `DELIVERER` pode retirar pacote em espera e entregar somente pacote retirado por ele; somente `ADMIN` pode marcar retorno e reabrir pacote para `AWAITING_WITHDRAWAL`.
- [x] Criar `POST /packets/:id/withdrawal`, `POST /packets/:id/delivered`, `POST /packets/:id/returned` e `POST /packets/:id/awaiting-withdrawal`; acoes de entregador devem obter o ID exclusivamente do JWT.
- [x] Revalidar papel do usuario no caso de uso de retirada; nao basta que exista um usuario com aquele ID.
- [x] Em retorno e reabertura, aplicar validacao de estado anterior e impedir transicoes repetidas/ilegais; manter remocao do `delivererId` quando o pacote volta a ficar sem atribuicao.
- [x] Fazer a entrega exigir o comprovante da Story 3.4 antes de persistir `DELIVERED`.
- [x] Registrar todos os casos de uso/controllers no modulo HTTP; mapear `ResourceNotFoundError`, pacote indisponivel e estado invalido para `404`, `409` ou `403` conforme causa.
- [x] Adicionar E2E para as quatro transicoes: sucesso, pacote inexistente, pacote indisponivel, papel proibido, entregador incorreto, estado invalido, repeticao e ausencia de foto.

Critério de aceite: somente transicoes da matriz sao persistidas; identidade do entregador nao vem do request; notificacoes/foto sao tratadas pelas stories proprias antes de concluir as transicoes dependentes.

### Story 3.3: Completar busca, filtros e listagens de pacotes (P1)

**Estado: Concluida.** Listagens para destinatario, entregador e administrador, incluindo pacotes aguardando, retornados e proximos, estao expostas com filtros e paginacao validados.

Arquivos verificados: repositorio e casos de uso de consulta em `src/domain/order/application/`, `PrismaPacketsRepository` e controllers/schemas/E2E em `src/infra/http/controllers/packet/` e `src/infra/http/schemas/`.

- [x] Preservar `GET /packets` para lista propria de RECIPIENT; criar `GET /packets/awaiting` para ADMIN/DELIVERER (acesso de entregador adicionado em `642bd3b`), `GET /deliverer/packets` para lista propria de DELIVERER e `GET /packets/returned` para ADMIN.
- [x] Para ADMIN, permitir busca operacional por `status` e `delivererId` em rota administrativa separada; para DELIVERER, sempre derivar `delivererId` do JWT e ignorar/rejeitar ID arbitrario.
- [x] Criar `PacketFetchReturnedUseCase` ou usar explicitamente a consulta generica por status, documentando uma unica fonte de comportamento para retornados.
- [x] Aceitar filtros `neighborhood`, `city`, `state`, `page`; aceitar `latitude`, `longitude` e `distance` somente na busca de proximidade. Validar valores e impedir combinacao ambigua de filtros.
- [x] Corrigir o filtro somente por `state` e alinhar normalizacao/case-insensitivity; manter todas as consultas paginadas em paginas de 20 com ordenacao estavel.
- [x] Registrar providers/controllers no modulo HTTP, documentar query params e adicionar testes de filtros isolados/combinados, bordas de paginacao, lista vazia e isolamento por entregador.

Critério de aceite: resultados e contagem da pagina refletem todos os filtros; entregador nunca consulta pacotes atribuidos a outro; ADMIN pode consultar status/entregador conforme contrato.

### Story 3.4: Exigir comprovante fotografico de entrega (P1)

**Estado: Concluida.** A entrega exige uma foto validada, armazena objeto privado em storage compativel com S3 e disponibiliza leitura autorizada por URL temporaria.

Arquivos verificados: schema Prisma e migration, entidade/mapper de pacote, caso de uso de entrega, providers de storage e controller E2E de upload.

- [x] Armazenar a imagem em bucket privado compativel com S3; nao gravar binario no PostgreSQL nem aceitar URL publica arbitraria. Configurar bucket/credenciais por variaveis de ambiente documentadas em `.env.example`.
- [x] Persistir no banco apenas a chave do objeto e metadados necessarios (tipo MIME, tamanho, data); adicionar migration e atualizar mapper.
- [x] Definir upload como multipart com limite de tamanho explicito e aceitar somente formatos de imagem permitidos, validando conteudo real alem da extensao/MIME declarado.
- [x] Gerar acesso de leitura temporario/autorizado; nao retornar credenciais nem URL permanente publica.
- [x] Alterar a transicao para `DELIVERED` para exigir upload valido antes da gravacao do status; remover objeto se a transacao nao for concluida ou documentar estrategia de compensacao.
- [x] Testar upload valido, formato/tamanho invalido, comprovante ausente, falha no storage, falha no banco e acesso ao comprovante por usuario sem autorizacao.

Critério de aceite: nao existe pacote `DELIVERED` sem comprovante persistido; leitura do comprovante e privada e os testes cobrem falha parcial entre storage e banco.

## Epic 4: Notificacoes

Objetivo: registrar e entregar ao destinatario um evento confiavel por alteracao de status, com leitura isolada por identidade.

### Story 4.1: Criar notificacao em cada transicao de pacote (P1)

**Estado: Concluida.** Entidade, repositorio Prisma e caso de uso criam notificacoes de forma transacional com as mudancas de status e suportam idempotencia.

Arquivos verificados: entidade em `src/domain/notification/enterprise/`, repositorio/casos de uso em `src/domain/notification/application/`, adapter/mapper Prisma, `DatabaseModule`, schema/migration e testes unitarios/E2E.

- [x] Definir o conteudo da notificacao por status (titulo, texto, pacote, destinatario e data) e criar entidade/use case/repositorio sem acoplar dominio ao Prisma.
- [x] Resolver o destinatario pelo destino do pacote; nao confiar em `recipientId` enviado pelo cliente.
- [x] Persistir mudanca de status e notificacao na mesma transacao PostgreSQL, para que ambas sejam gravadas ou nenhuma seja gravada.
- [x] Tornar a operacao repetivel: receber/propagar chave de idempotencia da transicao e impor unicidade no banco; uma repeticao da mesma solicitacao nao pode criar segunda notificacao.
- [x] Registrar `NotificationRepository` no `DatabaseModule` e criar testes unitarios e de integracao para cada status e falhas/retentativas.

Critério de aceite: toda transicao concluida produz exatamente uma notificacao para o destinatario; falha na criacao da notificacao tambem impede que a transicao seja considerada concluida.

### Story 4.2: Listar notificacoes e marcar como lidas (P2)

**Estado: Concluida.** `GET /notifications` pagina e filtra notificacoes do destinatario autenticado; `PATCH /notifications/:id/read` marca como lida de forma idempotente. IDs inexistentes e notificacoes de outro destinatario retornam o mesmo `404`, sem revelar a existencia do recurso.

Arquivos verificados: casos de uso/repositorio de notificacoes, controllers/schemas/E2E em `src/infra/http/controllers/notification/` e `src/infra/http/schemas/`, registrados em `HttpModule`.

- [x] Criar `GET /notifications?page=1` para `RECIPIENT`, derivando destinatario do JWT e retornando resultados mais recentes primeiro, com paginacao.
- [x] Criar `PATCH /notifications/:id/read`; alterar `readAt` somente para o dono e manter a operacao idempotente.
- [x] Retornar `404` para notificacao inexistente.
- [x] Retornar o mesmo `404` quando o ID pertencer a outro destinatario, sem revelar a existencia do recurso.
- [x] Cobrir E2E para pagina, filtros de leitura, repeticao, papeis, ausencia de token e tentativa de acesso cruzado; documentar as rotas no Swagger.

Critério de aceite: um destinatario lista e altera apenas as proprias notificacoes; paginacao e estado de leitura sao persistidos e testados; ausencia e propriedade alheia retornam o mesmo `404`.

## Epic 5: Documentacao e verificacao da API

Objetivo: garantir que OpenAPI descreve exatamente a API e que os comandos de verificacao dao um sinal confiavel de regressao.

### Story 5.1: Completar e verificar Swagger/OpenAPI (P1)

**Estado: Concluida.** Swagger esta ativo em `/api`, a descricao geral foi ampliada e as respostas de usuarios, autenticacao, destinos, pacotes e notificacoes possuem DTOs. O teste E2E consulta `/api-json` e valida o corpo de `POST /destinations`, o parametro UUID de `DELETE /users/{id}`, campos nullable como string, autenticacao Bearer, ausencia de propriedades secretas em `UserResponseDto` e a versao sincronizada com `package.json`.

Arquivos existentes: `src/infra/main.ts`, `src/infra/swagger.ts`, controllers em `src/infra/http/controllers/`, DTOs em `src/infra/http/dtos/`, schemas em `src/infra/http/schemas/` e `test/swagger.e2e-spec.ts`.

- [x] Manter titulo/versao, autenticacao Bearer, descricao da API e interface Swagger em `/api`.
- [x] Sincronizar `info.version` do OpenAPI com a versao de `package.json`.
- [x] Documentar respostas e DTOs de rotas de usuario, perfil, autenticacao, destino, pacote e notificacao; manter schemas de request/query.
- [x] Corrigir os campos documentados divergentes, incluindo `newPassword` e seu minimo de 6 caracteres.
- [x] Documentar papel, autorizacao e erros aplicaveis nas rotas expostas; adicionar documentacao junto das novas rotas.
- [x] Adicionar teste que consulta `/api-json` e verifica rotas essenciais, corpo e parametros, campos nullable, Bearer auth, versao e ausencia de propriedades secretas.

Critério de aceite: teste de contrato confirma que o documento OpenAPI corresponde as rotas e payloads, representa corretamente campos nullable e reflete a versao atual do projeto; Swagger UI carrega em `/api`. `npm run test:e2e -- --maxWorkers=1` passou com o teste de contrato incluido.

### Story 5.2: Completar E2E e estabilizar verificacoes (P1)

**Estado: Concluida.** A suite completa foi executada na linha de base de 2026-11-30: 37 arquivos/137 testes unitarios e 39 arquivos/231 testes E2E passaram; typecheck e build tambem passaram.

Arquivos verificados: testes `*.e2e-spec.ts` sob `src/infra/http/controllers/`, `test/setup.e2e.ts`, `vitest.config.e2e.mts` e `vitest.config.mts`.

- [x] Corrigir a ordenacao/paginacao de usuarios para ter desempate estavel (por exemplo, `createdAt` e `id`) e atualizar o repositorio in-memory para seguir o mesmo contrato; nao relaxar a assercao para mascarar resultado nao deterministico.
- [x] Criar/expandir E2E para as rotas de pacote e notificacoes, incluindo validacao, erros, autorizacao e isolamento de propriedade.
- [x] Cobrir senha e perfil com identidade JWT, ausencia de hashes, troca propria, reset ADMIN e payload invalido.
- [x] Cobrir ausencia de token para rotas de perfil e reset de senha, alem de papeis incorretos.
- [x] Cobrir usuario inexistente e UUID invalido nas rotas administrativas de usuario.
- [x] Cobrir em E2E as regras corrigidas da criacao de destinos: ID de usuario existente que nao e `RECIPIENT`, destinatario inexistente e coordenadas fora dos limites.
- [x] Cobrir em E2E paginacao, filtros invalidos/validos e pagina padrao nas listagens de pacotes.
- [x] Cobrir emissao/validade do token, papel alterado e usuario excluido conforme Story 1.7.
- [x] Manter `test/setup.e2e.ts` exigindo banco com nome terminado em `-test`, aplicando migrations e limpando tabelas antes de cada teste.
- [x] Manter factories e testes deterministas, incluindo desempate estavel nas listagens.
- [x] Executar `npm run typecheck`, `npm run test`, `npm run test:e2e -- --maxWorkers=1` e `npm run build`; as suites completas passaram na auditoria de 2026-11-30.

Critério de aceite: typecheck, testes unitarios, E2E e build passam em ambiente configurado; todas as rotas implementadas tem cobertura dos caminhos de autorizacao e erros relevantes; testes E2E nao tocam banco que nao termine em `-test`.

## Epic 6: Documentacao para desenvolvimento

Objetivo: permitir que alguem clone, configure, migre, execute e teste o projeto seguindo apenas o README e `.env.example`.

### Story 6.1: Alinhar README com o estado real e documentar setup (P2)

**Estado: Concluida.** README reflete as rotas da base `v1.2.2`, regras de acesso, autenticacao, storage, notificacoes, configuracao local, provisionamento inicial e uso seguro de banco E2E.

Arquivos verificados/atualizados: `README.md`, `.env.example`, `package.json`, `prisma.config.ts`, `vitest.config.e2e.mts` e `test/setup.e2e.ts`.

- [x] Manter URL `https://github.com/Robson16/fast-feet-api.git`, comando `npm run dev`, porta `3333` e Swagger `http://localhost:3333/api`.
- [x] Substituir listas obsoletas de features por rotas e funcionalidades atualmente expostas.
- [x] Documentar Node.js `>=20.10.0`, instalacao, `.env.example`, chaves JWT RS256 e conexao PostgreSQL/LocalStack.
- [x] Documentar comandos de instalacao, migracao, seed, desenvolvimento, typecheck, testes, E2E e build.
- [x] Explicar que E2E requer `.env.test.local` apontando para banco descartavel terminado em `-test`; o setup aplica migrations e limpa as tabelas.
- [x] Documentar provisionamento do primeiro ADMIN com `APP_ADMIN_CPF` e `APP_ADMIN_PASSWORD`, comportamento idempotente do seed e cuidados para nao versionar dados pessoais/segredos.
- [x] Atualizar regras de negocio e papeis; manter README e Swagger consistentes.

Critério de aceite: uma pessoa sem contexto previo consegue iniciar API, migrations, admin inicial e suites de teste seguindo os passos publicados, e a lista de features nao promete rotas inexistentes.

## Epic 7: Evolucao de CRUD, filtros e contratos para Web e Mobile

Objetivo: eliminar chamadas N+1, suportar paginacao/filtros reais no painel administrativo (`fast-feet-web`) e completar o ciclo operacional de pacotes, usuarios, destinos e notificacoes.

### Story 7.1: Permitir editar destino e entregador do pacote pelo Admin (P0)

**Estado: Parcial.** Scaffold de `PUT /packets/{id}` criado no working tree (`packet-edit.usecase.ts`, `packet-edit.controller.ts`, `packet-edit.schema.ts` e registro em `http.module.ts`); pendente integrar `TransactionManager`, confirmar checagem real de `role` no use case, validar compilacao/Swagger e cobrir em testes unitarios e E2E.

Arquivos em trabalho: `src/domain/order/application/use-cases/packet-edit.usecase.ts`, `src/infra/http/controllers/packet/packet-edit.controller.ts`, `src/infra/http/schemas/packet-edit.schema.ts`, `src/infra/http/http.module.ts`.

- [x] Criar `PUT /packets/{id}` (restrita a `ADMIN`, com `Idempotency-Key` opcional) permitindo alterar `destinationId` e/ou `delivererId` (`string | null`) em pacotes `AWAITING_WITHDRAWAL` ou `WITHDRAWN`, bloqueando `DELIVERED` e `RETURNED` com `409` (exigir ao menos um campo no body).
- [x] Definir regras de transicao no caso de uso: atribuir `delivererId` em `AWAITING_WITHDRAWAL` move para `WITHDRAWN` (preenchendo `withdrawnAt`); passar `delivererId: null` em `WITHDRAWN` desatribui e volta para `AWAITING_WITHDRAWAL` (limpando `withdrawnAt`); reatribuir entregador em `WITHDRAWN` atualiza `delivererId` e `withdrawnAt`.
- [ ] Envolver atualizacao do pacote e criacao de notificacao (nas transicoes de status e, se aplicavel, troca de destinatario/destino) no `TransactionManager` do projeto e validar leitura correta de `deliverer.role` (`DELIVERER`).
- [ ] Confirmar mapeamento de erros (`400` UUID/body/papel invalido, `401`, `403`, `404` pacote/destino/entregador ausente, `409` status `DELIVERED`/`RETURNED`), `type: "string"` no `@ApiParam` e retorno `200` com `PacketEnvelopeResponseDto`.
- [ ] Cobrir em testes unitarios e E2E todos os cenarios acima (incluindo idempotencia e rollback em caso de falha na notificacao).

Critério de aceite: `ADMIN` consegue corrigir destino e atribuir, reatribuir ou desatribuir entregador em pacotes `AWAITING_WITHDRAWAL` ou `WITHDRAWN` sem apagar o pacote, com transacao atomica, notificacoes consistentes e contrato documentado no OpenAPI.

### Story 7.2: Expor resumo operacional para o Dashboard Admin (P1)

**Estado: Parcial.** `PacketSummaryResponseDto` adicionado em `src/infra/http/dtos/packet-response.dto.ts`; pendente implementar repositorio, caso de uso, controller e testes.

- [x] Definir `PacketSummaryResponseDto` (`awaitingWithdrawal`, `withdrawn`, `delivered`, `returned`, `total`).
- [ ] Criar `GET /admin/packets/summary` restrita a `ADMIN` usando agregacao SQL (`groupBy`/`count`) no Prisma.
- [ ] Suportar filtros opcionais de periodo (`from`/`to`) e/ou localidade (`state`, `city`, `neighborhood`).
- [ ] Opcionalmente incluir totais adicionais uteis para o painel (ex.: entregas concluidas hoje/no mes e devolvidos pendentes de reabertura).
- [ ] Registrar no `HttpModule`, documentar no OpenAPI e cobrir `401`, `403`, filtros e base vazia em E2E.

Critério de aceite: o dashboard administrativo carrega todos os indicadores em uma unica requisicao com agregacao no banco.

### Story 7.3: Registrar timestamps de ciclo de vida, metadados do comprovante e motivo de devolucao (P1)

**Estado: Parcial.** Campos adicionados ao schema/migration, entidade, value object `PacketDetails`, mappers, presenter e DTOs; pendente atualizar os quatro use cases de transicao, `PacketDetailsPresenter`, `include` no repositorio e testes.

Arquivos em trabalho: `prisma/schema.prisma`, `prisma/migrations/20261229200810_add_packet_lifecycle_fields_and_indexes/`, `src/domain/order/enterprise/entities/packet.ts`, `src/domain/order/enterprise/entities/value-objects/packet-details.ts`, `src/infra/database/prisma/mappers/prisma-packet-mapper.ts`, `src/infra/database/prisma/mappers/prisma-packet-details-mapper.ts`, `src/infra/http/presenters/packet-presenter.ts`, `src/infra/http/dtos/packet-response.dto.ts`.

- [x] Adicionar `withdrawnAt`, `deliveredAt`, `returnedAt` e `returnReason` em `prisma/schema.prisma` com indices (`[role, createdAt]`, `[status, createdAt]`, `[delivererId, createdAt]`, `[destinationId]`, `[recipientId]`, `[addressState, addressCity, addressNeighborhood]`).
- [x] Criar migration `20261229200810_add_packet_lifecycle_fields_and_indexes` (incluindo backfill para pacotes existentes no seed/banco e `prisma generate`).
- [x] Atualizar `Packet`, `PacketDetails`, `PrismaPacketMapper`, `PrismaPacketDetailsMapper`, `PacketPresenter` e `PacketResponseDto`/`PacketDetailsDto` (incluindo `delivererName`, `destinationTitle` e `PacketDeliveryPhotoMetadataDto`).
- [ ] Incluir `deliverer: { select: { name: true } }` nas consultas de detalhes de `PrismaPacketsRepository` e atualizar `PacketDetailsPresenter` para serializar os novos campos (tratando `addressCountry` como string nao-nula).
- [ ] Atualizar os use cases e controllers de transicao: preencher `withdrawnAt` em `withdrawal`, `deliveredAt` em `delivered`, `returnedAt` e `returnReason` opcional (`body.reason`) em `returned` (incluindo na notificacao quando informado) e limpar campos ao reabrir em `awaiting-withdrawal`.
- [ ] Atualizar factories e cobrir em testes unitarios, integracao Prisma e E2E (incluindo compatibilidade com registros antigos).

Critério de aceite: o detalhe do pacote distingue claramente criacao, retirada, entrega e devolucao, e informa metadados do comprovante sem expor a chave interna do bucket nem credenciais.

### Story 7.4: Padronizar metadados de paginacao e enriquecer listagens (evitar N+1) (P0)

**Estado: Parcial.** `PacketListItemDto` e campos `total`/`totalPages` adicionados a `PacketListResponseDto` em `src/infra/http/dtos/packet-response.dto.ts`; pendente implementar nos repositorios, casos de uso, presenters, demais DTOs e testes.

- [x] Definir `PacketListItemDto` (`recipient`, `destinationTitle`, `addressNeighborhood`, `addressCity`, `addressState`, `delivererName` e `distanceMeters` opcional) e adicionar `total`/`totalPages` a `PacketListResponseDto`.
- [ ] Adicionar `total` e `totalPages` (e opcionalmente `perPage` configuravel entre `1` e `100`, padrao `20`) em `GET /users`, `GET /destinations`, `GET /packets`, `GET /deliverer/packets`, `GET /deliverer/packets/nearby`, `GET /packets/awaiting`, `GET /packets/returned`, `GET /admin/packets` e `GET /notifications`.
- [ ] Retornar `page`, `perPage` e `unreadCount` em `GET /notifications`.
- [ ] Atualizar queries Prisma (`include`/`select` sem N+1), presenters e DTOs para enriquecer todas as listagens de pacotes (mais `distanceMeters` em `GET /deliverer/packets/nearby`) e `DestinationResponseDto` (ou DTO de listagem) com `recipientName`.
- [ ] Manter contratos existentes compativeis com `fast-feet-mobile` (`v0.1.3`) ou, caso haja mudanca estrutural/breaking change (ex.: `{ data, meta }`), documentar para alinhamento na branch do mobile e bump major (`v2.0.0`).
- [ ] Cobrir queries, ordenacao estavel, `total`/`totalPages` e campos enriquecidos em testes de integracao Prisma e E2E.

Critério de aceite: cada tabela no web e cada aba no mobile renderiza em uma unica chamada HTTP com paginacao exata (`total` e `totalPages`).

### Story 7.5: Expandir filtros e busca em usuarios, destinos e pacotes (P1)

**Estado: Pendente.**

Contexto: `GET /users` e `GET /destinations` aceitam somente `page`, dificultando popular selects no formulario de novo pacote e filtrar tabelas no admin; `GET /deliverer/packets` e `GET /packets` nao filtram por `status`.

- [ ] `GET /users`: adicionar `role` (`ADMIN | DELIVERER | RECIPIENT`) e `search` (busca case-insensitive por nome, e-mail ou CPF sem mascara).
- [ ] `GET /destinations`: adicionar `recipientId` (UUID), `state`, `city`, `neighborhood` e `search` (titulo, rua ou CEP).
- [ ] `GET /admin/packets`: adicionar `search` (prefixo/ID do pacote, nome do destinatario ou rua), `createdFrom`/`createdTo` (ISO date) e `sortOrder` (`asc | desc`).
- [ ] `GET /packets` (destinatario) e `GET /deliverer/packets` (entregador): adicionar filtro opcional por `status` (mantendo isolamento pelo JWT).
- [ ] Validar todos os novos query params via Zod, documentar no OpenAPI e cobrir combinacoes e valores invalidos (`400`) em E2E.

Critério de aceite: o admin consegue selecionar apenas `RECIPIENT` ao criar destino, filtrar destinos pelo destinatario ao criar pacote e buscar registros por texto/status sem carregar paginas inteiras no cliente.

### Story 7.6: Completar operacoes auxiliares de UX e infraestrutura (P2)

**Estado: Pendente.**

- [ ] Retornar o recurso criado (`201`) com envelope padrao em `POST /users` (`UserDetailsResponseDto`) e `POST /destinations` (`DestinationDetailsResponseDto`), alinhando com `POST /packets` (`PacketEnvelopeResponseDto`).
- [ ] Criar `PATCH /notifications/read-all` (`RECIPIENT`) para marcar todas as notificacoes do usuario autenticado como lidas de forma idempotente (`204` ou `{ updatedCount }`).
- [ ] Criar `GET /health` (`@Public()`) verificando conectividade basica com PostgreSQL (e status do servico) para Docker/deploy/diagnostico local.
- [ ] Avaliar rota `GET /recipient/destinations` (somente leitura, derivada do JWT) para futura area de enderecos do destinatario no mobile.
- [ ] Avaliar estrategia de sessao para `fast-feet-web` e mobile: manter access token com TTL configuravel (`JWT_ACCESS_TOKEN_TTL_SECONDS`, padrao 900s, ate 24h) ou implementar `POST /auth/refresh` + revogacao/logout server-side.
- [ ] Revisar configuracao de CORS em `src/infra/main.ts` (variavel `CORS_ORIGIN`) caso clientes web acessem a API fora de um proxy server-side.

Critério de aceite: novas rotas possuem schema, autorizacao, docs Swagger e testes E2E; decisao sobre refresh token e CORS fica registrada no `README.md`.

## Epic 8: Ajustes de consistencia, integridade e OpenAPI

Objetivo: corrigir inconsistencias encontradas na auditoria de `api.json`, `BACKLOG.md` e `README.md` e blindar regras de exclusao/conflito.

### Story 8.1: Blindar integridade referencial e regras de conta em exclusoes/edicoes (P0)

**Estado: Parcial.** `onDelete: Restrict` adicionado em `Packet.deliverer` no `prisma/schema.prisma` e na migration; pendente mapeamento de `P2003` -> `409`, protecao do ultimo `ADMIN`, conflito em `PUT /profile` e testes E2E.

- [x] Explicitar `onDelete: Restrict` na relacao opcional `Packet.deliverer` em `prisma/schema.prisma` (evitando `SetNull` silencioso e perda de historico ao excluir entregadores).
- [ ] Mapear violacoes de foreign key do Prisma (`P2003`) e/ou validar antes da operacao em `DELETE /destinations/{id}` e `DELETE /users/{id}`, retornando `409 Conflict` com mensagem clara quando houver pacotes ou destinos vinculados (no mesmo padrao ja documentado em `DELETE /packets/{id}`).
- [ ] Tratar e documentar conflito de e-mail duplicado (`409`) em `PUT /profile`.
- [ ] Impedir autoexclusao ou rebaixamento do ultimo usuario com papel `ADMIN` em `DELETE /profile`, `DELETE /users/{id}` e `PUT /users/{id}` (retornar `409`), evitando deixar o sistema sem administrador.
- [ ] Confirmar politica de `DELETE /users/{id}` para entregadores com pacotes `WITHDRAWN` ou `DELIVERED` (bloquear com `409` ou definir estrategia explicita de anonimizacao/desativacao).
- [ ] Cobrir todos os cenarios acima em E2E (sem vazar erros internos do Prisma/`500`).

Critério de aceite: nenhuma exclusao ou atualizacao com vinculo ativo ou conflito unico retorna `500`; o sistema nunca fica sem ao menos um `ADMIN`.

### Story 8.2: Corrigir divergencias de contrato no OpenAPI (`/api-json`) (P1)

**Estado: Parcial.** `addressCountry` alinhado como nao-nulo em `PacketDetailsDto` e `PrismaPacketDetailsMapper`, e `PUT /packets/{id}` ja declara `type: "string"` no `@ApiParam`; demais ajustes pendentes.

- [x] Alinhar `addressCountry` como `string` nao-nulo entre `DestinationResponseDto`, `PacketDetailsDto` e `PrismaPacketDetailsMapper` (matching `prisma/schema.prisma`).
- [ ] `addressComplement`: como a coluna e `String` nao-nula no Prisma, manter `type: "string"` nao-nulo em `DestinationResponseDto` e `PacketDetailsDto`, normalizar entrada opcional para `""` e documentar `default: ""` em `POST /destinations` / `PUT /destinations/{id}` (ou alterar coluna para `String?` via migration caso deseje `null`).
- [ ] Path params `:id`: adicionar `type: "string"` onde consta apenas `format: "uuid"` (`GET /users/{id}`, `GET /destinations/{id}`, `DELETE /destinations/{id}`, `GET /packets/{id}`, `DELETE /packets/{id}`, `POST /packets/{id}/withdrawal`, `/returned` e `/awaiting-withdrawal`), e adicionar `format: "uuid"` + `description` em `PUT /users/{id}` e nos query params `recipientId`/`delivererId` de `GET /admin/packets`.
- [ ] Documentar respostas ausentes nos controllers:
  - `PUT /profile`: adicionar `401`, `404` e `409`.
  - `DELETE /profile`: adicionar `401` e `409`.
  - `GET /users/{id}` e `GET /destinations/{id}`: adicionar `400` (UUID invalido).
  - `PUT /users/{id}`: adicionar `401` e `403`.
  - `DELETE /users/{id}` e `DELETE /destinations/{id}`: adicionar `409` (conflito de vinculo).
  - `GET /packets/{id}` e `GET /packets/{id}/delivery-photo`: confirmar se nao-dono retorna `404` ou `403` e deixar explicito na descricao/responses (no mesmo padrao claro de `PATCH /notifications/{id}/read`).
- [ ] `PUT /destinations/{id}`: alinhar constraints OpenAPI com `POST /destinations` (`minLength`, `pattern` de `addressZipCode`, `minimum`/`maximum` de `latitude`/`longitude`) e padronizar exemplos (evitar mistura de `Brazil`/`00000-000` no `POST` e `USA`/`NY`/`10001-123` no `PUT`).
- [ ] `GET /packets/awaiting` e `GET /packets/returned`: detalhar papeis permitidos (`ADMIN`/`DELIVERER` em awaiting; `ADMIN` em returned) e mensagens descritivas de `400`/`401`/`403`.
- [ ] Definir `ErrorResponseDto` padrao (`statusCode`, `message`, `error`) em `components.schemas`, preencher `tags` e `servers` (ex.: `http://localhost:3333`) e expandir `test/swagger.e2e-spec.ts` para validar essas regras e os novos DTOs (inclusive `deliveryPhoto` nullable no OpenAPI 3.0).

Critério de aceite: `/api-json` reflete exatamente os codigos HTTP, nulabilidade e validacoes reais da API, sem divergencia entre `POST` e `PUT` ou entre `DestinationResponseDto` e `PacketDetailsDto`.

### Story 8.3: Sincronizar `BACKLOG.md`, `README.md` e release (P2)

**Estado: Parcial.** `BACKLOG.md` revisado (Stories 1.5 e 2.2 corrigidas, base `v1.2.2` + commits posteriores documentados e Epics 7/8 alinhados ao working tree); pendente validacao final, atualizacao do `README.md` e geracao da release.

- [x] Atualizar divergencias antigas no `BACKLOG.md` (`PUT /profile`, `PUT /destinations/:id`, linha de base de `2026-11-30` e registro dos commits `642bd3b`, `e72fc02`, `4b06ca3` e `d1c2460`).
- [ ] Conferir no disco o arquivo `src/domain/user/application/use-cases/user-change-password.usecase.ts.ts` (extensao duplicada citada na Story 1.5) e corrigir o nome ou ajustar a referencia.
- [ ] Atualizar `README.md` e `.env.example` com as novas rotas/filtros/regras dos Epics 7 e 8 e documentar o uso de `AWS_ENDPOINT="http://<IP-LOCAL>:4566"` no Wi-Fi ou `adb reverse tcp:4566 tcp:4566` via USB para testar comprovantes no mobile em celular fisico.
- [ ] Executar verificacoes finais (`npm run typecheck`, `npm run test`, `npm run test:e2e -- --maxWorkers=1`, `npm run build`), atualizar o `api.json` (se versionado) e alinhar a branch do `fast-feet-mobile` antes do merge.
- [ ] Publicar proxima release via `commit-and-tag-version` (`v1.3.0` se apenas aditiva ou `v2.0.0` caso haja `BREAKING CHANGE:`), observando que o commit `641da41` (`chore(release): 1.2.2`) esta sem tag `v1.2.2` no `git log`.

Critério de aceite: `BACKLOG.md`, `README.md`, `CHANGELOG.md`, `package.json` e `api.json` estao 100% alinhados entre si.
