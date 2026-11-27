# Instruções para agentes — Mapa de Calor de Ocupação

Este arquivo é o ponto de entrada obrigatório para qualquer agente (incluindo OpenAI
Codex) que mantenha este repositório.

## 1. Estado protegido

- O sistema está **em produção e em uso**: <https://mapa-de-calor.web.app>.
- Projeto Google Cloud/Firebase: `gglobo-pea-hdg-prd` (projeto compartilhado).
- Site Firebase Hosting: `mapa-de-calor`.
- Banco Firestore **nomeado**: `mapa-de-calor` (não usar o banco `(default)`).
- Aplicação validada em 27/11/2026: build aprovado, 46/46 testes aprovados e produção
  respondendo HTTP 200 com o asset `assets/index-DBipcTaj.js`.
- Baseline funcional publicado: commit `7aec6e7`. Commits posteriores até a criação desta
  documentação alteram apenas documentação.

## 2. Regras obrigatórias de segurança

1. **Nunca faça deploy, migração, importação, alteração de Rules, Functions, Auth, OIDC,
   Firestore ou Hosting sem autorização explícita do responsável.**
2. Não execute por iniciativa própria:
   - `npm run fb:deploy`;
   - `npm run fb:rules`;
   - `npm run fb:import`;
   - `node scripts/convert.cjs`;
   - comandos `firebase deploy`, `gcloud ...`, import/export/restore do Firestore.
3. Nunca leia, mostre, copie ou versione:
   - `.env`;
   - chaves de service account;
   - `firebase-referencia/`;
   - credenciais fora do repositório.
4. Não trate `src/data/ocupacoes.json` como cópia atual da produção. É uma base histórica
   local de 7.233 linhas, anterior às edições operacionais.
5. Não use `scripts/import-ocupacoes.cjs` como restauração automática. Ele faz *upsert* da
   base histórica e pode sobrescrever documentos atuais.
6. Não apague documentos. O produto usa inativação lógica (`statusRegistro = INATIVO`) e
   as Rules bloqueiam `delete`.
7. Não altere IDs internos (`Ocupacao.id`/ID do documento/`ID_REGISTRO`).
8. Não reverta trabalho alheio. Antes de qualquer mudança, execute `git status --short` e
   examine o diff.
9. Mantenha mudanças pequenas e dentro do escopo aprovado. Alterações de dependências,
   schema, Rules, Functions ou infraestrutura exigem plano e autorização separados.

## 3. Leitura obrigatória antes de alterar

| Documento | Conteúdo |
|---|---|
| [`docs/ESTADO_ATUAL.md`](docs/ESTADO_ATUAL.md) | Baseline, produção e limitações conhecidas |
| [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) | Camadas, fluxos, diretórios e dependências |
| [`docs/REGRAS_DE_NEGOCIO.md`](docs/REGRAS_DE_NEGOCIO.md) | Regras que não podem sofrer regressão |
| [`docs/BANCO_DE_DADOS.md`](docs/BANCO_DE_DADOS.md) | Coleções, campos, Rules, backup e restauração |
| [`docs/DEPLOY.md`](docs/DEPLOY.md) | Execução local e publicação protegida |
| [`docs/HISTORICO_DECISOES.md`](docs/HISTORICO_DECISOES.md) | Decisões e problemas já resolvidos |
| [`docs/PENDENCIAS.md`](docs/PENDENCIAS.md) | Única pendência confirmada e melhorias não aprovadas |
| [`docs/VALIDACAO.md`](docs/VALIDACAO.md) | Testes automatizados e matriz manual |
| [`README.md`](README.md) | Documentação original; contém alguns trechos desatualizados |
| [`HISTORICO-MELHORIAS.md`](HISTORICO-MELHORIAS.md) | Linha do tempo detalhada das versões |

### Hierarquia de fontes

Em caso de divergência, use esta ordem:

1. código e testes versionados;
2. `firestore.rules`, `firebase.json`, `functions/src/index.ts` e `package-lock.json`;
3. esta documentação de transição;
4. `HISTORICO-MELHORIAS.md`;
5. `README.md` (há referências antigas a 17 colunas e a editores por arquivo).

Não “corrija” uma divergência funcional sem confirmar a intenção com o responsável.

## 4. Invariantes funcionais

