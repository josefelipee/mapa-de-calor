# Arquitetura

## 1. Objetivo e escopo

O Mapa de Calor de Ocupação apresenta e mantém alocações de capacidade técnica por dia e
semana. Ele permite:

- visualizar ocupação diária e métricas semanais;
- filtrar por período, projeto/conteúdo, tipo, canal e status;
- consultar composição e registros individuais;
- criar, editar, inativar e mover alocações (perfis autorizados);
- importar atualizações e exportar a base completa em XLSX;
- administrar perfis de edição e consultar auditorias.

Fora do escopo atual:

- exclusão física de registros;
- criação de registros pela importação XLSX;
- BI/pivôs/fórmulas da planilha original;
- API pública;
- processamento backend dos cálculos do mapa;
- backup/restauração automatizados pelo código do projeto.

## 2. Visão de contexto

```mermaid
flowchart LR
    U[Usuário no navegador] -->|OIDC popup| AUTH[Firebase Authentication]
    U -->|SPA estática| HOST[Firebase Hosting<br/>mapa-de-calor]
    U <-->|Firebase SDK / listener em tempo real| DB[(Cloud Firestore<br/>banco mapa-de-calor)]
    DB -->|onDocumentWritten| FN[Cloud Functions Gen 2<br/>southamerica-east1]
    FN -->|grava auditoria| DB
    U -->|download/upload local| XLSX[Arquivo XLSX]
```

O frontend é uma SPA sem servidor próprio. Cálculos, filtros e geração/leitura de Excel
ocorrem no navegador. Persistência, autenticação e auditoria usam Firebase.

## 3. Camadas

### 3.1 Apresentação

- `src/App.tsx`: composição principal e coordenação de autenticação, filtros, Drawer,
  drag & drop, importação, exportação e modais.
- `src/components/`: componentes visuais. Eles recebem estado/callbacks e delegam dados a
  hooks e serviços.
- Tailwind CSS em `src/styles/globals.css` e `tailwind.config.js`.

### 3.2 Estado e casos de uso

- `useAuth`: sessão OIDC, auto-registro do usuário e resolução de papel.
- `useOcupacoes`: assinatura em tempo real, aplicação de filtros, agregações, escrita
  unitária/em lote e seleção exata do drag.
- Estado local React para filtros, visão, seleção de célula/semana, modais e formulários.
- Não existe store global externa.

### 3.3 Domínio e cálculos

- `src/types/index.ts`: modelo de domínio.
- `src/utils/calculations.ts`: agregações diária/semanal, métricas e contador distinto.
- `src/utils/ocupacao.ts`: normalização, preparação, movimento e validação de criação.
- `src/utils/weekNumber.ts`: compatibilidade com WEEKNUM/WEEKDAY do Excel.
- `src/utils/multiselect.ts` e `projectSelection.ts`: estado explícito `all/custom`.

### 3.4 Serviços

- `src/services/firebase.ts`: inicialização do Firebase e banco nomeado.
- `src/services/repository/`: abstração e implementação do acesso a `ocupacoes`.
- `src/services/acessos.ts`: usuários/perfis e histórico de acesso.
- `src/services/historico.ts`: leitura da auditoria de ocupações.
- `src/services/export/`: contrato de 19 colunas e geração do XLSX.
- `src/services/import/`: leitura e merge seguro por `ID_REGISTRO`.

### 3.5 Backend orientado a eventos

`functions/src/index.ts` contém duas Functions Gen 2:

- `auditarOcupacao`: observa CREATE/UPDATE de `ocupacoes` e grava
  `historicoAlteracoes`;
- `auditarAcesso`: observa mudança real de perfil em `usuarios` e grava
  `historicoAcessos`.

As Functions usam o banco nomeado `mapa-de-calor`, região `southamerica-east1` e limite
global de 10 instâncias.

## 4. Fluxos principais

### 4.1 Login e perfil

1. `useAuth` abre `OAuthProvider(VITE_OIDC_PROVIDER_ID)` com scopes `openid`, `email`,
   `profile`.
2. A persistência é `browserSessionPersistence`.
3. Após autenticação, o frontend assina `usuarios/{uid}`.
4. Se o documento não existe, o usuário cria o próprio perfil como `visualizacao`.
5. UID presente em `ADMIN_UIDS` vira `admin`; senão `perfil == editor` vira `editor`;
   demais viram `viewer`.
6. As Rules repetem a autorização no backend; esconder botões não é a segurança efetiva.

