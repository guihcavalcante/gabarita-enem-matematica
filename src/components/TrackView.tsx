import React, { useState } from 'react';
import { ArrowRight, BookMarked, Layers } from 'lucide-react';
import {
  ALL_ENEM_QUESTIONS,
  HABILIDADE_BY_ID,
  PRECALC_BY_ID,
  UNIFIED_MODULES,
  type UnifiedModule,
} from '../data/curriculum';
import type { StoredAttempt } from '../domain/studyEngine';

interface TrackViewProps {
  attempts: Record<string, StoredAttempt>;
  onOpenModuleStudio: (moduleId: string, initialTab: 'm1' | 'm2' | 'proibido', preCalcId?: string) => void;
}

export const TrackView: React.FC<TrackViewProps> = ({ attempts, onOpenModuleStudio }) => {
  const [phaseFilter, setPhaseFilter] = useState<0 | 1 | 2 | 3 | 4>(0);

  const phases = [
    { id: 0 as const, label: 'Todas as 4 fases' },
    { id: 1 as const, label: 'Fase 1 · Base TRI' },
    { id: 2 as const, label: 'Fase 2 · Geometria' },
    { id: 3 as const, label: 'Fase 3 · Funções' },
    { id: 4 as const, label: 'Fase 4 · 900+' },
  ];

  const groupedPhases = ([1, 2, 3, 4] as const).filter(
    (p) => phaseFilter === 0 || phaseFilter === p,
  );

  const getModuleStats = (mod: UnifiedModule) => {
    const m1Qs = ALL_ENEM_QUESTIONS.filter((q) => q.moduleId === mod.id && q.source === 'm1');
    const m2Qs = ALL_ENEM_QUESTIONS.filter((q) => q.moduleId === mod.id && q.source === 'm2');
    const allModQs = [...m1Qs, ...m2Qs];
    const solved = allModQs.filter((q) => Boolean(attempts[q.id]));
    const correct = solved.filter((q) => attempts[q.id]?.isCorrect);
    const m1Solved = m1Qs.filter((q) => Boolean(attempts[q.id])).length;
    const m2Solved = m2Qs.filter((q) => Boolean(attempts[q.id])).length;
    return {
      m1Total: m1Qs.length,
      m1Solved,
      m2Total: m2Qs.length,
      m2Solved,
      total: allModQs.length,
      solved: solved.length,
      accuracyPct: solved.length > 0 ? Math.round((correct.length / solved.length) * 100) : null,
      progressPct: allModQs.length > 0 ? Math.round((solved.length / allModQs.length) * 100) : 0,
    };
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#5B606E] dark:text-[#94A0B4]">
            Trilha Unificada · 15 módulos · 4 fases progressivas
          </p>
          <h1 className="text-3xl font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
            Todos os 4 PDFs em uma única ordem de domínio
          </h1>
          <p className="text-sm text-[#5B606E] dark:text-[#94A0B4] max-w-2xl">
            Cada módulo conecta as habilidades e questões TRI do Material 1, o capítulo de volume do Material 2 e a base de Pré-Cálculo com resoluções manuscritas dos Materiais 3 e 4.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filtrar trilha por fase"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EFECE3] dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-lg self-start"
        >
          {phases.map((p) => {
            const active = phaseFilter === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPhaseFilter(p.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-[#232B3A] text-[#17191F] dark:text-[#ECEFF4] shadow-xs'
                    : 'text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-10">
        {groupedPhases.map((phaseNum) => {
          const mods = UNIFIED_MODULES.filter((m) => m.phase === phaseNum);
          const phaseTitle = mods[0]?.phaseName || `Fase ${phaseNum}`;
          return (
            <section key={phaseNum} className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#E4E2DA] dark:border-[#262D3B] pb-2">
                <h2 className="text-xl font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                  {phaseTitle}
                </h2>
                <span className="text-xs text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
                  {mods.length} módulos
                </span>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {mods.map((mod) => {
                  const st = getModuleStats(mod);
                  const habLabels = mod.habilidadeIds
                    .map((id) => HABILIDADE_BY_ID.get(id)?.code)
                    .filter(Boolean)
                    .join(', ');
                  const preCalcItems = mod.preCalcTopicIds
                    .map((id) => PRECALC_BY_ID.get(id))
                    .filter((x): x is NonNullable<typeof x> => Boolean(x));

                  return (
                    <article
                      key={mod.id}
                      className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <p className="text-xs text-[#5B606E] dark:text-[#94A0B4]">
                              Incidência {mod.enemWeight} · Habilidades {habLabels || '—'}
                            </p>
                            <h3 className="text-lg font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                              {String(mod.order).padStart(2, '0')}. {mod.title}
                            </h3>
                          </div>
                          <div className="text-right shrink-0 font-mono tabular-nums">
                            <p className="text-sm font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                              {st.solved}/{st.total}
                            </p>
                            <p className="text-[11px] text-[#5B606E] dark:text-[#94A0B4]">
                              {st.accuracyPct !== null ? `${st.accuracyPct}% acerto` : 'Não iniciado'}
                            </p>
                          </div>
                        </div>

                        <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] leading-relaxed">
                          {mod.triPriorityNote}
                        </p>

                        <div className="w-full h-1.5 rounded-full bg-[#EFECE3] dark:bg-[#232A38] overflow-hidden">
                          <div
                            className="h-full bg-[#1D4ED8] dark:bg-[#60A5FA] transition-all duration-300"
                            style={{ width: `${st.progressPct}%` }}
                          />
                        </div>

                        {/* 4-Material Integration Line */}
                        <div className="pt-2 border-t border-[#E4E2DA]/70 dark:border-[#262D3B] space-y-1 text-xs text-[#5B606E] dark:text-[#94A0B4]">
                          <p className="tabular-nums">
                            <strong className="font-medium text-[#17191F] dark:text-[#ECEFF4]">Material 1 (TRI):</strong>{' '}
                            {st.m1Solved}/{st.m1Total} questões ({habLabels})
                          </p>
                          <p className="tabular-nums">
                            <strong className="font-medium text-[#17191F] dark:text-[#ECEFF4]">Material 2 (Volume):</strong>{' '}
                            {st.m2Solved}/{st.m2Total} questões · pp. {mod.m2StartPage}–{mod.m2EndPage}
                          </p>
                          {preCalcItems.length > 0 && (
                            <p>
                              <strong className="font-medium text-[#17191F] dark:text-[#ECEFF4]">Materiais 3 + 4 (Base):</strong>{' '}
                              {preCalcItems.map((p) => p.title).join(' / ')}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {st.m1Total > 0 && (
                          <button
                            type="button"
                            onClick={() => onOpenModuleStudio(mod.id, 'm1')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] rounded-lg transition-colors whitespace-nowrap"
                          >
                            Treinar TRI (M1)
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenModuleStudio(mod.id, 'm2')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#17191F] dark:text-[#ECEFF4] border border-[#E4E2DA] dark:border-[#262D3B] hover:bg-[#FAF9F5] dark:hover:bg-[#1E2532] rounded-lg transition-colors whitespace-nowrap"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          Bateria M2 ({st.m2Total} Qs)
                        </button>
                        {preCalcItems.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenModuleStudio(mod.id, 'proibido', preCalcItems[0].id)
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] hover:text-[#1D4ED8] dark:hover:text-[#93C5FD] transition-colors whitespace-nowrap"
                          >
                            <BookMarked className="w-3.5 h-3.5" />
                            Base M3+M4
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
