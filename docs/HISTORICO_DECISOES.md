# Histórico de decisões técnicas

Este documento registra decisões que precisam ser preservadas. Para a lista commit a commit,
consulte [`../HISTORICO-MELHORIAS.md`](../HISTORICO-MELHORIAS.md).

## 1. Linha do tempo resumida

| Versão | Data | Decisões principais |
|---|---|---|
| v1.0 | 07/10/2026 | MVP React/Vite/TS e compatibilidade com planilha |
| v1.1 | 08/10/2026 | Dois semestres, métricas, multiselect, Excel e Repository |
| v1.2 | 09/10/2026 | Status lógico, drag, Firebase/OIDC e auditoria |
| v1.3 | 13/10/2026 | Perfis por documento, Functions Gen 2 e Node 22 |
| v1.4 | 15/10/2026 | Criação manual e auditoria CREATE |
| v1.5 | 19/10/2026 | Canal, importação em massa e contrato Excel de 19 colunas |
| v1.6 | 21/10/2026 | Contador distinto, drag por canal, ações recolhidas e badge GETV |
| v1.7 | 26/11/2026 | Grade completa independente dos dados filtrados |

## 2. Decisões arquiteturais

### SPA no Firebase

**Decisão:** frontend React estático no Firebase Hosting; dados e autenticação via Firebase
SDK; sem API própria.

**Motivo:** aplicação interativa, leitura em tempo real e integração com ambiente Firebase
corporativo já existente.

**Consequência:** filtros/cálculos estão no cliente e a coleção inteira é assinada.

### Banco nomeado

**Decisão:** usar Firestore `mapa-de-calor`, não `(default)`, no projeto compartilhado
`gglobo-pea-hdg-prd`.

**Consequência:** toda integração precisa informar database ID explicitamente. Esquecer isso
é risco crítico.

### Repository

**Decisão:** componentes não acessam `ocupacoes` diretamente; usam `DataRepository`.

**Motivo:** desacoplar Firestore e manter implementação local como referência.

**Consequência:** novas operações de ocupação devem passar pelo contrato e preservar
autoria/auditoria.

### Auditoria por triggers

**Decisão:** Cloud Functions Gen 2 `onDocumentWritten`, sem callables.

**Motivo:** auditoria independente da interface e aplicável a gravações em lote.

**Consequência:** Functions precisam estar implantadas e apontar ao banco nomeado.

## 3. Decisões de autenticação e acesso

### OIDC corporativo

Login usa popup Firebase OIDC, scopes `openid`, `email`, `profile`, com persistência por
sessão do navegador.

### Perfil como documento

**Decisão:** `usuarios/{uid}.perfil` é a fonte de verdade de editor; custom claims e
solicitações/callables foram removidos.

**Motivo:** revogação imediata sem esperar renovação do token.

### Admin por UID fixo

**Decisão:** admin é bootstrap por UID nas Rules e frontend. Não pode ser promovido na UI.

**Particularidade:** qualquer mudança deve atualizar ambas as listas. Rules são a autoridade
de segurança.

### Primeiro acesso

Usuário cria apenas o próprio documento como `visualizacao`, com campos limitados. Um admin
só pode promovê-lo depois que ele entrar ao menos uma vez.

## 4. Decisões de calendário e cálculo

### Compatibilidade Excel

**Decisão:** replicar `WEEKNUM(..., 2)` e `WEEKDAY(..., 2)` em vez de semana ISO.

**Motivo:** manter números iguais à planilha operacional.

### UTC ao meio-dia

Datas sem hora são representadas em UTC 12:00 nos cálculos/conversões.

**Motivo:** evitar deslocamento de dia por fuso.

### Capacidade fixa 102

Todos os percentuais usam 102. Percentual por projeto usa a mesma capacidade, não o total do
dia.

### Faixa pela porcentagem arredondada

**Decisão:** a cor usa o número arredondado exibido.

**Motivo:** evitar mostrar 80% com cor de 81%.

### Contador distinto sem alterar o mapa

**Decisão:** “Registros exibidos” conta alocações por início + projeto + site + canal.

**Motivo:** alocações que atravessam dias geram várias linhas, mas devem contar uma vez no
indicador.

**Limite explícito:** linhas permanecem separadas no mapa, métricas, tooltip, Drawer e
exportação.

## 5. Decisões de filtros e UI

### Multiselect explícito

**Decisão:** `all` é diferente de `custom []`.

**Motivo:** permitir “Todos”, seleção parcial e “Nenhum” sem ambiguidades.

### `SEM CONTROLE`

**Decisão:** disponível, mas desmarcado no estado inicial.

**Motivo:** excluí-lo somente da visão inicial, sem impedir inclusão posterior.

