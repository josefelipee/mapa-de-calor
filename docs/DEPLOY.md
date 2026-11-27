# Execução local e deploy

## 1. Ambientes confirmados

| Ambiente | Situação |
|---|---|
| Produção | Firebase Hosting `https://mapa-de-calor.web.app` |
| Projeto Firebase/GCP | `gglobo-pea-hdg-prd` |
| Firestore | banco nomeado `mapa-de-calor` |
| Homologação | Não encontrada/configurada no repositório |
| Emuladores | Não configurados |
| CI/CD | Não há workflow versionado |

O repositório está diretamente configurado para recursos de produção. Isso torna qualquer
comando administrativo especialmente sensível.

## 2. Pré-requisitos locais

- Git.
- Node.js/npm compatíveis com o lockfile; Functions exigem Node.js 22.
- Acesso ao repositório.
- `.env` preenchido a partir de `.env.example`.
- Para ações administrativas autorizadas: credencial Google com IAM adequado por
  `GOOGLE_APPLICATION_CREDENTIALS`.

Não copiar credenciais para o repositório e não depender do caminho absoluto histórico
presente nos scripts.

## 3. Variáveis de ambiente

### Frontend (`.env`)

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

Observações:

- valores Firebase de frontend entram no bundle por design; client secret OIDC não deve
  estar aqui;
- `.env` é ignorado pelo Git;
- não exibir o `.env` em logs ou respostas;
- o provedor OIDC e os domínios autorizados são configurados no Firebase Console e não
  estão versionados.

### Scripts administrativos

```text
GOOGLE_APPLICATION_CREDENTIALS=<caminho local da chave JSON>
```

O arquivo da chave nunca deve ser versionado.

## 4. Instalação e execução local

```bash
git clone https://github.com/josefelipee/mapa-de-calor.git
cd mapa-de-calor
npm ci
copy .env.example .env   # Windows; preencher localmente sem expor valores
npm run dev
```

Vite informa a URL local, normalmente `http://localhost:5173/`.

Limitações:

- o login usa OIDC real; localhost precisa estar autorizado no Firebase;
- sem emuladores, a configuração `.env` pode apontar para produção. Prefira leitura com
  perfil visualizador e não execute operações de escrita em testes locais;
- não há dataset fake integrado ao app ativo. `LocalDataRepository` existe, mas trocar a
  implementação é alteração de código e não deve ser feita silenciosamente.

## 5. Comandos de desenvolvimento

```bash
npm run dev       # servidor Vite
npm run test      # Vitest, execução única
npm run build     # TypeScript + bundle Vite em dist/
npm run preview   # serve dist/ localmente
node scripts/validate.cjs
```

Functions (compilação local):

```bash
npm --prefix functions ci
npm --prefix functions run build
```

## 6. Build

`npm run build` executa:

1. `tsc` com TypeScript estrito e `noEmit`;
2. `vite build`;
3. saída em `dist/`, com `base: "/"`.

`dist/` é ignorado pelo Git. O Hosting serve `dist` e aplica:

- assets: `Cache-Control: max-age=3600`;
- HTML: `Cache-Control: no-cache`.

Build validado em 27/11/2026:

- asset principal `index-DBipcTaj.js`;
- 1.008,84 kB (269,62 kB gzip);
- 46/46 testes aprovados.

## 7. Deploy atual do frontend

> **Protegido: só executar com autorização explícita.**

Comando:

```bash
npm run fb:deploy
```

Fluxo real:

1. executa `npm run build`;
2. `scripts/deploy-hosting.cjs` obtém token via `google-auth-library`;
3. compacta arquivos de `dist/` com gzip e calcula SHA-256;
4. cria versão no site `mapa-de-calor`;
5. envia hashes requeridos;
6. finaliza a versão;
7. cria release no Firebase Hosting.

O script usa a Hosting REST API e `x-goog-user-project`.

### Checklist obrigatório antes de autorizar

- [ ] escopo e risco aprovados;
- [ ] `git status` sem alterações não relacionadas;
- [ ] backup aplicável confirmado;
- [ ] `npm ci`;
- [ ] `npm run test`;
- [ ] `npm run build`;
- [ ] validação manual local;
- [ ] commit e revisão do diff;
- [ ] autorização nominal para produção;
- [ ] credencial correta e projeto/database/site conferidos.

