# Histórico de versões e melhorias — Mapa de Calor de Ocupação

> **Ambiente oficial:** https://mapa-de-calor.web.app
> **Última atualização deste documento:** 26/11/2026 — commit `7aec6e7`
> **Base:** histórico completo do Git (32 commits, 8 versões) + estado atual da aplicação.

---

## 1. Visão geral

O **Mapa de Calor de Ocupação** evoluiu de um MVP de visualização para uma aplicação
operacional completa de gestão de capacidade, com autenticação corporativa, banco em tempo
real, perfis de acesso, auditoria, importação/exportação de planilha e edição direta no mapa.

| Item | Situação atual |
|------|----------------|
| Versões entregues | **8** (v1.0 a v1.7) |
| Commits | **32** |
| Stack | React + Vite + TypeScript, Tailwind CSS, date-fns, ExcelJS, Firebase (Hosting, Auth OIDC, Cloud Firestore), Vitest |
| Testes automatizados | **46** passando |
| Publicação | Firebase Hosting — https://mapa-de-calor.web.app |
| Repositório | GitHub (`josefelipee/mapa-de-calor`) — código e histórico, não é ambiente de execução |

---

## 2. Linha do tempo

| Versão | Data | Commits | Destaques | Suíte no fechamento |
|--------|------|:-------:|-----------|:-------------------:|
| **v1.0** | 07/10/2026 | 1 | MVP do mapa de calor (React + Vite + TS) | — |
| **v1.1** | 08/10/2026 | 6 | Blocos semestrais, gráfico lateral, exportação Excel, camada de dados, multiselect de projeto | — |
| **v1.2** | 09/10/2026 | 10 | STATUS_REGISTRO, drag & drop, filtro de Tipo, login redesenhado, migração Firebase, auditoria | — |
| **v1.3** | 13/10/2026 | 6 | Perfis simplificados, Cloud Functions, assinatura pós-login, admin bootstrap | — |
| **v1.4** | 15/10/2026 | 2 | Nova Alocação (criação) e ajuste de exportação | — |
| **v1.5** | 19/10/2026 | 2 | CANAL, importação em massa, exportação com 19 colunas, identidade no header | 38 |
| **v1.6** | 21/10/2026 | 4 | Ações recolhidas, contador de alocações distintas, drag por canal, badge GETV | 43 |
| **v1.7** | 26/11/2026 | 1 | Grade anual completa e arraste para qualquer data | 46 |

---

## 3. Versões em detalhe

### v1.0 — MVP (07/10/2026)

- Aplicação **React + Vite + TypeScript** com mapa de calor por **semana do ano** e **dia da semana**.
- Carga da base `Tabela1` convertida para JSON e cálculo de ocupação sobre capacidade fixa **102**.
- Faixas de cor por percentual e legenda.

### v1.1 — Visualização e exportação (08/10/2026)

- **Dois blocos semestrais** lado a lado (jan–jun / jul–dez).
- **Gráfico lateral por semana** com escala de cor relativa e destaque/scroll da semana no mapa.
- **Filtro de projeto** (primeira versão) e métricas semanais **Total / Média / Pico**.
- **Visão Detalhada** da célula (Top 6 projetos + “Outros N”).
- Abas no **Drawer** (Resumo e Registros) e correção das faixas de cor.
- **Logo institucional** no cabeçalho.
- **Exportação Excel** da base completa com ExcelJS (Excel Table, autofiltro, cabeçalho congelado).
- **Camada `DataRepository`** desacoplando componentes do acesso a dados.
- Modelo explícito do multiselect de projeto: **Todos / Personalizado / Nenhum**, com ações fixas.

### v1.2 — Operação no mapa (09/10/2026)

- **Dropdown de projetos via Floating UI** (portal + autoUpdate): sempre visível em qualquer zoom.
- Layout do dropdown com **ações e busca fixas** e apenas a lista com rolagem.
- **STATUS_REGISTRO (ATIVO/INATIVO)** com inativação lógica, sem apagar registros.
- **Contador de registros exibidos** reagindo a todos os filtros.
- **Drag & drop** para mover uma alocação entre dias (altera somente a `DATA`), com confirmação.
- **Filtro de Tipo** multiselect e ajustes da ficha do registro (campos ocultos e DURAÇÃO).
- **Redesenho da tela de login** (card em duas colunas com identidade do produto).
- **Migração para Firebase**: Hosting oficial, Cloud Firestore e **OIDC corporativo**.
- Firebase consolidado como ambiente oficial; GitHub Pages removido do fluxo de publicação.
- **Auditoria de alterações** e **gestão de editores** (roles, Cloud Functions, Rules e histórico).
- Atualização da lista de editores e fallback temporário de papel por e-mail.

