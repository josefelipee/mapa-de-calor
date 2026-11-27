# Testes e validação

## 1. Baseline

Em 27/11/2026:

- 7 arquivos de teste;
- 46 testes aprovados;
- build TypeScript/Vite aprovado;
- produção HTTP 200;
- asset local e remoto `index-DBipcTaj.js`.

Nenhuma escrita ou alteração de produção foi feita nessa validação.

## 2. Comandos

### Instalação reprodutível

```bash
npm ci
npm --prefix functions ci
```

### Testes unitários

```bash
npm run test
```

### Build

```bash
npm run build
npm --prefix functions run build
```

O build de Functions é local e não publica.

### Validação histórica adicional

```bash
node scripts/validate.cjs
```

Valida:

- fronteiras das faixas de cor;
- WEEKNUM/WEEKDAY;
- caso real 31/07/2027 (144,333333 / 142%).

## 3. Cobertura automatizada existente

### Exportação (10 testes)

- baseline de 7.233 linhas e caso 31/07/2027;
- nome do arquivo;
- 19 colunas e ordem;
- CANAL, STATUS_REGISTRO e ID_REGISTRO;
- número de linhas sem perda/duplicata;
- tipos Excel de data/data-hora/número;
- proteção contra fuso em amostras;
- exportação da base completa;
- edição de duração;
- mudança de DATA recalculando derivados e mantendo ID;
- Excel Table `Tabela1` e formatos.

### Importação (2 testes)

- padrão de 19 colunas;
- casamento por ID_REGISTRO;
- atualização apenas de alterados;
- inalterados, não encontrados e inválidos;
- rejeição de planilha fora do padrão.

### Ocupação/drag (7 testes)

- normalização de status antigo;
- seleção por status/tipo/data/projeto;
- seleção por canal;
- alteração apenas da DATA.

### Cálculos (9 testes)

- Total/Média/Pico;
- dias vazios como zero;
- limite do período;
- semanas vazias;
- grade anual com 53 semanas;
- virada do ano sem duplicação no caso testado.

### Contador distinto (4 testes)

- deduplicação em dias diferentes;
- distinção por site/canal/início/projeto;
- fallback de ID.

### Multiselect genérico (6 testes)

- Todos/Nenhum/parcial;
- tudo menos SEM CONTROLE;
- normalização para `all`;
- pesquisa sem alterar seleção.

### Projeto multiselect (8 testes)

- Todos/Nenhum;
- seleção individual/múltipla;
- toggle;
- pesquisa sem perda de seleção.

## 4. Lacunas de teste

Não há testes automatizados para:

- componentes React/DOM;
- autenticação OIDC;
- Firestore Rules;
- Cloud Functions;
- integração real com Firestore;
- E2E de drag;
- acessibilidade completa;
- responsividade visual;
- backup/restore;
- rollback/deploy;
- intervalos com múltiplos anos completos;
- falha parcial de batches.

Não alegar cobertura desses fluxos.

## 5. Matriz manual mínima

### 5.1 Autenticação

- login OIDC abre popup e conclui;
- popup cancelado/bloqueado mostra mensagem;
- logout encerra sessão;
- primeiro acesso cria visualizador;
- novo login carrega dados sem F5.

### 5.2 Papéis

| Cenário | Viewer | Editor | Admin |
|---|:---:|:---:|:---:|
| Ler mapa/Drawer/histórico | ✓ | ✓ | ✓ |
| Exportar | ✓ | ✓ | ✓ |
| Criar/editar/importar/drag | oculto/bloqueado | ✓ | ✓ |
| Engrenagem de acessos | oculto | oculto | ✓ |

Validar UI e Rules; UI sozinha não prova segurança.

### 5.3 Filtros

- padrão 2027, ATIVO e sem SEM CONTROLE;
- incluir SEM CONTROLE manualmente;
- selecionar Todos/Nenhum/parcial em projeto/tipo/canal;
- busca não perde seleção;
- filtros combinados atualizam mapa, gráfico e contador;
- contador usa alocações distintas.

### 5.4 Grade/mapa

- todas as 53 semanas de 2027 visíveis;
- filtrar projeto sem dados em várias semanas mantém vazios;
- dias fora do período desabilitados;
- Macro e Detalhada;
- faixas em 80/81/100/101/120/121%;
- tooltip não sai da viewport;
- clique abre o dia correto;
- gráfico Total/Média/Pico e destaque/scroll.

### 5.5 Drag

- somente editor/admin e um projeto;
- destino preenchido e vazio;
- cancelar/confirmar;
- própria origem não abre movimento;
- somente DATA muda;
- filtros Tipo/Status/Canal respeitados;
- cenário SPORTV x GETV: mover SPORTV não move GETV;
- origem permanece visível se ficar vazia;
- histórico registra as linhas.

### 5.6 Drawer/registros

- Resumo, Registros e Histórico;
- viewer vê campos desabilitados;
- editor cria, edita e inativa;
- criação em célula vazia pré-preenche data;
- criação fora dos filtros mostra aviso;
- GETV azul apenas na lista de Registros;
- canal vazio sem badge.

### 5.7 Excel

- exportação contém base completa e 19 colunas;
- datas/horas/números abrem corretamente;
- IDs internos presentes;
- nulos de Hora2/Hora Orçada como `-`;
- importação mostra prévia;
- inválidos e IDs desconhecidos ignorados;
- atualização mantém ID e recalcula derivados;
- importação não cria linha nova.

### 5.8 Acessos/auditoria

- admin lista usuários;
- promoção/revogação com confirmação;
- revogação bloqueia escrita;
- admin bootstrap não pode ser alterado na UI;
- histórico de acesso registra executor;
- CREATE/UPDATE registram campos, autor e operationId.

### 5.9 Responsividade

- 100% e 125% de zoom;
- desktop largo com dois semestres;
- viewport menor com blocos empilhados;
- filtros quebram linha sem sair do cartão;
- painel Ações abre/fecha sem overflow;
- Drawer e dropdowns permanecem utilizáveis.

## 6. Validação antes de merge

1. revisar diff;
2. garantir que não há `.env`, chaves, `dist` ou planilha-fonte;
3. rodar testes;
4. rodar build;
5. compilar Functions se foram tocadas;
6. executar matriz manual do escopo;
7. atualizar documentação/testes;
8. registrar riscos e itens não testados;
9. não fazer deploy sem autorização.

## 7. Validação pós-deploy

Executar apenas após deploy autorizado:

1. confirmar release/commit;
2. GET com cache bust e HTTP 200;
3. conferir asset novo;
4. Ctrl+F5;
5. smoke read-only;
6. validar papel viewer;
7. se necessário, uma escrita controlada com editor e conferir auditoria;
8. observar logs das Functions e erros de Firestore;
9. registrar evidências e resultado.

## 8. Critérios de regressão crítica

Bloquear merge/deploy se ocorrer:

- leitura/escrita no banco errado;
- viewer consegue escrever;
- editor perde escrita sem requisito;
- auditoria deixa de receber autoria;
- drag move canal/tipo/status oculto;
- semanas vazias desaparecem;
- contador passa a contar linhas;
- exportação passa a respeitar filtros ou perde coluna/ID;
- importação cria duplicatas;
- data muda por fuso;
- alteração física/deleção;
- erro de TypeScript ou teste;
- overflow dos filtros em zoom suportado.

