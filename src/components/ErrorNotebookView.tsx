import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  ERROR_REASON_LABELS,
  MODULE_BY_ID,
  QUESTION_BY_ID,
  type ErrorReason,
  type UnifiedQuestion,
} from '../data/curriculum';
import type { AnswerOption } from '../data/generatedQuestions';
import {
  formatIsoDate,
  isReviewDue,
  sortDueReviews,
  SPACED_INTERVALS_DAYS,
  type StoredErrorEntry,
} from '../domain/studyEngine';
import { PdfPageCanvas } from './PdfPageCanvas';

interface ErrorNotebookViewProps {
  entries: StoredErrorEntry[];
  onReviewOutcome: (
    entry: StoredErrorEntry,
    outcome: 'acertou_seguro' | 'acertou_duvida' | 'errou',
  ) => void;
  onUpdateEntryNote: (entry: StoredErrorEntry, reason: ErrorReason, note: string) => void;
  onReopenEntry: (entry: StoredErrorEntry) => void;
  onDeleteEntry: (questionId: string) => void;
  onGoToStudio: () => void;
  onOpenQuestionInStudio: (question: UnifiedQuestion) => void;
}

const OPTIONS: AnswerOption[] = ['A', 'B', 'C', 'D', 'E'];

export const ErrorNotebookView: React.FC<ErrorNotebookViewProps> = ({
  entries,
  onReviewOutcome,
  onUpdateEntryNote,
  onReopenEntry,
  onDeleteEntry,
  onGoToStudio,
  onOpenQuestionInStudio,
}) => {
  const todayIso = useMemo(() => formatIsoDate(new Date()), []);
  const [tab, setTab] = useState<'due' | 'active' | 'mastered'>('due');
  const [reasonFilter, setReasonFilter] = useState<ErrorReason | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Active review session states
  const [reviewPdfPage, setReviewPdfPage] = useState<number>(1);
  const [retrySelected, setRetrySelected] = useState<AnswerOption | null>(null);
  const [showNoteSpoiler, setShowNoteSpoiler] = useState<boolean>(false);
  const [editingNote, setEditingNote] = useState<boolean>(false);
  const [draftReason, setDraftReason] = useState<ErrorReason>('interpretacao');
  const [draftNote, setDraftNote] = useState<string>('');

  const dueEntries = useMemo(
    () => sortDueReviews(entries.filter((e) => isReviewDue(e, todayIso)), todayIso),
    [entries, todayIso],
  );
  const activeEntries = useMemo(() => sortDueReviews(entries, todayIso), [entries, todayIso]);
  const masteredEntries = useMemo(
    () => entries.filter((e) => e.status === 'mastered'),
    [entries],
  );

  const visibleEntries = useMemo(() => {
    const base =
      tab === 'due' ? dueEntries : tab === 'active' ? activeEntries : masteredEntries;
    if (reasonFilter === 'all') return base;
    return base.filter((e) => e.reason === reasonFilter);
  }, [tab, dueEntries, activeEntries, masteredEntries, reasonFilter]);

  const activeEntry = useMemo(() => {
    if (visibleEntries.length === 0) return null;
    if (selectedId) {
      const exact = visibleEntries.find((e) => e.questionId === selectedId);
      if (exact) return exact;
    }
    return visibleEntries[0];
  }, [visibleEntries, selectedId]);

  const activeQuestion = activeEntry ? QUESTION_BY_ID.get(activeEntry.questionId) : null;

  // Always sync PDF viewer page whenever active error changes
  useEffect(() => {
    if (activeEntry) {
      setReviewPdfPage(activeEntry.pdfPage);
    }
  }, [activeEntry?.questionId, activeEntry?.pdfPage]);

  const selectEntry = (entry: StoredErrorEntry) => {
    setSelectedId(entry.questionId);
    setReviewPdfPage(entry.pdfPage);
    setRetrySelected(null);
    setShowNoteSpoiler(false);
    setEditingNote(false);
  };

  const handleCommitOutcome = (outcome: 'acertou_seguro' | 'acertou_duvida' | 'errou') => {
    if (!activeEntry) return;
    onReviewOutcome(activeEntry, outcome);
    setRetrySelected(null);
    setShowNoteSpoiler(false);
  };

  const handleSaveEditedNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEntry) return;
    onUpdateEntryNote(activeEntry, draftReason, draftNote.trim() || activeEntry.note);
    setEditingNote(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#5B606E] dark:text-[#94A0B4]">
            Caderno de Erros · Revisão Espaçada (1d → 3d → 7d → 15d → 30d)
          </p>
          <h1 className="text-3xl font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
            Transforme cada erro em ponto garantido no ENEM
          </h1>
          <p className="text-sm text-[#5B606E] dark:text-[#94A0B4] max-w-2xl">
            Refaça a questão diretamente na página original do PDF sem ver sua resposta antiga. Ao acertar com segurança, o intervalo aumenta até você dominar o padrão.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filtrar caderno de erros"
            className="inline-flex items-center gap-1 p-1 bg-[#EFECE3] dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'due'}
              onClick={() => {
                setTab('due');
                setSelectedId(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === 'due'
                  ? 'bg-white dark:bg-[#232B3A] text-[#17191F] dark:text-[#ECEFF4] shadow-xs'
                  : 'text-[#5B606E] dark:text-[#94A0B4]'
              }`}
            >
              Para hoje ({dueEntries.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'active'}
              onClick={() => {
                setTab('active');
                setSelectedId(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === 'active'
                  ? 'bg-white dark:bg-[#232B3A] text-[#17191F] dark:text-[#ECEFF4] shadow-xs'
                  : 'text-[#5B606E] dark:text-[#94A0B4]'
              }`}
            >
              Ativos ({activeEntries.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'mastered'}
              onClick={() => {
                setTab('mastered');
                setSelectedId(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === 'mastered'
                  ? 'bg-white dark:bg-[#232B3A] text-[#17191F] dark:text-[#ECEFF4] shadow-xs'
                  : 'text-[#5B606E] dark:text-[#94A0B4]'
              }`}
            >
              Dominados ({masteredEntries.length})
            </button>
          </div>

          <label htmlFor="error-reason-filter" className="sr-only">
            Filtrar por motivo do erro
          </label>
          <select
            id="error-reason-filter"
            value={reasonFilter}
            onChange={(e) => setReasonFilter(e.target.value as ErrorReason | 'all')}
            className="text-xs font-medium rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] bg-white dark:bg-[#161B24] px-3 py-2 text-[#17191F] dark:text-[#ECEFF4]"
          >
            <option value="all">Todos os motivos</option>
            {(Object.keys(ERROR_REASON_LABELS) as ErrorReason[]).map((k) => (
              <option key={k} value={k}>
                {ERROR_REASON_LABELS[k]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {visibleEntries.length === 0 ? (
        <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-10 text-center space-y-3">
          <p className="text-base font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
            {tab === 'due'
              ? 'Nenhuma revisão vencida para hoje'
              : tab === 'mastered'
                ? 'Nenhum erro marcado como dominado ainda'
                : 'Seu Caderno de Erros está limpo'}
          </p>
          <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] max-w-md mx-auto leading-relaxed">
            Sempre que errar ou acertar com dúvida no Estúdio ou em um Simulado, envie a questão para cá para agendar a revisão espaçada automática.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {tab === 'due' && activeEntries.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTab('active');
                  setSelectedId(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg whitespace-nowrap"
              >
                Ver {activeEntries.length}{' '}
                {activeEntries.length === 1 ? 'erro agendado' : 'erros agendados'}
              </button>
            )}
            <button
              type="button"
              onClick={onGoToStudio}
              className={`px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap ${
                tab === 'due' && activeEntries.length > 0
                  ? 'text-[#17191F] dark:text-[#ECEFF4] border border-[#E4E2DA] dark:border-[#262D3B] hover:bg-[#FAF9F5] dark:hover:bg-[#1E2532]'
                  : 'text-white bg-[#1D4ED8] hover:bg-[#1E40AF]'
              }`}
            >
              Ir para o Estúdio de Questões
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Queue list */}
          <div className="xl:col-span-4 space-y-2.5">
            {visibleEntries.map((entry) => {
              const q = QUESTION_BY_ID.get(entry.questionId);
              const mod = MODULE_BY_ID.get(entry.moduleId);
              const selected = activeEntry?.questionId === entry.questionId;
              const isDue = isReviewDue(entry, todayIso);
              const stageLabel =
                entry.status === 'mastered'
                  ? 'Dominado'
                  : `Etapa ${entry.reviewStage + 1}/${SPACED_INTERVALS_DAYS.length} (${SPACED_INTERVALS_DAYS[Math.min(entry.reviewStage, 4)]}d)`;
              return (
                <button
                  key={entry.questionId}
                  type="button"
                  onClick={() => selectEntry(entry)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors space-y-1.5 ${
                    selected
                      ? 'bg-white dark:bg-[#161B24] border-[#1D4ED8] dark:border-[#60A5FA] ring-1 ring-[#1D4ED8] dark:ring-[#60A5FA]'
                      : 'bg-white dark:bg-[#161B24] border-[#E4E2DA] dark:border-[#262D3B] hover:border-[#1D4ED8]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#17191F] dark:text-[#ECEFF4] truncate">
                      {q?.label || entry.questionId}
                    </span>
                    <span
                      className={`font-mono text-[11px] tabular-nums shrink-0 ${
                        isDue
                          ? 'text-[#D97706] dark:text-[#FBBF24] font-semibold'
                          : 'text-[#5B606E] dark:text-[#94A0B4]'
                      }`}
                    >
                      {isDue ? 'Vence hoje' : entry.nextReviewAt}
                    </span>
                  </div>
                  <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] truncate">
                    {mod?.title || entry.moduleId} · {ERROR_REASON_LABELS[entry.reason]}
                  </p>
                  <p className="text-[11px] text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
                    {stageLabel} · {entry.reviewCount} revisões
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active review workspace */}
          {activeEntry && activeQuestion && (
            <div className="xl:col-span-8 space-y-4">
              <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#5B606E] dark:text-[#94A0B4]">
                      {MODULE_BY_ID.get(activeEntry.moduleId)?.title} ·{' '}
                      {ERROR_REASON_LABELS[activeEntry.reason]} · Próxima revisão:{' '}
                      <span className="font-mono">{activeEntry.nextReviewAt}</span>
                    </p>
                    <h2 className="text-xl font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                      Refazer {activeQuestion.label}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenQuestionInStudio(activeQuestion)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#93C5FD] rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] hover:bg-[#FAF9F5] dark:hover:bg-[#1E2532] whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Abrir no Estúdio
                    </button>
                    {activeEntry.status === 'mastered' && (
                      <button
                        type="button"
                        onClick={() => onReopenEntry(activeEntry)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] hover:bg-[#FAF9F5] dark:hover:bg-[#1E2532]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reabrir revisão
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(activeEntry.questionId)}
                      aria-label={`Remover ${activeQuestion.label} do Caderno de Erros`}
                      className="p-1.5 rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] text-[#5B606E] hover:text-[#DC2626] dark:hover:text-[#F87171]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Anti-spoiler personal note */}
                <div className="bg-[#FAF9F5] dark:bg-[#0E1117] border border-[#E4E2DA] dark:border-[#262D3B] rounded-lg p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                      Sua anotação do erro anterior
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setShowNoteSpoiler((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#93C5FD]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {showNoteSpoiler ? 'Ocultar anotação' : 'Ver anotação'}
                      </button>
                      {activeEntry.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNote((v) => !v);
                            setDraftReason(activeEntry.reason);
                            setDraftNote(activeEntry.note);
                            setShowNoteSpoiler(true);
                          }}
                          className="text-xs text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4]"
                        >
                          Editar
                        </button>
                      )}
                    </div>
                  </div>
                  {showNoteSpoiler && !editingNote && (
                    <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] leading-relaxed">
                      {activeEntry.note}
                    </p>
                  )}
                  {editingNote && (
                    <form onSubmit={handleSaveEditedNote} className="space-y-2 pt-1">
                      <select
                        value={draftReason}
                        onChange={(e) => setDraftReason(e.target.value as ErrorReason)}
                        className="w-full text-xs rounded-md border border-[#E4E2DA] dark:border-[#262D3B] bg-white dark:bg-[#161B24] px-2.5 py-1.5"
                      >
                        {(Object.keys(ERROR_REASON_LABELS) as ErrorReason[]).map((k) => (
                          <option key={k} value={k}>
                            {ERROR_REASON_LABELS[k]}
                          </option>
                        ))}
                      </select>
                      <textarea
                        rows={2}
                        maxLength={1000}
                        value={draftNote}
                        onChange={(e) => setDraftNote(e.target.value)}
                        className="w-full text-xs rounded-md border border-[#E4E2DA] dark:border-[#262D3B] bg-white dark:bg-[#161B24] px-2.5 py-1.5"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingNote(false)}
                          className="text-xs px-2.5 py-1 text-[#5B606E]"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="text-xs px-3 py-1 font-semibold text-white bg-[#1D4ED8] rounded-md"
                        >
                          Salvar
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Retry A–E without revealing old answer */}
                <div className="space-y-3">
                  <p className="text-xs font-medium text-[#5B606E] dark:text-[#94A0B4]">
                    Refaça abaixo antes de avançar a revisão espaçada:
                  </p>
                  <div className="grid grid-cols-5 gap-2 max-w-md">
                    {OPTIONS.map((opt) => {
                      const chosen = retrySelected === opt;
                      const isCorrectOpt = retrySelected !== null && opt === activeQuestion.answer;
                      const isWrongChosen = chosen && opt !== activeQuestion.answer;
                      let cls =
                        'border-[#E4E2DA] dark:border-[#262D3B] bg-[#FAF9F5] dark:bg-[#0E1117] hover:border-[#1D4ED8]';
                      if (isCorrectOpt) {
                        cls =
                          'border-[#059669] bg-[#059669]/12 text-[#059669] dark:text-[#34D399] font-bold';
                      } else if (isWrongChosen) {
                        cls =
                          'border-[#DC2626] bg-[#DC2626]/12 text-[#DC2626] dark:text-[#F87171] font-bold';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setRetrySelected(opt)}
                          className={`h-10 rounded-lg border text-sm font-mono font-semibold ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {retrySelected && (
                    <div className="space-y-3 pt-1">
                      <p className="text-xs font-semibold flex items-center gap-1.5">
                        {retrySelected === activeQuestion.answer ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
                            <span className="text-[#059669] dark:text-[#34D399]">
                              Acertou na revisão! Gabarito: {activeQuestion.answer}
                            </span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4 text-[#DC2626] dark:text-[#F87171]" />
                            <span className="text-[#DC2626] dark:text-[#F87171]">
                              Ainda não — gabarito oficial: {activeQuestion.answer}
                            </span>
                          </>
                        )}
                      </p>

                      {activeEntry.status === 'active' && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCommitOutcome('acertou_seguro')}
                            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#059669] hover:bg-[#047857] rounded-lg whitespace-nowrap"
                          >
                            Acertei com segurança (avançar intervalo)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCommitOutcome('acertou_duvida')}
                            className="px-3.5 py-2 text-xs font-semibold border border-[#D97706]/50 text-[#D97706] dark:text-[#FBBF24] rounded-lg whitespace-nowrap"
                          >
                            Acertei com dúvida (manter intervalo)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCommitOutcome('errou')}
                            className="px-3.5 py-2 text-xs font-semibold border border-[#DC2626]/50 text-[#DC2626] dark:text-[#F87171] rounded-lg whitespace-nowrap"
                          >
                            Errei de novo (voltar para 1 dia)
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <PdfPageCanvas
                material={activeEntry.source}
                page={reviewPdfPage}
                onPageChange={setReviewPdfPage}
                titleOverride={`Questão original · ${activeQuestion.label}`}
                compact
                testId="pdf-canvas-caderno"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
