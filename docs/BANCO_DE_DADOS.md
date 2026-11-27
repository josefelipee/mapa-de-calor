# Banco de dados

## 1. Identificação

| Item | Valor confirmado no repositório |
|---|---|
| Serviço | Cloud Firestore |
| Projeto GCP/Firebase | `gglobo-pea-hdg-prd` |
| Database ID | `mapa-de-calor` |
| Região | `southamerica-east1` documentada no README; não revalidada no console nesta transição |
| Coleção operacional | `ocupacoes` |
| Acesso do frontend | Firebase Web SDK, listener em tempo real |
| Índices compostos versionados | Nenhum (`firestore.indexes.json`) |

**Nunca usar `(default)` por engano.** Frontend, Functions e scripts apontam explicitamente
para `mapa-de-calor`.

## 2. Modelo lógico

```mermaid
erDiagram
    FIREBASE_AUTH_USER ||--o| USUARIOS : "uid"
    USUARIOS ||--o{ HISTORICO_ACESSOS : "usuarioUid"
    OCUPACOES ||--o{ HISTORICO_ALTERACOES : "ocupacaoId"

    FIREBASE_AUTH_USER {
      string uid
      string email
    }
    USUARIOS {
      string id_uid
      string email
      string nome
      string perfil
      timestamp atualizadoEm
    }
    OCUPACOES {
      string id_documento
      string data
      string projeto
      string canal
      number novaColunaOrcada
      string statusRegistro
    }
    HISTORICO_ALTERACOES {
      string ocupacaoId
      string acao
      string usuarioUid
      string operationId
      timestamp alteradoEm
      array camposAlterados
    }
    HISTORICO_ACESSOS {
      string usuarioUid
      string perfilAnterior
      string perfilNovo
      timestamp executadoEm
    }
```

São referências lógicas, não chaves estrangeiras do Firestore. Não há integridade
referencial automática.

## 3. Coleções

### 3.1 `ocupacoes/{id}`

O ID do documento é o `Ocupacao.id`, exportado como `ID_REGISTRO` e tratado como imutável.

| Campo | Tipo | Obrigatoriedade/comportamento |
|---|---|---|
| `dtHrInicioRecurso` | string | `YYYY-MM-DDTHH:mm`; obrigatório na criação |
| `dtHrFimRecurso` | string | mesmo formato; posterior ao início na criação |
| `semana` | number | derivado de `data` |
| `dia` | number | derivado de `data`, seg=1…dom=7 |
| `mes` | string | abreviação pt-BR derivada de `data` |
| `projeto` | string | projeto/conteúdo |
| `tipo` | string | tipo de ocupação |
| `idPlanilha` | string | campo `ID` original; somente leitura na ficha |
| `nmRecurso` | string | origem da planilha |
| `status` | string | status operacional textual |
| `tipo2` | string | campo da planilha |
| `site` | string | site; obrigatório na criação |
| `canal` | string | normalizado para `""` em bases antigas |
| `data` | string | `YYYY-MM-DD`; fonte de verdade |
| `hora2` | number/null | pode ser nulo |
| `horaOrcada` | number/null | pode ser nulo |
| `novaColunaOrcada` | number | duração usada em todos os cálculos |
| `statusRegistro` | `ATIVO`/`INATIVO` | ausência antiga normalizada para `ATIVO` |
| `atualizadoPor` | string | e-mail do ator da última escrita |
| `atualizadoPorUid` | string | UID do ator |
| `atualizadoEm` | timestamp | `serverTimestamp()` |
| `ultimaOperacaoId` | string | correlaciona escrita em lote/auditoria |

As Rules exigem autoria válida em create/update. O Admin SDK dos scripts/Functions ignora
Rules; por isso esses scripts são protegidos.

### 3.2 `usuarios/{uid}`

ID do documento = UID do Firebase Authentication.

| Campo | Tipo | Observação |
|---|---|---|
| `email` | string | deve coincidir com token no auto-registro |
| `nome` | string | displayName ou e-mail no primeiro acesso |
| `perfil` | `visualizacao`/`editor` | admin não é armazenado aqui |
| `atualizadoEm` | timestamp | criação/alteração |
| `atualizadoPor` | string | presente quando admin muda perfil |
| `atualizadoPorUid` | string | UID do admin executor |

Admin é determinado por lista fixa de UIDs em código e Rules.

### 3.3 `historicoAlteracoes/{autoId}`

Criada exclusivamente pela Function `auditarOcupacao`.

| Campo | Tipo |
|---|---|
| `ocupacaoId` | string |
| `acao` | `CREATE`/`UPDATE` |
| `usuarioUid` | string/null |
| `usuarioEmail` | string/null |
| `alteradoEm` | timestamp do servidor |
| `operationId` | string/null |
| `camposAlterados` | array de `{campo, anterior, novo}` |

Campos auditados no UPDATE:

`data`, início, fim, projeto, tipo, ID original, recurso, status, tipo2, site, canal,
hora2, horaOrcada, duração e statusRegistro.

### 3.4 `historicoAcessos/{autoId}`

Criada exclusivamente pela Function `auditarAcesso` quando o perfil muda.

| Campo | Tipo |
|---|---|
| `usuarioAfetado` | string/null |
| `usuarioUid` | string/null |
| `perfilAnterior` | string/null |
| `perfilNovo` | string/null |
| `executadoPor` | string/null |
| `executadoPorUid` | string/null |
| `executadoEm` | timestamp do servidor |

## 4. Security Rules

### Funções internas