### 4.2 Leitura e mapa

1. Após login, `FirestoreDataRepository.subscribe` assina a coleção inteira `ocupacoes`.
2. Cada documento é normalizado e tem `semana`, `dia` e `mes` recalculados de `data`.
3. `useOcupacoes` aplica filtros em memória.
4. Registros filtrados são agrupados por dia e semana.
5. Todas as semanas do intervalo são materializadas, mesmo sem registros.
6. React renderiza mapa, gráfico semanal, contador, tooltip e Drawer.

### 4.3 Escrita e auditoria

```mermaid
sequenceDiagram
    participant UI as Frontend
    participant Repo as FirestoreDataRepository
    participant DB as Firestore
    participant Fn as auditarOcupacao

    UI->>Repo: create/update/updateMany(registros, ator)
    Repo->>Repo: prepararOcupacao + autoria + operationId
    Repo->>DB: batch.set (até 400 docs)
    DB-->>UI: onSnapshot atualizado
    DB->>Fn: onDocumentWritten
    Fn->>DB: add historicoAlteracoes
```

Não há `delete`. O frontend atualmente dispara algumas Promises com `void`; a interface
depende do listener para refletir o resultado.

### 4.4 Importação XLSX

1. Usuário editor/admin escolhe `.xlsx`.
2. ExcelJS é carregado dinamicamente.
3. Aba `Base` (ou primeira aba) precisa conter todas as 19 colunas.
4. Linhas são validadas e casadas por `ID_REGISTRO`.
5. Só IDs existentes e com mudanças geram atualização.
6. `updateMany` grava lotes; Functions geram auditoria.

### 4.5 Exportação XLSX

- Recebe `ocupacoes` completas, não `dadosFiltrados`.
- Recalcula Semana/Dia/Mês.
- Gera aba `Base`, tabela `Tabela1`, 19 colunas, autofiltros e primeira linha congelada.
- O arquivo é gerado e baixado no navegador.

## 5. Estrutura de diretórios e responsabilidades

```text
.
├── AGENTS.md                       # ponto de entrada obrigatório para agentes
├── docs/                           # documentação de transição
├── functions/                      # Cloud Functions de auditoria
│   ├── src/index.ts
│   ├── package.json
│   └── tsconfig.json
├── public/                         # assets copiados pelo Vite
├── scripts/                        # conversão, validação, importação e deploy
├── src/
│   ├── components/                 # UI
│   ├── config/                     # capacidade, cores, tipos, canal e UIDs admin
│   ├── data/ocupacoes.json         # baseline histórico local; não é produção
│   ├── hooks/                      # autenticação e estado/casos de uso
│   ├── services/                   # Firebase, repositório, auditoria, import/export
│   ├── styles/                     # CSS global/Tailwind
│   ├── types/                      # contratos TypeScript
│   ├── utils/                      # domínio, calendário e seleções
│   ├── App.tsx
│   └── main.tsx
├── firebase.json                   # Hosting, Rules/indexes e Functions
├── firestore.rules                 # autorização do banco nomeado
├── firestore.indexes.json          # sem índices compostos versionados
├── package.json / package-lock.json
└── vite/tailwind/tsconfig/vitest   # toolchain
```

### 5.1 Componentes

| Arquivo | Responsabilidade |
|---|---|
| `App.tsx` | Orquestra toda a SPA |
| `Login.tsx` | Tela e ação de login OIDC |
| `Header.tsx` | Identidade, usuário, logout e engrenagem admin |
| `Filters.tsx` | Barra de filtros, contador, visão e painel “Ações” |
| `ProjectFilter.tsx` | Multiselect pesquisável de projeto |
| `TipoFilter.tsx` | Multiselect de tipo |
| `CanalFilter.tsx` | Multiselect de canal |
| `Heatmap.tsx` | Grade semestral completa e células por data |
| `HeatmapCell.tsx` | Célula macro/detalhada, hover, clique, drag/drop e vazio |
| `WeekBars.tsx` | Total/Média/Pico por semana e destaque |
| `Tooltip.tsx` | Composição por projeto no hover |
| `Drawer.tsx` | Resumo, Registros, Histórico, criação e edição |
| `HistoricoLista.tsx` | Renderização de diffs auditados |
| `ConfirmMoveDialog.tsx` | Confirmação de drag |
| `ImportarPlanilha.tsx` | Prévia e aplicação de atualização em massa |
| `GerenciarAcessos.tsx` | Perfis e histórico de acessos (admin) |
| `Legend.tsx` | Legenda das faixas de ocupação |

