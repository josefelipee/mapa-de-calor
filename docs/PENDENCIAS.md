# Pendências e oportunidades

Este documento separa o que está realmente planejado do que foi apenas identificado na
auditoria. **Nada aqui autoriza implementação.**

## 1. Pendência confirmada

### Paginação/carga sob demanda no Firestore

O `README.md` registra como próximo passo:

> Paginação/carga sob demanda no Firestore (se o volume crescer).

Estado atual:

- o frontend assina a coleção inteira `ocupacoes`;
- filtros são aplicados no cliente;
- 7.233 linhas existem no baseline histórico, mas o volume de produção não foi consultado.

Antes de implementar:

- medir volume, custo e tempo real em produção;
- decidir quais filtros podem ser feitos no servidor;
- projetar índices;
- preservar exportação da base completa;
- preservar métricas e grade anual;
- definir como listener/paginação convivem;
- testar importação/drag com dados não carregados.

Não há solução aprovada.

## 2. Itens do README já concluídos

Não tratar como pendentes:

- histórico de alterações — implementado;
- importação XLSX pela aplicação — implementada.

## 3. Lacunas operacionais identificadas (não aprovadas)

### Backup e restauração

- Não há script completo, backup agendado ou restore testado no repositório.
- Ações necessárias: confirmar política corporativa, destino, retenção, PITR e teste em
  ambiente isolado.

### Homologação/emuladores

- Não há projeto de staging nem Firebase Emulator Suite configurados.
- Hoje o desenvolvimento autenticado pode apontar para produção, o que eleva risco.

### CI

- Não há GitHub Actions ou outro pipeline versionado.
- Build/test/deploy dependem de procedimento manual.

### Testes de infraestrutura

- Não há testes automatizados de Firestore Rules.
- Não há testes das Cloud Functions.
- Não há E2E da autenticação, permissões, Drawer ou drag.

Essas lacunas não significam que o sistema está com defeito; são controles de engenharia a
avaliar.

## 4. Riscos técnicos a analisar antes de futuras evoluções

### Escritas assíncronas sem feedback completo

`useOcupacoes` dispara algumas Promises com `void`. Drag, edição e importação podem fechar ou
mostrar sucesso antes de confirmação da escrita; erros ficam pouco visíveis.

Possível evolução (não aprovada): aguardar resultado, exibir progresso/erro e impedir dupla
ação.

### Validação de edição

Criação usa `validarNovaAlocacao`; edição não aplica a mesma validação completa.

Possível evolução (não aprovada): definir com negócio quais regras devem bloquear edição
sem quebrar registros legados.

### Intervalos multianuais

O heatmap guarda ano + semana, mas gráfico lateral, seleção e alguns IDs usam somente número
da semana. Em intervalo com mais de um ano, semanas iguais podem ser combinadas/destacadas.

Possível evolução (não aprovada): chave `{ano, semana}` em todos os fluxos, com testes de
virada e vários anos.

### Atomicidade de importações grandes

Lotes têm 400 documentos. Acima disso, falha intermediária pode deixar operação parcial.

Possível evolução (não aprovada): controle de progresso, retomada/idempotência e relatório
por lote.

### Crescimento da auditoria

Históricos não têm política de retenção/paginação no código. Consultas do histórico de
acesso escutam toda a coleção.

Possível evolução (não aprovada): paginação, retenção e índices conforme política.

### Portabilidade dos scripts

Scripts têm projeto/site/database e fallback de credencial/caminhos absolutos hardcoded.
`convert.cjs` também assume `sheet2.xml`.

Possível evolução (não aprovada): parâmetros explícitos, dry-run, confirmação e bloqueio de
produção por padrão.

### Bundle

O asset principal está em ~1,0 MB (269,62 kB gzip). ExcelJS já é dinâmico, mas não há meta
de performance definida.

Possível evolução (não aprovada): medir antes de otimizar; não atualizar dependências ou
quebrar chunks sem necessidade.

### Duplicação de helpers

Há lógica genérica em `multiselect.ts` e lógica histórica de projeto em
`projectSelection.ts`.

Possível evolução (não aprovada): consolidar apenas com testes de regressão dos três filtros.

### Documentação original desatualizada

O README contém referências a 17 colunas, editores no arquivo e próximos passos já
concluídos. A documentação de transição registra a situação correta.

Possível evolução: atualizar README em tarefa documental separada, sem apagar contexto
histórico.

## 5. Melhorias que exigem decisão de negócio

Não há aprovação atual para:

- colorir GETV em outras áreas;
- adicionar cores a outros canais;
- criar registros via importação;
- exportar apenas o filtro;
- exclusão física;
- mudar capacidade 102/faixas/calendário;
- editar administradores pela UI;
- separar ou agregar Resumo/Tooltip por canal;
- trocar login/provedor;
- mudar período padrão;
- migrar projeto ou banco.

## 6. Priorização sugerida para discussão

Sem representar compromisso:

1. confirmar e testar backup/restauração;
2. criar ambiente isolado/emuladores;
3. adicionar testes de Rules e CI de build/test;
4. medir escala/custo para decidir paginação;
5. melhorar feedback de escrita;
6. tratar multiano se virar requisito.