- `signedIn`: token presente.
- `isAdmin`: UID em lista fixa.
- `isEditor`: admin ou documento próprio com `perfil == editor`.

### Matriz de acesso

| Coleção | Leitura | Create/Update | Delete |
|---|---|---|---|
| `ocupacoes` | autenticado | editor/admin + autoria coerente | nunca |
| `usuarios/{próprio uid}` | próprio ou admin | auto-create como visualização | nunca |
| `usuarios/{outro uid}` | admin | admin altera apenas perfil/metadados permitidos | nunca |
| `historicoAlteracoes` | autenticado | backend apenas | nunca pelo cliente |
| `historicoAcessos` | autenticado | backend apenas | nunca pelo cliente |
| qualquer outra | negado | negado | negado |

Particularidades:

- o frontend permite a qualquer autenticado ler histórico operacional;
- o serviço de acessos só abre a UI para admin, embora as Rules de
  `historicoAcessos` permitam leitura a autenticados;
- email e nome do usuário são preservados na promoção/revogação;
- revogar `editor` no documento bloqueia novas escritas imediatamente.

## 5. Índices e consultas

Não há índices compostos no arquivo versionado. Consultas atuais:

- listener sem filtros em `ocupacoes`;
- `where(ocupacaoId == ...)` no histórico;
- `where(ocupacaoId in [...até 10])` em lotes;
- `orderBy(executadoEm desc)` em histórico de acessos.

Essas consultas usam índices simples automáticos. Se uma futura alteração combinar filtros
e ordenação, a necessidade de índice deve ser validada antes de publicar.

## 6. Base local versus produção

`src/data/ocupacoes.json` é uma referência histórica:

- 7.233 linhas;
- datas entre 01/01/2027 e 01/01/2028;
- 4 tipos;
- site ION;
- não contém `canal` nem `statusRegistro` originalmente; ambos são normalizados em runtime.

Ela **não contém necessariamente**:

- edições feitas pelos usuários;
- novas alocações;
- canais adicionados;
- registros inativados;
- autoria;
- históricos;
- usuários/perfis.

Nunca compare contagem de produção a 7.233 como se fosse obrigação.

## 7. Escritas e atomicidade

- `FirestoreDataRepository.updateMany` divide em batches de até 400 documentos.
- Cada batch é atômico, mas uma operação com mais de 400 documentos envolve vários batches
  e não é atômica entre os batches.
- Todos recebem o mesmo `operationId`.
- `batch.set` sem merge substitui o documento pela estrutura preparada + metadados. Não
  adicionar campos fora do modelo esperando preservação automática.
- As Functions geram um documento de histórico por ocupação alterada.

## 8. Backup

### Situação confirmada

- Não existe script versionado de backup completo.
- Não foi encontrada configuração versionada de backup agendado, PITR ou exportação
  gerenciada.
- A exportação XLSX da interface cobre somente `ocupacoes` e exclui metadados de autoria,
  usuários e históricos.
- O JSON local é baseline histórico, não backup.
- `DataRepository.reset()` é intencionalmente no-op no Firestore.

### Procedimento mínimo antes de futura alteração de dados

Este procedimento é recomendação operacional e precisa de autorização:

1. Identificar o banco correto: `gglobo-pea-hdg-prd` / `mapa-de-calor`.
2. Registrar data, responsável, motivo e commit.
3. Fazer exportação gerenciada do Firestore por ferramenta oficial para armazenamento
   controlado, incluindo todas as coleções.
4. Verificar IAM, destino, retenção e conclusão do job.
5. Opcionalmente, baixar a exportação XLSX da aplicação como cópia funcional de
   `ocupacoes`.
6. Preservar o commit de Rules/Functions/frontend correspondente.
7. Testar capacidade de leitura/restauração em ambiente isolado antes de qualquer mudança.

Bucket, agenda, retenção, política corporativa e comando exato **não puderam ser
confirmados**; não inventar nem executar sem o responsável.

## 9. Restauração

Não há restauração automatizada validada no repositório.

### O que não usar como restauração

- `scripts/import-ocupacoes.cjs`: faz upsert do JSON antigo, não remove extras e não
  restaura usuários/históricos/metadados.
- importação XLSX da UI: apenas atualiza IDs já existentes; não recria documentos ausentes.
- `reset()`: não faz nada no Firestore.

### Procedimento seguro a definir com o responsável

1. Congelar escritas ou definir janela de manutenção.
2. Confirmar export/backup e ponto de restauração.
3. Restaurar primeiro em banco/projeto isolado.
4. Validar contagens, amostras, IDs, perfis, auditorias e regras.
5. Planejar impacto dos triggers de auditoria durante a restauração.
6. Obter aprovação antes de tocar produção.
7. Após restaurar, executar matriz de validação e registrar evidências.

O comando de restore, destino de backup e política de rollback não estão confirmados.

## 10. Riscos de futuras alterações

- Usar o database `(default)` criaria/leia dados no lugar errado.
- Alterar IDs quebra importação e vínculo de histórico.
- Atualizar `ocupacoes` sem autoria viola Rules e perde atribuição.
- Admin UID divergente entre frontend e Rules causa UI/autorização inconsistentes.
- Admin SDK e service account ignoram Rules e ampliam o dano potencial.
- Importação em massa gera muitas escritas e auditorias.
- A coleção inteira em listener pode elevar custo/memória à medida que cresce.
- Mudanças de schema precisam considerar normalização de documentos antigos e exportação de
  19 colunas.
- Restore pode acionar Functions e gerar histórico em massa.
