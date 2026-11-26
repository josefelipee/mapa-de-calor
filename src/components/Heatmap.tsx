import { useEffect } from 'react';
import type { SemanaCalculated, DiaCalculated, ViewMode } from '../types';
import { HeatmapCell, type DragCellHandlers } from './HeatmapCell';
import { MESES_ABREV, MESES_EXTENSO } from '../config/heatmapConfig';
import { parseData, addDias } from '../utils/dateUtils';

interface HeatmapProps {
  semanas: SemanaCalculated[];
  dataInicial: string;
  dataFinal: string;
  onCellClick: (dia: DiaCalculated) => void;
  viewMode: ViewMode;
  semanaSelecionada: number | null;
  drag?: DragCellHandlers;
  podeCriar?: boolean;
  onCriarDia?: (data: string) => void;
}

const DIAS_LABEL = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];

interface GrupoMes {
  key: string;
  ano: number;
  mes: number;
  label: string;
  semanas: SemanaCalculated[];
}

/** Data (YYYY-MM-DD) de uma célula da semana, inclusive em semanas sem registros. */
function dataDaCelula(semana: SemanaCalculated, diaSemana: number): string {
  return addDias(semana.inicio, diaSemana - 1);
}

function agruparPorMes(semanas: SemanaCalculated[], dataInicial: string): GrupoMes[] {
  const map = new Map<string, GrupoMes>();
  for (const semana of semanas) {
    // Semana que começa antes do filtro é exibida no mês do primeiro dia dentro do período.
    const referencia = semana.inicio < dataInicial ? dataInicial : semana.inicio;
    const ref = parseData(referencia);
    const ano = ref.getUTCFullYear();
    const mes = ref.getUTCMonth() + 1;
    const key = `${ano}-${String(mes).padStart(2, '0')}`;
    let grupo = map.get(key);
    if (!grupo) {
      grupo = { key, ano, mes, label: MESES_ABREV[mes - 1], semanas: [] };
      map.set(key, grupo);
    }
    grupo.semanas.push(semana);
  }
  return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
}

export function Heatmap({
  semanas,
  dataInicial,
  dataFinal,
  onCellClick,
  viewMode,
  semanaSelecionada,
  drag,
  podeCriar,
  onCriarDia,
}: HeatmapProps) {
  useEffect(() => {
    if (semanaSelecionada == null) return;
    const el = document.getElementById(`semana-${semanaSelecionada}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [semanaSelecionada]);

  if (semanas.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
        Nenhum dado encontrado para o período/filtro selecionado.
      </div>
    );
  }

  const meses = agruparPorMes(semanas, dataInicial);
  const semestre1 = meses.filter(m => m.mes <= 6);
  const semestre2 = meses.filter(m => m.mes >= 7);
  const detalhada = viewMode === 'detalhada';

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <BlocoSemestre
        meses={semestre1}
        dataInicial={dataInicial}
        dataFinal={dataFinal}
        detalhada={detalhada}
        semanaSelecionada={semanaSelecionada}
        onCellClick={onCellClick}
        drag={drag}
        podeCriar={podeCriar}
        onCriarDia={onCriarDia}
      />
      <BlocoSemestre
        meses={semestre2}
        dataInicial={dataInicial}
        dataFinal={dataFinal}
        detalhada={detalhada}
        semanaSelecionada={semanaSelecionada}
        onCellClick={onCellClick}
        drag={drag}
        podeCriar={podeCriar}
        onCriarDia={onCriarDia}
      />
    </div>
  );
}

function BlocoSemestre({
  meses,
  dataInicial,
  dataFinal,
  detalhada,
  semanaSelecionada,
  onCellClick,
  drag,
  podeCriar,
  onCriarDia,
}: {
  meses: GrupoMes[];
  dataInicial: string;
  dataFinal: string;
  detalhada: boolean;
  semanaSelecionada: number | null;
  onCellClick: (dia: DiaCalculated) => void;
  drag?: DragCellHandlers;
  podeCriar?: boolean;
  onCriarDia?: (data: string) => void;
}) {
  const ano = meses[0]?.ano;
  const inicioIdx = meses[0] ? meses[0].mes - 1 : 0;
  const fimIdx = meses[meses.length - 1] ? meses[meses.length - 1].mes - 1 : 5;
  const tituloCompleto =
    meses.length === 0
      ? 'Semestre'
      : `${MESES_EXTENSO[inicioIdx].toUpperCase()} – ${MESES_EXTENSO[fimIdx].toUpperCase()} ${ano}`;

  return (
    <section className="flex h-[calc(100vh-12rem)] flex-col overflow-hidden rounded-lg border border-gray-200 bg-white">
      <header className="z-30 shrink-0 border-b border-gray-100 bg-white px-3 py-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-gray-700">{tituloCompleto}</h3>
      </header>

      {meses.length === 0 ? (
        <p className="px-3 py-6 text-center text-xs text-gray-400">Sem dados neste semestre.</p>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto scrollbar-thin">
          <table className="w-full table-fixed border-collapse">
            <thead>
              <tr>
                <th className="sticky left-0 top-0 z-30 w-8 border-b border-r border-gray-100 bg-white" />
                <th className="sticky left-8 top-0 z-30 w-9 border-b border-r border-gray-100 bg-white py-1.5 pl-1 text-left text-[9px] font-semibold uppercase tracking-wider text-gray-400">
                  Sem
                </th>
                {DIAS_LABEL.map(d => (
                  <th
                    key={d}
                    className="sticky top-0 z-20 border-b border-gray-100 bg-white py-1.5 text-center text-[9px] font-semibold uppercase tracking-wider text-gray-400"
                  >
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {meses.map(mes =>
                mes.semanas.map((semana, i) => {
                  const selecionada = semanaSelecionada === semana.semana;
                  const atenuada = semanaSelecionada != null && !selecionada;
                  const bgSemana = selecionada ? 'bg-blue-50' : 'bg-white';
                  return (
                    <tr
                      key={`${mes.key}-${semana.semana}`}
                      id={`semana-${semana.semana}`}
                      className={`transition-opacity ${selecionada ? 'bg-blue-50/70' : ''} ${
                        atenuada ? 'opacity-40' : ''
                      }`}
                    >
                      {i === 0 && (
                        <td
                          rowSpan={mes.semanas.length}
                          className="sticky left-0 z-10 w-8 border-b border-r border-gray-100 bg-gray-50 text-center align-middle"
                        >
                          <span className="text-[10px] font-bold uppercase tracking-wide text-gray-500">
                            {mes.label}
                          </span>
                        </td>
                      )}
                      <td
                        className={`sticky left-8 z-10 w-9 border-b border-r border-gray-50 py-0 pl-1 align-top text-[9px] tabular-nums text-gray-400 ${bgSemana}`}
                      >
                        {semana.semana}
                      </td>
                      {[1, 2, 3, 4, 5, 6, 7].map(diaSemana => {
                        const dataCelula = dataDaCelula(semana, diaSemana);
                        const foraDoIntervalo = dataCelula < dataInicial || dataCelula > dataFinal;
                        return (
                          <td key={diaSemana} className="border-b border-gray-50 px-[2px] py-0.5 align-top">
                            <HeatmapCell
                              dia={semana.dias.get(diaSemana)}
                              dataCelula={dataCelula}
                              foraDoIntervalo={foraDoIntervalo}
                              onClick={onCellClick}
                              detalhada={detalhada}
                              drag={drag}
                              podeCriar={podeCriar}
                              onCriarVazio={onCriarDia}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
