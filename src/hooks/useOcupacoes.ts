import { useState, useMemo, useCallback, useEffect } from 'react';
import type { Ocupacao, Filtros, User, Ator } from '../types';
import { dataRepository } from '../services/repository';
import { agruparPorDia, agruparPorSemana, calcularMetricasSemanais, contarAlocacoesDistintas } from '../utils/calculations';
import { selecionarParaMover, comNovaData } from '../utils/ocupacao';
import { atendeSelecao, type Selecao } from '../utils/multiselect';

function novoOperationId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `op-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
}

function atendeStatus(statusRegistro: string | undefined, filtro: Filtros['statusRegistro']): boolean {
  if (filtro === 'TODOS') return true;
  return (statusRegistro ?? 'ATIVO') === filtro;
}

export function useOcupacoes(filtros: Filtros, user: User | null) {
  const [ocupacoes, setOcupacoes] = useState<Ocupacao[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    // Assina somente quando autenticado. Recria o listener ao trocar de usuário
    // (login/logout) — sem depender de F5.
    if (!user?.uid) {
      setOcupacoes([]);
      setCarregando(true);
      return;
    }

    setCarregando(true);
    const unsub = dataRepository.subscribe(
      registros => {
        setOcupacoes(registros);
        setCarregando(false);
      },
      () => {
        // Erro do Firestore: não deixar o loading infinito.
        setCarregando(false);
      }
    );
    return unsub;
  }, [user?.uid]);

  const atualizarRegistro = useCallback(
    (registro: Ocupacao) => {
      if (!user) return;
      const ator: Ator = { uid: user.uid, email: user.email, operationId: novoOperationId() };
      void dataRepository.update(registro, ator);
    },
    [user]
  );

  const criarAlocacao = useCallback(
    (registro: Ocupacao) => {
      if (!user) return;
      const ator: Ator = { uid: user.uid, email: user.email, operationId: novoOperationId() };
      void dataRepository.create(registro, ator);
    },
    [user]
  );

  const atualizarEmLote = useCallback(
    (registros: Ocupacao[]) => {
      if (!user || registros.length === 0) return;
      const ator: Ator = { uid: user.uid, email: user.email, operationId: novoOperationId() };
      void dataRepository.updateMany(registros, ator);
    },
    [user]
  );

  const restaurar = useCallback(() => {
    void dataRepository.reset();
  }, []);

  // Lista de projetos respeita Data + Tipos + Status + Canais, mas NÃO o próprio filtro de projeto.
  const projetosDisponiveis = useMemo(() => {
    const set = new Set<string>();
    for (const o of ocupacoes) {
      if (o.data < filtros.dataInicial || o.data > filtros.dataFinal) continue;
      if (!atendeSelecao(o.tipo, { selectionMode: filtros.tiposSelectionMode, values: filtros.selectedTipos })) continue;
      if (!atendeSelecao(o.canal ?? '', { selectionMode: filtros.canaisSelectionMode, values: filtros.selectedCanais })) continue;
      if (!atendeStatus(o.statusRegistro, filtros.statusRegistro)) continue;
      set.add(o.projeto);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [
    ocupacoes,
    filtros.dataInicial,
    filtros.dataFinal,
    filtros.tiposSelectionMode,
    filtros.selectedTipos,
    filtros.canaisSelectionMode,
    filtros.selectedCanais,
    filtros.statusRegistro,
  ]);

  // Lista de canais: Data + Tipos + Status (sem aplicar o próprio filtro de canal).
  const canaisDisponiveis = useMemo(() => {
    const set = new Set<string>();
    for (const o of ocupacoes) {
      if (o.data < filtros.dataInicial || o.data > filtros.dataFinal) continue;
      if (!atendeSelecao(o.tipo, { selectionMode: filtros.tiposSelectionMode, values: filtros.selectedTipos })) continue;
      if (!atendeStatus(o.statusRegistro, filtros.statusRegistro)) continue;
      const canal = (o.canal ?? '').trim();
      if (canal) set.add(canal);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [
    ocupacoes,
    filtros.dataInicial,
    filtros.dataFinal,
    filtros.tiposSelectionMode,
    filtros.selectedTipos,
    filtros.statusRegistro,
  ]);

  const dadosFiltrados = useMemo(() => {
    const filtraProjeto = filtros.selectionMode === 'custom';
    const selTipos: Selecao = {
      selectionMode: filtros.tiposSelectionMode,
      values: filtros.selectedTipos,
    };
    return ocupacoes.filter(o => {
      if (o.data < filtros.dataInicial || o.data > filtros.dataFinal) return false;
      if (!atendeSelecao(o.tipo, selTipos)) return false;
      if (!atendeSelecao(o.canal ?? '', { selectionMode: filtros.canaisSelectionMode, values: filtros.selectedCanais })) return false;
      if (!atendeStatus(o.statusRegistro, filtros.statusRegistro)) return false;
      if (filtraProjeto && !filtros.selectedProjects.includes(o.projeto)) return false;
      return true;
    });
  }, [
    ocupacoes,
    filtros.dataInicial,
    filtros.dataFinal,
    filtros.tiposSelectionMode,
    filtros.selectedTipos,
    filtros.canaisSelectionMode,
    filtros.selectedCanais,
    filtros.selectionMode,
    filtros.selectedProjects,
    filtros.statusRegistro,
  ]);

  const dias = useMemo(() => agruparPorDia(dadosFiltrados), [dadosFiltrados]);
  const semanas = useMemo(
    () => agruparPorSemana(Array.from(dias.values()), filtros.dataInicial, filtros.dataFinal),
    [dias, filtros.dataInicial, filtros.dataFinal]
  );
  const metricasSemanais = useMemo(
    () => calcularMetricasSemanais(dias, filtros.dataInicial, filtros.dataFinal),
    [dias, filtros.dataInicial, filtros.dataFinal]
  );

  const sitesDisponiveis = useMemo(() => {
    const set = new Set<string>();
    for (const o of ocupacoes) {
      const s = (o.site ?? '').trim();
      if (s) set.add(s);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [ocupacoes]);

  const contarMoviveis = useCallback(
    (dataOrigem: string, projeto: string): number =>
      selecionarParaMover(ocupacoes, {
        dataOrigem,
        projeto,
        tipos: { selectionMode: filtros.tiposSelectionMode, values: filtros.selectedTipos },
        canais: { selectionMode: filtros.canaisSelectionMode, values: filtros.selectedCanais },
        statusRegistro: filtros.statusRegistro,
      }).length,
    [
      ocupacoes,
      filtros.tiposSelectionMode,
      filtros.selectedTipos,
      filtros.canaisSelectionMode,
      filtros.selectedCanais,
      filtros.statusRegistro,
    ]
  );

  const moverAlocacao = useCallback(
    (dataOrigem: string, dataDestino: string, projeto: string): number => {
      if (!user) return 0;
      const registros = selecionarParaMover(ocupacoes, {
        dataOrigem,
        projeto,
        tipos: { selectionMode: filtros.tiposSelectionMode, values: filtros.selectedTipos },
        canais: { selectionMode: filtros.canaisSelectionMode, values: filtros.selectedCanais },
        statusRegistro: filtros.statusRegistro,
      });
      if (registros.length === 0) return 0;
      const ator: Ator = { uid: user.uid, email: user.email, operationId: novoOperationId() };
      void dataRepository.updateMany(comNovaData(registros, dataDestino), ator);
      return registros.length;
    },
    [
      ocupacoes,
      user,
      filtros.tiposSelectionMode,
      filtros.selectedTipos,
      filtros.canaisSelectionMode,
      filtros.selectedCanais,
      filtros.statusRegistro,
    ]
  );

  return {
    ocupacoes,
    carregando,
    dias,
    semanas,
    metricasSemanais,
    projetosDisponiveis,
    canaisDisponiveis,
    sitesDisponiveis,
    totalRegistros: contarAlocacoesDistintas(dadosFiltrados),
    atualizarRegistro,
    criarAlocacao,
    atualizarEmLote,
    contarMoviveis,
    moverAlocacao,
    restaurar,
  };
}
