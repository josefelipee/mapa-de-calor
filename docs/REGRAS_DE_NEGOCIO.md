# Regras de negócio

## 1. Conceitos

### Registro diário

Um documento de `ocupacoes` representa uma linha de ocupação em uma data. Uma alocação
original pode atravessar dias e, por isso, aparecer em várias linhas.

### Alocação distinta

Somente o indicador “Registros exibidos” deduplica linhas. A chave funcional é:

```text
DT_HR_INICIO_RECURSO + PROJETO + SITE + CANAL
```

Se `DT_HR_INICIO_RECURSO` estiver vazio, usa-se o `id` interno. Não aplicar essa
deduplicação ao mapa, métricas, tooltip, Drawer, drag ou exportação.

### Campos de data

- `data` (`YYYY-MM-DD`) é a fonte de verdade da célula.
- `semana`, `dia` e `mes` são sempre recalculados a partir de `data`.
- Alterar a data pelo drag não altera início/fim, projeto, canal, tipo, status ou duração.

## 2. Papéis e permissões

| Ação | Visualizador | Editor | Admin |
|---|:---:|:---:|:---:|
| Login e leitura do mapa | Sim | Sim | Sim |
| Usar filtros/visões | Sim | Sim | Sim |
| Consultar Drawer/histórico | Sim | Sim | Sim |
| Exportar base completa | Sim | Sim | Sim |
| Criar/editar/inativar alocação | Não | Sim | Sim |
| Arrastar alocação | Não | Sim | Sim |
| Importar atualizações XLSX | Não | Sim | Sim |
| Gerenciar perfis | Não | Não | Sim |

A segurança real está em `firestore.rules`, não apenas na interface.

### Resolução do papel

1. UID fixo em `ADMIN_UIDS`/Rules → `admin`.
2. `usuarios/{uid}.perfil == editor` → `editor`.
3. Qualquer outro autenticado → `viewer`.
4. Primeiro acesso cria `usuarios/{uid}` como `visualizacao`.

Admin não é concedido pela interface.

## 3. Estado inicial dos filtros

| Filtro | Valor inicial |
|---|---|
| Data inicial | `2027-01-01` |
| Data final | `2027-12-31` |
| Projeto | Todos |
| Canal | Todos |
| Tipo | EVENTO ESPORTIVO, PROGRAMA e ENTRETENIMENTO |
| Tipo excluído inicialmente | `SEM CONTROLE` |
| Status registro | `ATIVO` |
| Visão | Macro |
| Painel “Ações” | Fechado |

`SEM CONTROLE` continua disponível e pode ser reincluído pelo usuário.

## 4. Modelo de multiseleção

Projeto, Tipo e Canal usam estado explícito:

- `selectionMode = all`: todos os valores disponíveis; a lista selecionada fica vazia;
- `selectionMode = custom` + lista: somente itens listados;
- `selectionMode = custom` + lista vazia: nenhum item.

Marcar todos os itens normaliza novamente para `all`. A pesquisa apenas filtra as opções
visíveis e nunca altera a seleção.

### Dependências entre listas

- Projetos disponíveis respeitam Data + Tipo + Canal + Status, mas não o próprio filtro de
  projeto.
- Canais disponíveis respeitam Data + Tipo + Status, mas não o próprio filtro de canal.
- Sites disponíveis são extraídos da coleção completa e usados como sugestões na ficha.

## 5. Cálculos

### Ocupação diária

```text
total do dia = SUM(novaColunaOrcada de todas as linhas filtradas no dia)
percentual do dia = total do dia / 102 * 100
```

`102` é capacidade fixa e centralizada em `heatmapConfig.ts`.

### Composição por projeto

Dentro do dia, soma-se `novaColunaOrcada` por `projeto`. O percentual de cada projeto
também usa a capacidade fixa 102, e não o total do dia como denominador.

### Métricas semanais

- **Total:** soma dos percentuais diários do intervalo na semana.
- **Média:** total dividido por todos os dias do intervalo naquela semana; dia sem dado
  conta como zero.
- **Pico:** maior percentual diário e sua data.

O gráfico lateral colore valores positivos relativamente ao mínimo, média e máximo do
conjunto exibido. Essa escala é diferente das faixas fixas do heatmap.

### Calendário compatível com Excel

- Semana começa na segunda-feira.
- `WEEKNUM(DATA, 2)`: a semana que contém 1º de janeiro é a semana 1.
- `WEEKDAY(DATA, 2)`: segunda = 1, ..., domingo = 7.
- Datas são calculadas em UTC ao meio-dia para evitar deslocamentos de fuso.
- Semana 53 e percentual acima de 100% são aceitos.

Casos de referência:

| Data | Semana | Dia |
|---|---:|---:|
| 01/01/2027 | 1 | 5 (sexta) |
| 04/01/2027 | 2 | 1 (segunda) |
| 31/12/2027 | 53 | 5 (sexta) |

## 6. Grade do mapa

- O período selecionado define a grade, não a existência de registros.
- Todas as semanas e dias do período permanecem visíveis após qualquer filtro.
- Células vazias dentro do período:
  - recebem drop;
  - permitem nova alocação para editor/admin;
  - mostram a data no `title`.
- Dias que pertencem à semana visual, mas estão fora de Data Inicial/Final, são neutros e
  sem interação.
- Na virada de mês, a linha fica no mês do primeiro dia da semana que esteja dentro do
  período.
- Visão Macro mostra o percentual; Detalhada mostra até seis projetos e “Outros N”.

### Faixas fixas