### v1.3 — Perfis, Functions e estabilidade (13/10/2026)

- Runtime das Functions atualizado para **Node.js 22**.
- **Modelo simplificado de perfis** (`usuarios/{uid}.perfil`) como fonte de verdade;
  remoção de callables, claims, solicitações e seed.
- **Auditoria de acessos** em `historicoAcessos`.
- `firebase-functions` v7 e `getFirestore(app, databaseId)` explícito para o banco nomeado.
- **Admin bootstrap** por UID (ana.massocato).
- Assinatura das ocupações **recriada após autenticação** (sem depender de F5) e erro de leitura
  sem loading infinito.
- Logs minimalistas de auditoria e deploy de Functions via Firebase CLI.

### v1.4 — Criação de alocação (15/10/2026)

- **Nova Alocação** para **editor/admin**:
  - botão global na barra de filtros;
  - botão contextual no Drawer;
  - clique em **célula vazia** do mapa (abre o formulário já com a data).
- Auditoria de **CREATE** e aviso quando o novo registro não fica visível com os filtros atuais.
- Exportação: `hora2` / `horaOrcada` nulos passam a sair como `-` (baixa manual).

### v1.5 — Canais e carga em massa (19/10/2026)

- **Identidade “GESTÃO DE CAPACIDADE TÉCNICA”** ao lado do nome no header.
- **Coluna CANAL** no modelo, na ficha, na exportação e como **filtro multiselect**.
- **Exportação com 19 colunas** (16 originais + `STATUS_REGISTRO` + `CANAL` + `ID_REGISTRO`).
- **Importação em massa da planilha** direto na aplicação, com auditoria de todos os campos.

### v1.6 — Usabilidade de filtros e integridade do drag (21/10/2026)

- **Ações recolhidas** atrás do botão **“Ações”** (chevron), em painel inline:
  - `+ Nova alocação` e `Importar planilha` (editor/admin);
  - `Exportar Excel` (todos os perfis).
- Subtítulo do mapa alterado para **“Ocupação diária.”**.
- **TIPO inicia sem `SEM CONTROLE`** (o usuário pode reincluir quando quiser).
- **Contador “Registros exibidos”** passa a contar **alocações distintas**, não linhas:
  - chave `DT_HR_INICIO_RECURSO + PROJETO + SITE + CANAL`;
  - fallback ao `id` quando o início está vazio;
  - mapas, métricas, tooltip e exportação continuam com uma linha por dia.
- **Deploy** passou a usar token da **service account** (`google-auth-library`) em vez de
  `gcloud auth`, eliminando falhas de DNS/timeout na publicação.
- **Correção do drag & drop**: passa a respeitar o **filtro de CANAL**. Com Canal = SPORTV e
  Projeto = NFL, somente SPORTV se move; GETV permanece na data original.
- **Badge de CANAL na aba Registros** do Drawer: **GETV em azul**, demais canais em cinza,
  sem badge quando o canal está vazio.

### v1.7 — Grade anual completa (26/11/2026)

- O mapa mantém **todas as semanas e todos os dias do período** visíveis, mesmo sem registros
  do projeto filtrado.
- **Células vazias** continuam disponíveis:
  - recebem **arraste** de alocação (editor/admin com um único projeto selecionado);
  - mostram o **“+”** para nova alocação ao passar o mouse;
  - exibem a data no tooltip nativo.
- Dias **fora da Data Inicial/Final** são exibidos desabilitados (sem interação).
- O mês de cada linha é determinado pelo **primeiro dia da semana dentro do período**.
- Vale para **qualquer produto/projeto**: o período define a grade; os filtros definem apenas
  o que aparece preenchido.
- Novos testes: semanas vazias no intervalo, ano inteiro com um único dia de dados e não
  duplicação na virada de ano.

---

## 4. Melhorias por área

### Mapa e visualização
- Dois blocos semestrais com cabeçalhos de mês e colunas SEG–DOM.
- Visão **Macro** (percentual) e **Detalhada** (Top 6 projetos + Outros).
- Faixas de cor: 0–80% verde, 81–100% amarelo, 101–120% laranja, >120% vermelho.
- **Tooltip** com Floating UI (flip/shift, nunca sai da viewport).
- **Gráfico lateral** por semana com Total/Média/Pico, escala relativa e clique para destacar.
- **Grade anual completa** com semanas e dias vazios visíveis e arrastáveis.
- Correção das faixas de cor e refino do layout detalhado.

### Filtros
- Data inicial / data final.
- **Projeto/Conteúdo** multiselect pesquisável (Todos / Personalizado / Nenhum).
- **Tipo** multiselect, iniciando sem `SEM CONTROLE`.
- **Canal** multiselect.
- **Status do registro**: ATIVO / INATIVO / TODOS (padrão ATIVO).
- Listas de projetos e canais calculadas sem aplicar o próprio filtro.
- Dropdowns sempre visíveis (Floating UI) e com ações/busca fixas.

