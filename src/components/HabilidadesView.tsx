import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Search } from 'lucide-react';
import {
  ALL_ENEM_QUESTIONS,
  COMPETENCIAS,
  HABILIDADES,
  type HabilidadeInfo,
} from '../data/curriculum';
import type { StoredAttempt } from '../domain/studyEngine';

interface HabilidadesViewProps {
  attempts: Record<string, StoredAttempt>;
  onOpenHabilidadeQuestions: (hab: HabilidadeInfo, openGuidePage?: boolean) => void;
}

export const HabilidadesView: React.FC<HabilidadesViewProps> = ({
  attempts,
  onOpenHabilidadeQuestions,
}) => {
  const [compFilter, setCompFilter] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HABILIDADES.filter((h) => {
      if (compFilter !== 0 && h.competencia !== compFilter) return false;
      if (!q) return true;
      return (
        h.code.toLowerCase().includes(q) ||
        h.title.toLowerCase().includes(q) ||
        h.meaning.toLowerCase().includes(q) ||
        h.examTip.toLowerCase().includes(q) ||
        h.example.toLowerCase().includes(q)
      );
    });
  }, [compFilter, searchQuery]);

  const getHabStats = (habId: number) => {
    const qs = ALL_ENEM_QUESTIONS.filter((q) => q.source === 'm1' && q.habilidade === habId);
    const solved = qs.filter((q) => Boolean(attempts[q.id]));
    const correct = solved.filter((q) => attempts[q.id]?.isCorrect);
    const avgTri =
      qs.length > 0 ? Math.round(qs.reduce((acc, item) => acc + item.tri, 0) / qs.length) : 0;
    return {
      total: qs.length,
      solved: solved.length,
      correct: correct.length,
      avgTri,
    };
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-[#5B606E] dark:text-[#94A0B4]">
          Material 1 · Matriz de Referência ENEM · 7 Competências e 30 Habilidades
        </p>
        <h1 className="text-3xl font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
          Guia Rápido das 30 Habilidades e Dicas de Prova
        </h1>
        <p className="text-sm text-[#5B606E] dark:text-[#94A0B4] max-w-2xl">
          Consulte rapidamente o que cada habilidade exige na prova, veja a dica prática do Material 1 e abra direto as questões comentadas pela TRI.
        </p>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filtrar por competência"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EFECE3] dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={compFilter === 0}
            onClick={() => setCompFilter(0)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              compFilter === 0
                ? 'bg-white dark:bg-[#232B3A] text-[#17191F] dark:text-[#ECEFF4] shadow-xs'
                : 'text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4]'
            }`}
          >
            Todas (30)
          </button>
          {COMPETENCIAS.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={compFilter === c.id}
              onClick={() => setCompFilter(c.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                compFilter === c.id
                  ? 'bg-white dark:bg-[#232B3A] text-[#17191F] dark:text-[#ECEFF4] shadow-xs'
                  : 'text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4]'
              }`}
            >
              {c.code}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5B606E] dark:text-[#94A0B4]" />
          <label htmlFor="hab-search" className="sr-only">
            Buscar habilidade ou dica de prova
          </label>
          <input
            id="hab-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar habilidade, tema ou dica..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] bg-white dark:bg-[#161B24] text-[#17191F] dark:text-[#ECEFF4] placeholder:text-[#5B606E]"
          />
        </div>
      </div>

      {/* Active Competência summary when filtered */}
      {compFilter > 0 && (
        <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-4 text-xs">
          <p className="font-semibold text-[#17191F] dark:text-[#ECEFF4]">
            Competência {compFilter} — {COMPETENCIAS[compFilter - 1].title}
          </p>
          <p className="text-[#5B606E] dark:text-[#94A0B4] mt-0.5">
            {COMPETENCIAS[compFilter - 1].objective}
          </p>
        </div>
      )}

      {/* Habilidades grid */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-[#17191F] dark:text-[#ECEFF4]">
            Nenhuma habilidade encontrada para "{searchQuery}"
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCompFilter(0);
            }}
            className="text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline"
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((h) => {
            const st = getHabStats(h.id);
            const comp = COMPETENCIAS[h.competencia - 1];
            return (
              <article
                key={h.id}
                className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
                        {comp.code} · {h.code} · TRI médio {st.avgTri}
                      </p>
                      <h2 className="text-base font-semibold text-[#17191F] dark:text-[#ECEFF4] mt-0.5">
                        {h.title}
                      </h2>
                    </div>
                    <span className="text-xs font-mono text-[#5B606E] dark:text-[#94A0B4] tabular-nums shrink-0">
                      {st.solved}/{st.total}
                    </span>
                  </div>

                  <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] leading-relaxed">
                    <strong className="font-medium text-[#17191F] dark:text-[#ECEFF4]">O que cobra:</strong>{' '}
                    {h.meaning}
                  </p>
                  <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] leading-relaxed">
                    <strong className="font-medium text-[#17191F] dark:text-[#ECEFF4]">Exemplo prático:</strong>{' '}
                    {h.example}
                  </p>
                  <p className="text-xs text-[#17191F] dark:text-[#ECEFF4] bg-[#FAF9F5] dark:bg-[#0E1117] border border-[#E4E2DA] dark:border-[#262D3B] rounded-lg p-3 leading-relaxed">
                    <strong className="font-semibold">Dica de prova:</strong> {h.examTip}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E4E2DA] dark:border-[#262D3B]">
                  <button
                    type="button"
                    onClick={() => onOpenHabilidadeQuestions(h, true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4] whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Ficha no PDF (p. {h.guidePdfPage})
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenHabilidadeQuestions(h, false)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline underline-offset-4 whitespace-nowrap"
                  >
                    Treinar {st.total} questões {h.code}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
