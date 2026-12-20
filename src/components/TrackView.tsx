import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  HelpCircle,
  Layers,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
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
  recommendedModuleId?: string;
  onOpenModuleStudio: (moduleId: string, initialTab: 'm1' | 'm2' | 'proibido', preCalcId?: string) => void;
}

export const TrackView: React.FC<TrackViewProps> = ({
  attempts,
  recommendedModuleId,
  onOpenModuleStudio,
}) => {
  const [phaseFilter, setPhaseFilter] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showGuide, setShowGuide] = useState<boolean>(false);

  const phases = [
    { id: 0 as const, label: 'Todas as 4 fases' },
    { id: 1 as const, label: 'Fase 1 · Base TRI' },
    { id: 2 as const, label: 'Fase 2 · Geometria' },
    { id: 3 as const, label: 'Fase 3 · Funções' },
    { id: 4 as const, label: 'Fase 4 · 900+' },
  ];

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

  const overallStats = useMemo(() => {
    const totalSolved = ALL_ENEM_QUESTIONS.filter((q) => Boolean(attempts[q.id])).length;
    const startedModules = UNIFIED_MODULES.filter((mod) =>
      ALL_ENEM_QUESTIONS.some((q) => q.moduleId === mod.id && Boolean(attempts[q.id])),
    ).length;
    return {
      totalSolved,
      totalQuestions: ALL_ENEM_QUESTIONS.length,
      startedModules,
    };
  }, [attempts]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visiblePhases = useMemo(() => {
    return ([1, 2, 3, 4] as const)
      .filter((p) => phaseFilter === 0 || phaseFilter === p)
      .map((phaseNum) => {
        const mods = UNIFIED_MODULES.filter((m) => {
          if (m.phase !== phaseNum) return false;
          if (!normalizedQuery) return true;
          const habCodes = m.habilidadeIds
            .map((id) => HABILIDADE_BY_ID.get(id)?.code ?? '')
            .join(' ')
            .toLowerCase();
          const preCalcTitles = m.preCalcTopicIds
            .map((id) => PRECALC_BY_ID.get(id)?.title ?? '')
            .join(' ')
            .toLowerCase();
          return (
            m.title.toLowerCase().includes(normalizedQuery) ||
            m.triPriorityNote.toLowerCase().includes(normalizedQuery) ||
            habCodes.includes(normalizedQuery) ||
            preCalcTitles.includes(normalizedQuery)
          );
        });
        return { phaseNum, mods };
      })
      .filter((group) => group.mods.length > 0);
  }, [phaseFilter, normalizedQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
            Trilha Unificada · {overallStats.startedModules} de {UNIFIED_MODULES.length} módulos iniciados · {overallStats.totalSolved}/{overallStats.totalQuestions} questões
          </p>
          <h1 className="text-3xl font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
            Todos os 4 PDFs em uma única ordem de domínio
          </h1>
          <p className="text-sm text-[#5B606E] dark:text-[#94A0B4] max-w-2xl">
            Escolha um módulo abaixo para estudar no Estúdio de PDFs. Você sempre pode voltar para esta trilha pelo botão no topo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          aria-expanded={showGuide}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] rounded-lg transition-colors self-start whitespace-nowrap shrink-0"
        >
          <HelpCircle className="w-4 h-4" />
          {showGuide ? 'Ocultar passo a passo' : 'Como estudar cada módulo?'}
        </button>
      </div>

      {/* Collapsible 3-step friendly guide */}
      {showGuide && (
        <div className="bg-white dark:bg-[#161B24] border border-[#1D4ED8]/30 dark:border-[#60A5FA]/30 rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1">
            <p className="font-semibold text-[#17191F] dark:text-[#ECEFF4]">
              1º Passo · Entender na TRI (Material 1)
            </p>
            <p className="text-[#5B606E] dark:text-[#94A0B4] leading-relaxed">
              Resolva as questões oficiais com nota TRI e leia a dica da habilidade para entender exatamente como o ENEM cobra o tema.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-semibold text-[#17191F] dark:text-[#ECEFF4]">
              2º Passo · Fixar no Volume (Material 2)
            </p>
            <p className="text-[#5B606E] dark:text-[#94A0B4] leading-relaxed">
              Ganhe velocidade e segurança fazendo a bateria de questões separadas por assunto com gabarito automático imediato.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-semibold text-[#17191F] dark:text-[#ECEFF4]">
              Reforço · Livro Proibido (Materiais 3 + 4)
            </p>
            <p className="text-[#5B606E] dark:text-[#94A0B4] leading-relaxed">
              Travou na base de conta ou álgebra? Abra os exercícios à esquerda e a resolução manuscrita oculta à direita, revelando só quando precisar.
            </p>
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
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

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5B606E] dark:text-[#94A0B4]" />
          <label htmlFor="track-search" className="sr-only">
            Buscar assunto ou habilidade na trilha
          </label>
          <input
            id="track-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar tema (ex.: Funções, Log, H15)..."
            className="w-full pl-9 pr-8 py-2 text-xs rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] bg-white dark:bg-[#161B24] text-[#17191F] dark:text-[#ECEFF4] placeholder:text-[#5B606E] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/40"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpar busca na trilha"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5B606E] hover:text-[#17191F] dark:hover:text-[#ECEFF4]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {visiblePhases.length === 0 ? (
        <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#17191F] dark:text-[#ECEFF4]">
            Nenhum módulo encontrado para "{searchQuery}"
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setPhaseFilter(0);
            }}
            className="text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline"
          >
            Mostrar todos os 15 módulos
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {visiblePhases.map(({ phaseNum, mods }) => {
            const phaseTitle = mods[0]?.phaseName || `Fase ${phaseNum}`;
            return (
              <section key={phaseNum} className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#E4E2DA] dark:border-[#262D3B] pb-2">
                  <h2 className="text-xl font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                    {phaseTitle}
                  </h2>
                  <span className="text-xs text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
                    {mods.length} {mods.length === 1 ? 'módulo' : 'módulos'}
                  </span>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {mods.map((mod) => {
                    const st = getModuleStats(mod);
                    const isRecommended = recommendedModuleId === mod.id;
                    const isCompleted = st.total > 0 && st.solved === st.total;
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
                        className={`bg-white dark:bg-[#161B24] border rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                          isRecommended
                            ? 'border-[#1D4ED8]/55 dark:border-[#60A5FA]/55'
                            : 'border-[#E4E2DA] dark:border-[#262D3B]'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1">
                              <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                {isRecommended && (
                                  <span className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] dark:text-[#93C5FD]">
                                    <Sparkles className="w-3 h-3" />
                                    Recomendado agora ·
                                  </span>
                                )}
                                {isCompleted && (
                                  <span className="inline-flex items-center gap-1 font-semibold text-[#059669] dark:text-[#34D399]">
                                    <CheckCircle2 className="w-3 h-3" />
                                    Concluído ·
                                  </span>
                                )}
                                <span>
                                  Incidência {mod.enemWeight} · Habilidades {habLabels || '—'}
                                </span>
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
                              className={`h-full transition-all duration-300 ${
                                isCompleted
                                  ? 'bg-[#059669] dark:bg-[#34D399]'
                                  : 'bg-[#1D4ED8] dark:bg-[#60A5FA]'
                              }`}
                              style={{ width: `${st.progressPct}%` }}
                            />
                          </div>

                          {/* 4-Material Integration Summary */}
                          <div className="pt-2 border-t border-[#E4E2DA]/70 dark:border-[#262D3B] space-y-1 text-xs text-[#5B606E] dark:text-[#94A0B4]">
                            {st.m1Total > 0 && (
                              <p className="tabular-nums">
                                <strong className="font-medium text-[#17191F] dark:text-[#ECEFF4]">1º Material 1 (TRI):</strong>{' '}
                                {st.m1Solved}/{st.m1Total} resolvidas ({habLabels})
                              </p>
                            )}
                            <p className="tabular-nums">
                              <strong className="font-medium text-[#17191F] dark:text-[#ECEFF4]">
                                {st.m1Total > 0 ? '2º Material 2 (Volume):' : 'Material 2 (Volume):'}
                              </strong>{' '}
                              {st.m2Solved}/{st.m2Total} resolvidas · pp. {mod.m2StartPage}–{mod.m2EndPage}
                            </p>
                            {preCalcItems.length > 0 && (
                              <p>
                                <strong className="font-medium text-[#17191F] dark:text-[#ECEFF4]">Reforço Base (M3 + M4):</strong>{' '}
                                {preCalcItems.map((p) => p.title).join(' / ')}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {st.m1Total > 0 ? (
                            <>
                              <button
                                type="button"
                                onClick={() => onOpenModuleStudio(mod.id, 'm1')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] rounded-lg transition-colors whitespace-nowrap"
                              >
                                1º Treinar TRI ({st.m1Total})
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenModuleStudio(mod.id, 'm2')}
                                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#17191F] dark:text-[#ECEFF4] border border-[#E4E2DA] dark:border-[#262D3B] hover:bg-[#FAF9F5] dark:hover:bg-[#1E2532] rounded-lg transition-colors whitespace-nowrap"
                              >
                                <Layers className="w-3.5 h-3.5" />
                                2º Fixar Volume ({st.m2Total})
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenModuleStudio(mod.id, 'm2')}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] rounded-lg transition-colors whitespace-nowrap"
                            >
                              <Layers className="w-3.5 h-3.5" />
                              Treinar Volume ({st.m2Total} questões)
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {preCalcItems.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenModuleStudio(mod.id, 'proibido', preCalcItems[0].id)
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] hover:text-[#1D4ED8] dark:hover:text-[#93C5FD] transition-colors whitespace-nowrap"
                            >
                              <BookMarked className="w-3.5 h-3.5" />
                              Reforço Pré-Cálculo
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
      )}
    </div>
  );
};