### Registros e Drawer
- Abas **Resumo**, **Registros** e **Histórico**.
- Edição da ficha completa, inativação lógica e criação de nova alocação.
- **Badge de CANAL** na lista (GETV azul).
- Histórico de alterações por dia e por registro.

### Movimentação (drag & drop)
- Arrastar move **apenas a DATA**, preservando todos os demais campos.
- Move exatamente o que está visível: **data + tipo + status + projeto + canal**.
- Confirmação com a quantidade de registros afetados.
- Destino pode ser qualquer dia do período, inclusive semanas sem registros.
- Habilitado para **editor/admin** com **exatamente um projeto** selecionado.

### Dados, exportação e importação
- Camada `DataRepository` (Firestore em tempo real; implementação local de referência).
- Exportação da **base completa** em Excel (19 colunas, Excel Table `Tabela1`, autofiltro,
  cabeçalho congelado, datas e números tipados, `ID_REGISTRO`).
- **Importação em massa** da planilha pela própria interface, com auditoria.
- `semana`, `dia` e `mes` sempre recalculados a partir de `data`.

### Acessos e auditoria
- Perfis **admin / editor / visualizador**.
- Admin bootstrap por UID; promoção a editor pela engrenagem (“Gerenciar acessos”).
- Rules usam `usuarios/{uid}.perfil` como fonte de verdade (revogação imediata).
- **Auditoria** de alterações (`historicoAlteracoes`) e de permissões (`historicoAcessos`)
  via Cloud Functions (triggers), sem callables.
- Metadados de operação (`atualizadoPor`, `atualizadoPorUid`, `atualizadoEm`,
  `ultimaOperacaoId`) fora de cálculos e exportação.

### Infraestrutura e publicação
- Firebase Hosting como ambiente oficial; GitHub apenas código/histórico.
- Deploy por token de **service account** via API REST do Hosting.
- Scripts: `npm run fb:deploy`, `npm run fb:rules`, `npm run fb:import`.
- Runtime Node.js 22 e `firebase-functions` v7.

---

## 5. Histórico completo de commits

| Commit | Data | Versão | Descrição |
|--------|------|--------|-----------|
| `bd9a55b` | 07/10/2026 17:31 | v1.0 | MVP: Mapa de Calor de Ocupação (React + Vite + TS) |
| `da5590b` | 08/10/2026 11:41 | v1.1 | Dois blocos semestrais, gráfico lateral, filtro de projeto, abas no Drawer e correção das faixas de cor |
| `6199156` | 08/10/2026 12:33 | v1.1 | Refino do layout da visão detalhada e correção do deploy GitHub Pages (à época) |
| `2c94b76` | 08/10/2026 12:44 | v1.1 | Logo institucional no cabeçalho |
| `60bc6a7` | 08/10/2026 13:11 | v1.1 | Exportação da base completa para Excel (ExcelJS) e camada `DataRepository` |
| `e74fd87` | 08/10/2026 19:42 | v1.1 | Filtro de projeto multiselect e métricas semanais (Total/Média/Pico) |
| `dbcae3b` | 08/10/2026 19:56 | v1.1 | Modelo explícito do multiselect (all/custom/none) e ações fixas |
| `5e725db` | 09/10/2026 10:28 | v1.2 | Layout flex do dropdown multiselect (ações e busca fixas, lista com scroll) |
| `86ba715` | 09/10/2026 11:42 | v1.2 | Dropdown de projetos via Floating UI, sempre visível em qualquer zoom |
| `389c0ad` | 09/10/2026 12:46 | v1.2 | STATUS_REGISTRO (ATIVO/INATIVO), contador de registros e drag & drop de alocação |
| `3c41255` | 09/10/2026 13:31 | v1.2 | Filtro de Tipo multiselect e ajustes na ficha (DURAÇÃO) |
| `88d7686` | 09/10/2026 14:56 | v1.2 | Redesenho visual da tela de login |
| `97a764c` | 09/10/2026 15:03 | v1.2 | Novos editores (ffsampaio, flemos) |
| `ede76ec` | 09/10/2026 15:58 | v1.2 | Migração Firebase (Hosting + Firestore + OIDC) |
| `f9f65b7` | 09/10/2026 16:35 | v1.2 | Firebase consolidado como ambiente oficial; remove deploy gh-pages |
| `d3e37e9` | 09/10/2026 17:11 | v1.2 | Auditoria de alterações e gestão de editores (roles, Functions, Rules, histórico) |
| `d683b76` | 09/10/2026 17:26 | v1.2 | Editor joao.bandeira e fallback de papel por e-mail |
| `f45fdcc` | 13/10/2026 10:32 | v1.3 | Runtime Node.js 22 nas Functions |
| `0dee203` | 13/10/2026 11:04 | v1.3 | Modelo simplificado de perfis (`usuarios/perfil`) e auditoria de acesso |
| `72993a8` | 13/10/2026 12:21 | v1.3 | `firebase-functions` v7 e `databaseId` explícito |
| `3280fff` | 13/10/2026 14:42 | v1.3 | Admin bootstrap (ana.massocato) |
| `d29da18` | 13/10/2026 15:24 | v1.3 | Assinatura das ocupações após autenticação e tratamento de erro |
| `a64423f` | 13/10/2026 16:27 | v1.3 | Logs minimalistas de auditoria e codebase de deploy |
| `9bb7568` | 15/10/2026 12:19 | v1.4 | Nova Alocação (create) para editor/admin, com auditoria CREATE |
| `091ed01` | 15/10/2026 12:21 | v1.4 | `hora2`/`horaOrcada` nulos exportam como `-` |
| `7977283` | 19/10/2026 15:51 | v1.5 | Identidade GESTÃO DE CAPACIDADE TÉCNICA no header |
| `4a028ce` | 19/10/2026 19:27 | v1.5 | CANAL, filtro multiselect, exportação 19 colunas, importação em massa |
| `6af4241` | 21/10/2026 10:40 | v1.6 | Ações recolhidas, subtítulo, TIPO sem SEM CONTROLE, contador de alocações distintas |
| `7989eb7` | 21/10/2026 11:02 | v1.6 | Deploy com token de service account (`google-auth-library`) |
| `e19c7de` | 21/10/2026 18:45 | v1.6 | Drag & drop respeita o filtro de CANAL |
| `73d4708` | 21/10/2026 19:03 | v1.6 | Badge de CANAL na aba Registros (GETV em azul) |
| `7aec6e7` | 26/11/2026 17:32 | v1.7 | Todas as semanas do período visíveis e arraste para qualquer data |

