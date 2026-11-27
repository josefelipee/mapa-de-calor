# Estado atual

## 1. Snapshot da transição

| Item | Estado em 27/11/2026 |
|---|---|
| Aplicação | Em produção e em uso |
| URL | <https://mapa-de-calor.web.app> |
| Branch principal | `main` |
| Baseline funcional publicado | `7aec6e74e151b7ffd9e1cc7cc2968229907452bb` |
| Asset em produção | `assets/index-DBipcTaj.js` |
| HTTP de produção | 200 (verificado em 27/11/2026) |
| Build local | Aprovado em 27/11/2026 |
| Testes | 46/46 aprovados, 7 arquivos |
| Banco | Firestore nomeado `mapa-de-calor` |
| Hosting | site `mapa-de-calor` |
| Functions | 2 triggers de auditoria no código |
| Alterações desta transição | Somente documentação |

Os commits posteriores a `7aec6e7` até este handoff são documentais; não houve novo deploy.

## 2. Funcionalidades em produção

### Acesso

- login OIDC corporativo por popup;
- sessão limitada ao navegador;
- perfil viewer/editor por `usuarios/{uid}`;
- admin por UID fixo;
- auto-registro do primeiro acesso como visualizador;
- gestão de perfis por admin;
- histórico de mudanças de acesso.

### Mapa

- dois blocos semestrais;
- grade completa de todas as semanas/dias do intervalo;
- visão Macro e Detalhada;
- Top 6 projetos + “Outros N” na visão detalhada;
- tooltip por projeto;
- legenda de faixas;
- gráfico lateral Total/Média/Pico;
- clique na semana para destaque e scroll;
- células vazias como destino de drag e ponto de criação.

### Filtros

- Data inicial/final;
- Projeto/Conteúdo multiselect pesquisável;
- Tipo multiselect;
- Canal multiselect;
- Status ATIVO/INATIVO/TODOS;
- estado inicial sem `SEM CONTROLE`;
- painel “Ações” recolhido;
- contador de alocações distintas.

### Registros

- Drawer com Resumo, Registros e Histórico;
- leitura para viewer;
- criação/edição/inativação para editor/admin;
- criação global, contextual e em célula vazia;
- badge de canal na lista, GETV azul;
- histórico por dia e por registro;
- autoria e auditoria.

### Movimentação

- drag & drop para editor/admin;
- exatamente um projeto;
- respeito a Tipo, Canal e Status;
- confirmação com quantidade;
- altera apenas `data`;
- destino em qualquer data vazia do período.

### Excel

- exportação da base completa em 19 colunas;
- importação de atualização em massa por `ID_REGISTRO`;
- prévia de inválidas, não encontradas, inalteradas e mudanças;
- recalcula Semana/Dia/Mês.

## 3. Dados conhecidos

### Produção

A quantidade e o conteúdo atual de `ocupacoes` **não foram consultados** durante a
transição. Isso foi intencional para evitar acesso desnecessário à base operacional.

### Baseline local

`src/data/ocupacoes.json`:

- 7.233 linhas;
- 01/01/2027 a 01/01/2028;
- tipos EVENTO ESPORTIVO, PROGRAMA, SEM CONTROLE e ENTRETENIMENTO;
- site ION;
- sem canal/statusRegistro na origem histórica (normalizados em runtime).

Os números não são expectativa fixa para produção.

## 4. Dependências instaladas

As versões exatas foram obtidas com `npm ls --depth=0`, sem alteração:

- React/React DOM 18.3.1;
- Firebase Web SDK 13.0.0;
- Vite 6.4.4;
- TypeScript 5.6.3;
- Vitest 5.0.3;
- Tailwind 3.4.19;
- ExcelJS 4.4.0;
- date-fns 4.4.0;
- Floating UI React 0.27.20;
- Functions: firebase-functions 7.4.0, firebase-admin 13.10.0, Node 22.

Lista completa: [`ARQUITETURA.md`](ARQUITETURA.md).

## 5. Validação executada nesta transição

```text
Test Files  7 passed (7)
Tests       46 passed (46)
Build       concluído em 47,91s
Asset       index-DBipcTaj.js (1.008,84 kB; gzip 269,62 kB)
Produção    HTTP 200; assets/index-DBipcTaj.js
```

Não foram executados deploy, migração, importação, alteração de Rules/Functions, escrita no
banco ou leitura da coleção operacional.

## 6. Configuração vigente

- `.firebaserc`: default `gglobo-pea-hdg-prd`.
- `firebase.json`: Hosting `mapa-de-calor`, `dist`, Functions codebase
  `mapa-de-calor`, runtime Node 22.
- Firestore: rules/indexes versionados; sem índices compostos.
- Vite: base `/`.
- Vitest: ambiente Node, arquivos `src/**/*.test.ts`, timeout 120 s.
- TypeScript: strict, noUnusedLocals/Parameters, sem emit no frontend.

## 7. Particularidades a preservar

- Banco nomeado e projeto compartilhado.
- Admin UIDs duplicados intencionalmente entre frontend e Rules.
- `src/data/ocupacoes.json` é histórico, não produção.
- Exportação ignora filtros.
- Importação não cria documentos.
- Não existe delete.
- Contador deduplica; mapa não.
- GETV azul apenas no Drawer/Registros.
- `SEM CONTROLE` excluído apenas do padrão inicial.
- Semanas vazias permanecem visíveis.
- Drag respeita canal.
- Datas/calendário precisam continuar compatíveis com Excel.

## 8. Divergências documentais existentes

O `README.md` foi preservado, mas contém trechos anteriores ao estado atual:

- menciona exportação com 17 colunas; são 19;
- descreve editores em `mockUsers.ts`; atualmente esse arquivo contém UIDs admin e editores
  vêm de `usuarios/{uid}.perfil`;
- “Próximos passos” cita histórico e importação, que já foram implementados;
- menciona `gcloud auth login` para deploy; o Hosting/Rules agora usam
  `google-auth-library` com service account.

Para manutenção, usar código + documentação de `docs/` como fonte atual.

## 9. Pontos não confirmados

- backup agendado/PITR e retenção;
- estado/IAM atual das Functions e data do último deploy delas;
- configuração interna do OIDC e domínios autorizados;
- procedimento corporativo de incidente/rollback;
- ambiente de homologação;
- contagem atual de documentos, custos e limites de uso;
- compatibilidade de intervalos multianuais amplos além dos casos testados.

## 10. Repositório local

Arquivos intencionalmente não versionados:

- `.env`;
- planilha-fonte `Controles ION 2027.xlsx`;
- `firebase-referencia/`;
- imagem de referência;
- `dist/`;
- `node_modules/` e `functions/node_modules/`;
- chaves de serviço.

`Historico-Melhorias.xlsx` é a única exceção explícita a `*.xlsx`.