### 5.2 Scripts

| Script | Efeito |
|---|---|
| `validate.cjs` | Validação local de cores, calendário e caso 31/07/2027 |
| `convert.cjs` | **Perigoso:** lê caminho XLSX fixo e sobrescreve o JSON local com UUIDs novos |
| `import-ocupacoes.cjs` | **Perigoso:** upsert do JSON histórico no Firestore de produção |
| `deploy-hosting.cjs` | **Produção:** publica `dist/` via API REST do Hosting |
| `deploy-rules.cjs` | **Produção:** cria ruleset e aponta release do banco nomeado |

## 6. Tecnologias e versões

Versões declaradas estão em `package.json`; versões instaladas abaixo foram confirmadas por
`npm ls --depth=0` em 27/11/2026 e ficam travadas pelos `package-lock.json` (lockfile v3).

### Frontend/raiz

| Tecnologia | Declarada | Instalada |
|---|---:|---:|
| React / React DOM | `^18.3.1` | `18.3.1` |
| Firebase Web SDK | `^13.0.0` | `13.0.0` |
| Vite | `^6.0.5` | `6.4.4` |
| TypeScript | `~5.6.2` | `5.6.3` |
| Vitest | `^5.0.3` | `5.0.3` |
| Tailwind CSS | `^3.4.17` | `3.4.19` |
| PostCSS | `^8.5.3` | `8.5.29` |
| Autoprefixer | `^10.4.21` | `10.6.1` |
| ExcelJS | `^4.4.0` | `4.4.0` |
| date-fns | `^4.1.0` | `4.4.0` |
| Floating UI React | `^0.27.20` | `0.27.20` |
| UUID | `^11.0.5` | `11.1.1` |
| firebase-admin (scripts) | `^14.5.0` | `14.5.0` |

O `package.json` raiz não declara `engines.node`; não inventar uma versão mínima. Para
reprodutibilidade, usar um Node compatível com Vite 6 e, preferencialmente, Node 22 para
alinhar com Functions, após validação local.

### Functions

| Tecnologia | Declarada | Instalada |
|---|---:|---:|
| Node.js runtime | `22` | produção configurada como `nodejs22` |
| firebase-functions | `^7.4.0` | `7.4.0` |
| firebase-admin | `^13.0.0` | `13.10.0` |
| TypeScript | `~5.6.2` | `5.6.3` |

## 7. Configuração e ambiente

Variáveis públicas necessárias ao Vite (nomes apenas):

```dotenv
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_OIDC_PROVIDER_ID=oidc.gestaodecapacidade
VITE_FIRESTORE_DATABASE_ID=mapa-de-calor
```

- Copiar `.env.example` para `.env`; `.env` é ignorado e não pode ser exibido/versionado.
- Não existe uso de Firebase Storage no código atual, embora `storageBucket` componha a
  configuração do app.
- Scripts administrativos aceitam `GOOGLE_APPLICATION_CREDENTIALS`. Há fallback absoluto
  específico da máquina histórica; não depender dele em nova estação.

## 8. Integrações externas

| Integração | Uso | Configuração fora do repositório |
|---|---|---|
| Firebase Hosting | Hospeda SPA | site e releases |
| Firebase Authentication | Sessão de usuário | provedor OIDC, domínios autorizados |
| OIDC corporativo | Login | client/issuer/claims não versionados |
| Cloud Firestore | Dados operacionais | banco nomeado e políticas gerenciadas |
| Cloud Functions Gen 2 | Auditoria | runtime/IAM/deploy |
| Hosting REST API | Deploy do frontend | service account/IAM |
| Firebase Rules API | Deploy de Rules | service account/IAM |
| ExcelJS | Importação/exportação local | nenhuma |

## 9. Limites arquiteturais atuais

- A coleção inteira `ocupacoes` é carregada em tempo real e filtrada no cliente.
- Não há paginação, consulta por período ou cache backend.
- Não há CI/CD, homologação ou emuladores versionados.
- Não há testes E2E ou testes automatizados de Security Rules/Functions.
- A SPA não tem roteamento; modais/Drawer são estado local.
- O sistema foi desenhado principalmente para 2027. Intervalos multianuais merecem testes
  adicionais porque algumas seleções/métricas usam apenas o número da semana.

Esses limites são riscos, não autorização para refatorar. Consulte
[`PENDENCIAS.md`](PENDENCIAS.md).