---

## 6. Regras de cálculo vigentes

- Capacidade fixa: **102**.
- `percentual = SUM(Nova Coluna Orçada) / 102 × 100`.
- `WEEKNUM(DATA, 2)`: semana começa na segunda-feira; a semana que contém 01/01 é a semana 1.
- `WEEKDAY(DATA, 2)`: seg = 1 … dom = 7.
- Semanas 53 e percentuais acima de 100% são suportados.
- **Contador “Registros exibidos”**: alocações distintas por
  `DT_HR_INICIO_RECURSO + PROJETO + SITE + CANAL` (fallback ao `id` se o início estiver vazio).
  O mapa, as métricas, o tooltip e a exportação continuam com uma linha por dia.

Casos de referência validados:

| Data | Semana | Dia |
|------|--------|-----|
| 01/01/2027 | 1 | sex |
| 04/01/2027 | 2 | seg |
| 31/12/2027 | 53 | sex |

Caso real **31/07/2027**: total `144,33`, percentual `142%`.

---

## 7. Estado atual da aplicação

- **Mapa** com grade anual completa, visões Macro/Detalhada, tooltip, legenda e gráfico lateral.
- **Filtros** de data, projeto, tipo, canal e status; ações recolhidas no botão “Ações”.
- **Registros** com criação, edição, inativação lógica, histórico e badge de canal.
- **Drag & drop** canal-aware, inclusive para células vazias do período.
- **Importação** de planilha e **exportação** da base completa (19 colunas).
- **Acessos** admin/editor/visualizador com auditoria de alterações e permissões.
- **Publicação** oficial no Firebase Hosting com deploy por service account.

### Validação da versão atual

- `npm run build` concluído sem erros.
- `npm run test`: **46/46 testes** passando.
- Deploy verificado: **HTTP 200** em https://mapa-de-calor.web.app (asset `index-DBipcTaj.js`).
- Commit publicado: `7aec6e74e151b7ffd9e1cc7cc2968229907452bb` na branch `main`.

---

## 8. Arquivos relacionados

| Arquivo | Conteúdo |
|---------|----------|
| `README.md` | Documentação técnica e operacional |
| `HISTORICO-MELHORIAS.md` | Este histórico |
| `Historico-Melhorias.xlsx` | Planilha com versões, commits e estado atual |
| `firestore.rules` | Regras de segurança do Firestore |
| `functions/` | Cloud Functions de auditoria |
| `scripts/deploy-hosting.cjs` | Publicação no Firebase Hosting |
| `scripts/deploy-rules.cjs` | Publicação das Rules |