### Dropdown com portal

**Problema:** dropdown era cortado por overflow/zoom.

**Solução:** Floating UI com portal, `size`/`autoUpdate`; ações e busca fixas e lista rolável.

### Ações em painel inline

**Decisão:** botão “Ações” com chevron abre painel inline abaixo dos filtros; inicialmente
fechado para todos.

**Alternativa descartada:** dropdown flutuante.

**Permissões:** editor/admin veem criar/importar/exportar; viewer apenas exportar.

### Badge GETV

**Decisão:** destacar GETV em azul somente na lista da aba Registros do Drawer.

**Escopos explicitamente não adotados:** Resumo, Histórico, tooltip e visão Detalhada.

## 6. Decisões de drag & drop

### Exatamente um projeto

Drag só fica ativo para editor/admin com um projeto selecionado. Isso torna inequívoco o
projeto que será movido.

### Mover apenas `data`

Início/fim e todos os outros campos permanecem iguais. Semana/Dia/Mês são derivados depois.

### Respeitar o que está visível

**Problema real:** com filtro Canal=SPORTV, arrastar NFL também movia linhas GETV porque a
seleção do drag não aplicava canal.

**Solução:** `ContextoMovimento` passou a incluir seleção de canais; contagem e movimento
usam Data + Projeto + Tipo + Canal + Status.

### Semanas vazias sempre visíveis

**Problema real:** ao filtrar um projeto, semanas sem registros desapareciam e não podiam ser
destino.

**Solução:** grade passa a ser criada pelo intervalo, não pelos dados. Células vazias recebem
drop e criação; dias fora do intervalo ficam sem interação.

## 7. Decisões de registros

### Inativação lógica

Não há delete. `statusRegistro` assume ATIVO/INATIVO e registros antigos sem campo são
normalizados para ATIVO.

### Nova alocação

Criação disponível globalmente, no Drawer e em célula vazia. IDs internos são gerados no
cliente e CREATE é auditado.

### Escrita com autoria

Toda escrita do frontend adiciona e-mail, UID, timestamp do servidor e `operationId`.

## 8. Decisões de Excel

### Exportação completa

**Decisão:** exportar a base completa independentemente dos filtros.

**Motivo:** o Excel funciona como extração operacional/backup funcional, não como relatório
da tela.

### Contrato de 19 colunas

16 colunas originais + `CANAL` + `STATUS_REGISTRO` + `ID_REGISTRO`.

`ID_REGISTRO` mantém o vínculo com Firestore para reimportação.

### Importação apenas como atualização

**Decisão:** importar por `ID_REGISTRO`, ignorar não encontrados e nunca criar.

**Motivo:** reduzir risco de duplicidade e preservar identidade/auditoria.

### ExcelJS dinâmico

Import dinâmico evita carregar a biblioteca pesada na inicialização da SPA.

## 9. Problemas anteriores e soluções

| Problema | Causa | Solução |
|---|---|---|
| Loading após login exigia F5 | listener criado antes da autenticação | assinar `ocupacoes` somente com UID e recriar no login/logout |
| Dropdown cortado | overflow/zoom/layout | Floating UI com portal e autoUpdate |
| Drag movia canal oculto | contexto não incluía canal | incluir canal em seleção, contagem e dependências |
| Semanas vazias desapareciam | semanas derivadas somente dos registros | materializar todas as semanas do intervalo |
| Contador inflado | contava linhas diárias | Set pela chave da alocação, sem mexer nos demais agregadores |
| Deploy falhava em OAuth | DNS/timeout do `gcloud auth` | `google-auth-library` + service account no Node |
| Datas mudavam no Excel/fuso | conversão local | datas UTC e testes de round-trip |
| Perfil demorava a revogar | modelo anterior baseado em token/claims | perfil em documento lido em tempo real e validado nas Rules |
| Base antiga sem novos campos | schema evoluiu | normalizar canal vazio e status ATIVO em runtime |

## 10. Decisões que não devem ser inferidas

- Não existe aprovação para colorir outros canais ou superfícies.
- Não existe aprovação para transformar importação em criação.
- Não existe aprovação para exportar apenas filtros.
- Não existe aprovação para exclusão física.
- Não existe aprovação para migrar banco/projeto, atualizar dependências ou trocar OIDC.
- Não existe aprovação para mudar a regra de semana para ISO.

Qualquer uma dessas mudanças requer novo requisito, análise de dados, testes e autorização.

## 11. Documentação histórica

- `HISTORICO-MELHORIAS.md`: versões v1.0–v1.7 e 32 commits funcionais/documentais da época.
- `Historico-Melhorias.xlsx`: resumo em planilha.
- `README.md`: documentação original; preservar, mas verificar divergências com o código.