### Verificação pós-deploy

- abrir URL com cache bust;
- confirmar HTTP 200 e nome do asset esperado;
- fazer Ctrl+F5;
- smoke test de login, filtros, mapa, Drawer e permissões;
- validar apenas uma escrita controlada se o escopo exigir;
- observar logs/erros;
- registrar release, commit, hora e responsável.

## 8. Deploy de Rules

> **Operação independente e de alto risco. Não acompanha automaticamente o frontend.**

```bash
npm run fb:rules
```

`scripts/deploy-rules.cjs`:

- lê `firestore.rules`;
- cria ruleset via Firebase Rules API;
- cria/atualiza release `cloud.firestore/mapa-de-calor`;
- não deve alterar outros bancos.

Antes de publicar:

- revisar diff das Rules;
- garantir UIDs admin sincronizados com `src/config/mockUsers.ts`;
- validar matriz de leitura/escrita;
- confirmar banco nomeado;
- ter plano de rollback para ruleset anterior.

Não há testes automatizados de Rules no repositório.

## 9. Deploy de Functions

`firebase.json` configura:

- source `functions`;
- codebase `mapa-de-calor`;
- runtime `nodejs22`;
- predeploy `npm --prefix "$RESOURCE_DIR" run build`.

O repositório **não contém script npm com o comando exato de publicação das Functions**.
O histórico indica uso de Firebase CLI/Functions Gen 2, mas o procedimento operacional
final não pôde ser confirmado.

Não inventar nem executar um comando. Antes de qualquer redeploy:

1. confirmar com o responsável o método e a conta usados;
2. validar `functions/src/index.ts`, database ID e região;
3. compilar localmente;
4. revisar IAM e triggers existentes;
5. garantir que Functions estejam ativas antes de frontend/Rules que dependam delas.

## 10. Importação inicial/baseline

> **Não é rotina de deploy nem restauração.**

```bash
npm run fb:import
```

Faz upsert de `src/data/ocupacoes.json` em lotes de 400 via Admin SDK. Riscos:

- baseline está desatualizado em relação à produção;
- pode sobrescrever edições;
- não restaura outras coleções;
- não remove extras;
- Admin SDK ignora Rules;
- pode acionar auditoria em massa.

Nunca executar sem plano de dados, backup e autorização.

## 11. Ordem histórica de infraestrutura

Quando uma mudança realmente envolver backend e frontend, a ordem documentada historicamente
é:

1. Functions/triggers;
2. Rules do banco nomeado;
3. frontend/Hosting.

Essa ordem evita disponibilizar uma UI que dependa de backend ainda ausente. Não significa
autorização para executar os passos.

## 12. Rollback

### Frontend

O Firebase Hosting mantém releases, mas não há script versionado de rollback. O operador
deve:

- identificar release anterior no Firebase;
- confirmar o procedimento com o responsável;
- ou fazer checkout do commit anterior, build e novo deploy após autorização.

Não foi testado rollback durante esta transição.

### Rules

É necessário reapontar para ruleset anterior ou republicar versão conhecida. O ID do
ruleset anterior não é armazenado no repositório.

### Functions

Procedimento não documentado/confirmado. Não remover triggers durante incidente sem avaliar
perda de auditoria.

### Dados

Ver [`BANCO_DE_DADOS.md`](BANCO_DE_DADOS.md). Não há restore automatizado validado.

## 13. Particularidades e riscos de deploy

- O projeto GCP é compartilhado; conferir `site`, `database` e `codebase`.
- Scripts têm IDs de produção hardcoded.
- Há fallback de chave em caminho absoluto histórico; usar variável de ambiente.
- O comentário inicial de `deploy-hosting.cjs` ainda menciona token do gcloud, mas a
  implementação usa `google-auth-library`.
- Falhas anteriores ocorreram em `oauth2.googleapis.com` por DNS/timeout; a solução foi
  token de service account via Node.
- Deploy de Hosting não publica Rules nem Functions.
- Não há gate automatizado, aprovação de ambiente ou CI; a disciplina manual é obrigatória.