- Capacidade fixa: `102`.
- Percentual diário: `SUM(novaColunaOrcada) / 102 * 100`.
- Semana e dia reproduzem `WEEKNUM(DATA, 2)` e `WEEKDAY(DATA, 2)` do Excel.
- `data` é a fonte de verdade; `semana`, `dia` e `mes` são derivados.
- Filtro inicial: 01/01/2027 a 31/12/2027, status `ATIVO`, todos os projetos/canais e
  todos os tipos **exceto `SEM CONTROLE`**.
- A grade deve manter todas as semanas/dias do período visíveis, mesmo vazios.
- O contador “Registros exibidos” conta alocações distintas por
  `início + projeto + site + canal`; mapa, métricas, tooltip e Excel continuam com as
  linhas diárias.
- Drag & drop:
  - somente editor/admin;
  - exige exatamente um projeto selecionado;
  - move apenas registros visíveis da origem (data, projeto, tipo, canal e status);
  - altera somente `data`;
  - aceita destino vazio dentro do período;
  - exige diálogo de confirmação.
- Exportação sempre usa a base completa, não os filtros visuais, e mantém 19 colunas.
- Importação pela UI apenas atualiza IDs existentes; não cria e ignora ID não encontrado.
- `GETV` recebe badge azul **somente na aba Registros do Drawer**.
- Administradores são UIDs fixos tanto no frontend quanto nas Rules; as duas listas devem
  permanecer sincronizadas.
- Perfil operacional vem de `usuarios/{uid}.perfil`; novo usuário entra como
  `visualizacao`.
- Toda escrita em `ocupacoes` deve carregar autoria e `operationId` para auditoria.

Consulte [`docs/REGRAS_DE_NEGOCIO.md`](docs/REGRAS_DE_NEGOCIO.md) antes de tocar nesses
fluxos.

## 5. Fluxo de trabalho para mudanças futuras

1. Confirmar o escopo e identificar impacto em UI, cálculos, dados, permissões e auditoria.
2. Ler os arquivos afetados e os testes existentes.
3. Verificar `git status --short`; preservar alterações não relacionadas.
4. Implementar a menor mudança possível, mantendo os padrões existentes.
5. Criar/ajustar teste unitário para regras de cálculo, seleção, importação ou exportação.
6. Executar, no mínimo:

   ```bash
   npm ci
   npm run test
   npm run build
   ```

   `npm ci` só é necessário em ambiente novo ou quando `node_modules` não é confiável.

7. Executar a matriz manual aplicável de [`docs/VALIDACAO.md`](docs/VALIDACAO.md).
8. Relatar exatamente o que foi e o que não foi validado.
9. **Parar antes do deploy.** Publicação só após autorização explícita.

## 6. Comandos classificados

### Seguros para manutenção local

```bash
npm ci
npm run dev
npm run test
npm run build
npm run preview
node scripts/validate.cjs
npm --prefix functions ci
npm --prefix functions run build
```

O build de Functions é compilação local; não publica nada.

### Perigosos/protegidos

```bash
npm run fb:deploy       # publica o frontend em produção
npm run fb:rules        # altera regras do banco nomeado
npm run fb:import       # faz upsert da base histórica em produção
node scripts/convert.cjs # sobrescreve src/data/ocupacoes.json e recria UUIDs
```

Também são protegidos todos os comandos Firebase/GCloud de deploy, import, export, restore,
IAM, Auth e OIDC.

## 7. Convenções

- Código e documentação funcional em português.
- TypeScript estrito; não desabilitar verificações para “resolver” erros.
- Componentes funcionais React e hooks.
- Tailwind CSS para estilo; preservar responsividade e comportamento a 100%/125% de zoom.
- Datas de domínio: `YYYY-MM-DD`; data/hora: `YYYY-MM-DDTHH:mm`.
- Cálculos de calendário usam UTC ao meio-dia para evitar mudança de dia por fuso.
- Escritas em lote do frontend: máximo de 400 documentos por batch.
- Não adicionar acesso direto ao Firestore em componentes se a responsabilidade puder ficar
  em `services/`/`repository`.
- ExcelJS deve continuar com import dinâmico no frontend.

## 8. Pontos que não puderam ser confirmados

- Não há no repositório configuração de backup agendado/Point-in-Time Recovery do Firestore.
- Não há ambiente de homologação, emuladores ou pipeline CI versionados.
- O procedimento exato usado no último deploy das Cloud Functions não está registrado como
  script; confirme com o responsável antes de republicá-las.
- A quantidade e o conteúdo atuais da base operacional não foram consultados nesta
  transição; apenas a aplicação e a base histórica local foram inspecionadas.
- Configurações administrativas do provedor OIDC e domínios autorizados ficam no Firebase e
  não estão versionadas.