O percentual é arredondado antes de escolher a faixa:

| Percentual exibido | Cor |
|---|---|
| 0–80% | Verde |
| 81–100% | Amarelo |
| 101–120% | Laranja |
| >120% | Vermelho |

## 7. Drag & drop

### Pré-condições

- usuário `editor` ou `admin`;
- projeto em modo `custom`;
- exatamente um projeto selecionado;
- origem com ao menos um registro visível.

### Seleção do que será movido

São selecionados na coleção completa os registros que atendem simultaneamente:

- `data == origem`;
- `projeto == projeto único selecionado`;
- filtro de Tipo;
- filtro de Canal;
- filtro de Status.

O filtro de projeto é representado pelo único projeto selecionado. Essa regra existe para
que o drag mova exatamente o conteúdo que o usuário está vendo. Em especial, filtrar
SPORTV não pode mover linhas GETV do mesmo projeto.

### Operação

1. Ao soltar em outra data, conta-se novamente o conjunto movível.
2. Se houver registros, abre-se confirmação com origem, destino, projeto e quantidade.
3. Confirmar altera somente `data`.
4. O repositório recalcula os derivados e grava todos com o mesmo `operationId`.
5. O listener em tempo real atualiza a tela.

Destino vazio é válido se estiver dentro do período. Soltar na própria origem não faz nada.

## 8. Registros

### Criação manual

Disponível pelo painel “Ações”, pelo Drawer ou por célula vazia. Campos iniciais:

- IDs internos gerados no cliente;
- `status = Alocação`;
- `statusRegistro = ATIVO`;
- `idPlanilha`, `nmRecurso`, `tipo2 = "-"`;
- duração 0 até preenchimento.

Validação obrigatória na criação:

- Data;
- início e fim;
- fim posterior ao início;
- projeto;
- tipo;
- status;
- site;
- status do registro;
- duração maior que zero.

Canal não é obrigatório.

### Edição

- Viewer abre em modo leitura.
- Editor/admin altera campos exibidos e salva.
- `idPlanilha`/ID é exibido como somente leitura.
- Semana/Dia/Mês são pré-visualizados e recalculados.
- Não há exclusão física; usa-se `INATIVO`.
- O código atual não chama a mesma validação completa da criação ao editar. Preservar o
  comportamento até existir requisito aprovado; tratar como risco em mudanças futuras.

### Badge de canal

Somente a aba **Registros** do Drawer mostra badge:

- `GETV` (trim/case-insensitive): azul;
- demais canais: cinza;
- canal vazio: sem badge.

Não estender automaticamente o destaque ao Resumo, Histórico, Tooltip ou visão Detalhada:
o escopo foi explicitamente limitado.

## 9. Exportação

- Disponível a qualquer usuário autenticado.
- Exporta a coleção completa carregada, ignorando filtros visuais.
- Aba `Base`, Excel Table `Tabela1`, 19 colunas, autofiltro e linha 1 congelada.
- Ordem das colunas é contrato:

  1. `DT_HR_INICIO_RECURSO`
  2. `DT_HR_FIM_RECURSO`
  3. `Semana`
  4. `Dia`
  5. `Mês`
  6. `DS_PROJETO_ENGENHARIA_PROJETO_PRODUTO`
  7. `Tipo`
  8. `ID`
  9. `NM_RECURSO`
  10. `Status`
  11. `Tipo2`
  12. `SITE`
  13. `CANAL`
  14. `DATA`
  15. `Hora2`
  16. `Hora Orçada`
  17. `Nova Coluna Orçada`
  18. `STATUS_REGISTRO`
  19. `ID_REGISTRO`

- `Hora2` e `Hora Orçada` nulas saem como `-`.
- Semana/Dia/Mês são recalculados.
- `ID_REGISTRO` é essencial para reimportação.
- Metadados de autoria/auditoria não são exportados.

## 10. Importação pela interface

- Somente editor/admin.
- Exige `.xlsx` com todas as 19 colunas; ordem pode variar porque o parser usa cabeçalhos.
- Lê aba `Base`; se não existir, tenta a primeira aba.
- Correspondência somente por `ID_REGISTRO`.
- Atualiza apenas registros existentes e somente quando há diferença.
- Linha inválida ou ID não encontrado é reportado e ignorado.
- Não cria registros, não exclui documentos e não processa linhas totalmente vazias.
- Semana/Dia/Mês da planilha são ignorados como fonte; são recalculados de `DATA`.
- Valores mapeados substituem os valores atuais, inclusive vazios válidos.

## 11. Auditoria

### Ocupações

- CREATE registra valores iniciais relevantes.
- UPDATE compara os campos auditáveis e não grava histórico se não houve mudança real.
- Cada histórico guarda ID da ocupação, ação, usuário, data do servidor, `operationId` e
  diffs.
- Deleção não é auditada porque a deleção é proibida.

### Acessos

- Somente mudança real de `perfil` entre `visualizacao` e `editor`.
- Criação e remoção de usuário são ignoradas pelo trigger.
- Guarda usuário afetado, perfil anterior/novo, executor e timestamp do servidor.

## 12. Regras de preservação

Qualquer evolução deve manter:

- semântica do calendário Excel;
- capacidade e faixas;
- separação entre contador distinto e linhas do mapa;
- base completa na exportação;
- atualização por ID interno na importação;
- drag canal-aware e limitado ao visível;
- grade vazia disponível para destino;
- ausência de delete;
- autoria e auditoria;
- acesso viewer/editor/admin;
- banco nomeado correto.

