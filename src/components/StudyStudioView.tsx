import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Flag,
  Layers,
  LocateFixed,
  SkipForward,
  XCircle,
} from 'lucide-react';
import {
  ALL_ENEM_QUESTIONS,
  DIFFICULTY_LABELS,
  ERROR_REASON_LABELS,
  HABILIDADE_BY_ID,
  MODULE_BY_ID,
  PRECALC_BY_ID,
  PRECALC_TOPICS,
  UNIFIED_MODULES,
  type ErrorReason,
  type MaterialKey,
  type UnifiedQuestion,
} from '../data/curriculum';
import type { AnswerOption } from '../data/generatedQuestions';
import type { StoredAttempt, StoredErrorEntry } from '../domain/studyEngine';
import { PdfPageCanvas } from './PdfPageCanvas';

export type StudioMode = 'm1' | 'm2' | 'proibido';

interface StudyStudioViewProps {
  initialModuleId: string;
  initialMode: StudioMode;
  initialQuestionId?: string | null;
  initialPreCalcId?: string | null;
  initialPdfPageOverride?: number | null;
  navigationNonce?: number;
  backLabel?: string;
  onBack: () => void;
  onOpenTrack: () => void;
  attempts: Record<string, StoredAttempt>;
  errorNotebook: Record<string, StoredErrorEntry>;
  onRecordAttempt: (
    question: UnifiedQuestion,
    selected: AnswerOption,
    timeSpentSec: number,
    isDoubt: boolean,
  ) => void;
  onAddErrorEntry: (question: UnifiedQuestion, reason: ErrorReason, note: string) => void;
  onPointerChange: (moduleId: string, material: MaterialKey, pdfPage: number) => void;
}

const OPTIONS: AnswerOption[] = ['A', 'B', 'C', 'D', 'E'];

export const StudyStudioView: React.FC<StudyStudioViewProps> = ({
  initialModuleId,
  initialMode,
  initialQuestionId,
  initialPreCalcId,
  initialPdfPageOverride,
  navigationNonce = 0,
  backLabel = 'Trilha Unificada',
  onBack,
  onOpenTrack,
  attempts,
  errorNotebook,
  onRecordAttempt,
  onAddErrorEntry,
  onPointerChange,
}) => {
  const [mode, setMode] = useState<StudioMode>(initialMode);
  const [moduleId, setModuleId] = useState<string>(initialModuleId);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(
    initialQuestionId ?? null,
  );
  const [pdfPage, setPdfPage] = useState<number>(initialPdfPageOverride ?? 14);
  const preserveOverridePageRef = useRef<number | null>(initialPdfPageOverride ?? null);

  // Modo Livro Proibido state
  const [preCalcId, setPreCalcId] = useState<string>(
    initialPreCalcId ||
      MODULE_BY_ID.get(initialModuleId)?.preCalcTopicIds[0] ||
      PRECALC_TOPICS[0].id,
  );
  const [m3Page, setM3Page] = useState<number>(PRECALC_BY_ID.get(preCalcId)?.m3StartPage ?? 5);
  const [m4Page, setM4Page] = useState<number>(PRECALC_BY_ID.get(preCalcId)?.m4StartPage ?? 7);
  const [isSolutionObscured, setIsSolutionObscured] = useState<boolean>(true);

  // Answer Runner state
  const [isDoubt, setIsDoubt] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [showErrorForm, setShowErrorForm] = useState<boolean>(false);
  const [errorReason, setErrorReason] = useState<ErrorReason>('interpretacao');
  const [errorNote, setErrorNote] = useState<string>('');
  const [errorSavedFeedback, setErrorSavedFeedback] = useState<string | null>(null);

  // Sync external navigation props cleanly
  useEffect(() => {
    setMode(initialMode);
    setModuleId(initialModuleId);
    setSelectedQuestionId(initialQuestionId ?? null);
    if (initialPreCalcId) {
      setPreCalcId(initialPreCalcId);
      const pc = PRECALC_BY_ID.get(initialPreCalcId);
      if (pc) {
        setM3Page(pc.m3StartPage);
        setM4Page(pc.m4StartPage);
        setIsSolutionObscured(true);
      }
    } else if (initialMode === 'proibido') {
      const modPreCalc = MODULE_BY_ID.get(initialModuleId)?.preCalcTopicIds[0];
      if (modPreCalc) {
        setPreCalcId(modPreCalc);
        const pc = PRECALC_BY_ID.get(modPreCalc);
        if (pc) {
          setM3Page(pc.m3StartPage);
          setM4Page(pc.m4StartPage);
          setIsSolutionObscured(true);
        }
      }
    }
    if (initialPdfPageOverride) {
      preserveOverridePageRef.current = initialPdfPageOverride;
      setPdfPage(initialPdfPageOverride);
    } else {
      preserveOverridePageRef.current = null;
    }
  }, [
    initialMode,
    initialModuleId,
    initialQuestionId,
    initialPreCalcId,
    initialPdfPageOverride,
    navigationNonce,
  ]);

  const activeModule = MODULE_BY_ID.get(moduleId) ?? UNIFIED_MODULES[0];
  const nextModule = useMemo(() => {
    const idx = UNIFIED_MODULES.findIndex((m) => m.id === activeModule.id);
    return idx >= 0 && idx < UNIFIED_MODULES.length - 1 ? UNIFIED_MODULES[idx + 1] : null;
  }, [activeModule.id]);

  const m1ModuleCount = useMemo(
    () => ALL_ENEM_QUESTIONS.filter((q) => q.moduleId === moduleId && q.source === 'm1').length,
    [moduleId],
  );
  const m2ModuleCount = useMemo(
    () => ALL_ENEM_QUESTIONS.filter((q) => q.moduleId === moduleId && q.source === 'm2').length,
    [moduleId],
  );

  const moduleQuestions = useMemo(() => {
    if (mode === 'proibido') return [];
    return ALL_ENEM_QUESTIONS.filter((q) => q.moduleId === moduleId && q.source === mode);
  }, [moduleId, mode]);

  const currentQuestion = useMemo(() => {
    if (moduleQuestions.length === 0) return null;
    if (selectedQuestionId) {
      const exact = moduleQuestions.find((q) => q.id === selectedQuestionId);
      if (exact) return exact;
    }
    return moduleQuestions[0];
  }, [moduleQuestions, selectedQuestionId]);

  const currentIndex = currentQuestion
    ? moduleQuestions.findIndex((q) => q.id === currentQuestion.id)
    : -1;

  const firstPendingQuestion = useMemo(
    () => moduleQuestions.find((q) => !attempts[q.id]) ?? null,
    [moduleQuestions, attempts],
  );

  const solvedInBlockCount = useMemo(
    () => moduleQuestions.filter((q) => Boolean(attempts[q.id])).length,
    [moduleQuestions, attempts],
  );

  // Keep PDF page synced when switching question in M1/M2 (respecting explicit page override like Ficha no PDF)
  useEffect(() => {
    if (mode !== 'proibido' && currentQuestion) {
      if (preserveOverridePageRef.current !== null) {
        const overridePage = preserveOverridePageRef.current;
        preserveOverridePageRef.current = null;
        setPdfPage(overridePage);
        onPointerChange(moduleId, mode, overridePage);
      } else {
        setPdfPage(currentQuestion.pdfPage);
        onPointerChange(moduleId, mode, currentQuestion.pdfPage);
      }
      setElapsedSec(0);
      setIsDoubt(false);
      setShowErrorForm(false);
      setErrorSavedFeedback(null);
    }
  }, [currentQuestion?.id, mode, moduleId]);

  // Keyboard shortcuts: Left / Right arrows move between questions when not typing
  useEffect(() => {
    if (mode === 'proibido' || moduleQuestions.length <= 1) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowRight' && currentIndex >= 0 && currentIndex < moduleQuestions.length - 1) {
        e.preventDefault();
        setSelectedQuestionId(moduleQuestions[currentIndex + 1].id);
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        e.preventDefault();
        setSelectedQuestionId(moduleQuestions[currentIndex - 1].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, moduleQuestions, currentIndex]);

  // Keep M3/M4 pages synced when switching Pré-Cálculo topic
  const activePreCalc = PRECALC_BY_ID.get(preCalcId) ?? PRECALC_TOPICS[0];
  const handleSelectPreCalc = (nextId: string) => {
    setPreCalcId(nextId);
    const pc = PRECALC_BY_ID.get(nextId);
    if (pc) {
      setM3Page(pc.m3StartPage);
      setM4Page(pc.m4StartPage);
      setIsSolutionObscured(true);
      onPointerChange(moduleId, 'm3', pc.m3StartPage);
    }
  };

  // Per-question timer in M1/M2 mode
  useEffect(() => {
    if (mode === 'proibido' || !currentQuestion) return;
    if (attempts[currentQuestion.id]) return;
    const timer = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode, currentQuestion?.id, Boolean(currentQuestion && attempts[currentQuestion.id])]);

  const currentAttempt = currentQuestion ? attempts[currentQuestion.id] : undefined;
  const currentErrorEntry = currentQuestion ? errorNotebook[currentQuestion.id] : undefined;
  const currentHabilidade =
    currentQuestion && currentQuestion.habilidade > 0
      ? HABILIDADE_BY_ID.get(currentQuestion.habilidade)
      : null;

  const handleChooseOption = (opt: AnswerOption) => {
    if (!currentQuestion) return;
    onRecordAttempt(currentQuestion, opt, elapsedSec, isDoubt);
    if (opt !== currentQuestion.answer) {
      setShowErrorForm(true);
      setErrorNote(currentErrorEntry?.note ?? '');
      setErrorReason(currentErrorEntry?.reason ?? 'interpretacao');
    }
  };

  const handleSaveError = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQuestion) return;
    onAddErrorEntry(
      currentQuestion,
      errorReason,
      errorNote.trim() || `Revisar ${currentQuestion.label} (${activeModule.title}).`,
    );
    setShowErrorForm(false);
    setErrorSavedFeedback('Salvo no Caderno de Erros para revisão em 1 dia.');
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4">
      {/* Contextual Breadcrumb & PDF Sync Strip */}
      <nav
        aria-label="Localização atual no Estúdio"
        className="flex flex-wrap items-center justify-between gap-2 text-xs"
      >
        <div className="flex flex-wrap items-center gap-1.5 text-[#5B606E] dark:text-[#94A0B4]">
          <button
            type="button"
            onClick={onOpenTrack}
            className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline underline-offset-4 whitespace-nowrap"
          >
            <Compass className="w-3.5 h-3.5" />
            Trilha Unificada
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-[#17191F] dark:text-[#ECEFF4]">
            {String(activeModule.order).padStart(2, '0')}. {activeModule.title}
          </span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">{activeModule.phaseName}</span>
        </div>

        <div className="flex items-center gap-2">
          {backLabel !== 'Trilha Unificada' && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4] hover:underline underline-offset-4 whitespace-nowrap"
            >
              <ArrowLeft className="w-3 h-3" />
              {backLabel}
            </button>
          )}
          {mode !== 'proibido' && currentQuestion && pdfPage !== currentQuestion.pdfPage && (
            <button
              type="button"
              onClick={() => setPdfPage(currentQuestion.pdfPage)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] bg-[#1D4ED8]/8 dark:bg-[#60A5FA]/12 border border-[#1D4ED8]/25 dark:border-[#60A5FA]/25 rounded-lg hover:bg-[#1D4ED8]/14 transition-colors whitespace-nowrap"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              Voltar para p. {currentQuestion.pdfPage} ({currentQuestion.label})
            </button>
          )}
        </div>
      </nav>

      {/* Studio Top Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto min-w-0">
          <div className="flex flex-col w-full sm:w-auto min-w-0">
            <label htmlFor="studio-module-select" className="text-[11px] font-medium text-[#5B606E] dark:text-[#94A0B4]">
              Módulo da Trilha
            </label>
            <select
              id="studio-module-select"
              value={moduleId}
              onChange={(e) => {
                const nextModId = e.target.value;
                setModuleId(nextModId);
                setSelectedQuestionId(null);
                const nextMod = MODULE_BY_ID.get(nextModId);
                if (nextMod && nextMod.preCalcTopicIds.length > 0 && mode === 'proibido') {
                  handleSelectPreCalc(nextMod.preCalcTopicIds[0]);
                }
              }}
              className="mt-0.5 w-full max-w-full text-sm font-semibold text-[#17191F] dark:text-[#ECEFF4] bg-[#FAF9F5] dark:bg-[#0E1117] border border-[#E4E2DA] dark:border-[#262D3B] rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/40"
            >
              {UNIFIED_MODULES.map((m) => (
                <option key={m.id} value={m.id}>
                  {String(m.order).padStart(2, '0')}. {m.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mode Switcher */}
        <div
          role="tablist"
          aria-label="Escolher material no Estúdio"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EFECE3] dark:bg-[#0E1117] border border-[#E4E2DA] dark:border-[#262D3B] rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'm1'}
            onClick={() => {
              setMode('m1');
              setSelectedQuestionId(null);
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'm1'
                ? 'bg-white dark:bg-[#232B3A] text-[#17191F] dark:text-[#ECEFF4] shadow-xs'
                : 'text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4]'
            }`}
          >
            Material 1 · TRI ({m1ModuleCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'm2'}
            onClick={() => {
              setMode('m2');
              setSelectedQuestionId(null);
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'm2'
                ? 'bg-white dark:bg-[#232B3A] text-[#17191F] dark:text-[#ECEFF4] shadow-xs'
                : 'text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4]'
            }`}
          >
            Material 2 · Volume ({m2ModuleCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'proibido'}
            onClick={() => {
              setMode('proibido');
              const linked = activeModule.preCalcTopicIds[0];
              if (linked) handleSelectPreCalc(linked);
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'proibido'
                ? 'bg-white dark:bg-[#232B3A] text-[#17191F] dark:text-[#ECEFF4] shadow-xs'
                : 'text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4]'
            }`}
          >
            Livro Proibido (M3 + M4)
          </button>
        </div>
      </div>

      {/* MODO LIVRO PROIBIDO (MATERIAIS 3 + 4 LADO A LADO) */}
      {mode === 'proibido' ? (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD]">
                <BookMarked className="w-4 h-4" />
                <span>Modo Livro Proibido · Base Pré-Cálculo (Parte I completa)</span>
              </div>
              <p className="text-xs text-[#5B606E] dark:text-[#94A0B4]">
                {activePreCalc.summary} · Exercícios pp. {activePreCalc.m3StartPage}–{activePreCalc.m3EndPage} · Resoluções manuscritas pp. {activePreCalc.m4StartPage}–{activePreCalc.m4EndPage}
              </p>
            </div>
            <div className="shrink-0">
              <label htmlFor="precalc-topic-select" className="sr-only">
                Escolher tópico de Pré-Cálculo
              </label>
              <select
                id="precalc-topic-select"
                value={activePreCalc.id}
                onChange={(e) => handleSelectPreCalc(e.target.value)}
                className="text-xs font-semibold text-[#17191F] dark:text-[#ECEFF4] bg-[#FAF9F5] dark:bg-[#0E1117] border border-[#E4E2DA] dark:border-[#262D3B] rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/40"
              >
                {PRECALC_TOPICS.map((pc) => (
                  <option key={pc.id} value={pc.id}>
                    {pc.section} — {pc.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <PdfPageCanvas
              material="m3"
              page={m3Page}
              onPageChange={(p) => {
                setM3Page(p);
                onPointerChange(moduleId, 'm3', p);
              }}
              titleOverride={`Material 3 · Exercícios (${activePreCalc.title})`}
              compact
              testId="pdf-canvas-m3"
            />
            <PdfPageCanvas
              material="m4"
              page={m4Page}
              onPageChange={(p) => setM4Page(p)}
              titleOverride={`Material 4 · Resoluções Manuscritas (Vol. 01)`}
              obscured={isSolutionObscured}
              onRevealToggle={() => setIsSolutionObscured((v) => !v)}
              compact
              testId="pdf-canvas-m4"
            />
          </div>
        </div>
      ) : (
        /* MODO ENEM (MATERIAL 1 OU MATERIAL 2 + CARTÃO-RESPOSTA AUTOMÁTICO) */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left 8 Columns: PDF Page Viewer */}
          <div className="xl:col-span-8">
            <PdfPageCanvas
              material={mode}
              page={pdfPage}
              onPageChange={(p) => {
                setPdfPage(p);
                onPointerChange(moduleId, mode, p);
              }}
              titleOverride={
                mode === 'm1'
                  ? `Material 1 · ${activeModule.title} (TRI Oficial)`
                  : `Material 2 · ${activeModule.title} (ENEM por Assunto)`
              }
              testId={`pdf-canvas-${mode}`}
            />
          </div>

          {/* Right 4 Columns: Interactive Answer Sheet + Question Queue */}
          <div className="xl:col-span-4 space-y-4">
            {currentQuestion ? (
              <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-5 space-y-5">
                {/* Header */}
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E4E2DA] dark:border-[#262D3B]">
                  <div>
                    <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
                      Questão {currentIndex + 1} de {moduleQuestions.length} · p. {currentQuestion.pdfPage}
                    </p>
                    <h2 className="text-xl font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                      {currentQuestion.label}
                    </h2>
                    <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] mt-0.5 tabular-nums">
                      {DIFFICULTY_LABELS[currentQuestion.difficultyBand]}
                      {currentQuestion.hasOfficialTri ? ` · TRI Oficial ${currentQuestion.tri.toFixed(1)}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 text-xs font-mono text-[#5B606E] dark:text-[#94A0B4] tabular-nums shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {formatTimer(currentAttempt ? currentAttempt.timeSpentSec : elapsedSec)}
                    </span>
                  </div>
                </div>

                {/* Habilidade tip when Material 1 */}
                {currentHabilidade && (
                  <div className="text-xs text-[#5B606E] dark:text-[#94A0B4] bg-[#FAF9F5] dark:bg-[#0E1117] border border-[#E4E2DA] dark:border-[#262D3B] rounded-lg p-3 space-y-1">
                    <p className="font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                      {currentHabilidade.code} · {currentHabilidade.title}
                    </p>
                    <p className="leading-relaxed">Dica: {currentHabilidade.examTip}</p>
                  </div>
                )}

                {/* Doubt checkbox */}
                <label className="flex items-center gap-2 text-xs text-[#5B606E] dark:text-[#94A0B4] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isDoubt}
                    onChange={(e) => setIsDoubt(e.target.checked)}
                    className="rounded border-[#E4E2DA] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                  />
                  <Flag className="w-3.5 h-3.5" />
                  <span>Marcar como dúvida ou chute (para revisar mesmo se acertar)</span>
                </label>

                {/* Options A–E */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#5B606E] dark:text-[#94A0B4]">
                    Cartão-resposta automático (gabarito oficial real)
                  </p>
                  <div className="grid grid-cols-5 gap-2">
                    {OPTIONS.map((opt) => {
                      const isSelected = currentAttempt?.selectedOption === opt;
                      const isCorrectOpt = currentAttempt && currentQuestion.answer === opt;
                      const isWrongSelected = isSelected && !currentAttempt.isCorrect;

                      let btnClasses =
                        'border-[#E4E2DA] dark:border-[#262D3B] bg-[#FAF9F5] dark:bg-[#0E1117] text-[#17191F] dark:text-[#ECEFF4] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA]';
                      if (isCorrectOpt) {
                        btnClasses =
                          'border-[#059669] dark:border-[#34D399] bg-[#059669]/12 dark:bg-[#34D399]/15 text-[#059669] dark:text-[#34D399] font-bold';
                      } else if (isWrongSelected) {
                        btnClasses =
                          'border-[#DC2626] dark:border-[#F87171] bg-[#DC2626]/12 dark:bg-[#F87171]/15 text-[#DC2626] dark:text-[#F87171] font-bold';
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleChooseOption(opt)}
                          aria-label={`Alternativa ${opt}`}
                          className={`h-11 rounded-lg border text-sm font-mono font-semibold transition-colors ${btnClasses}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Grading Feedback */}
                {currentAttempt && (
                  <div
                    className={`p-3.5 rounded-lg border text-xs space-y-2 ${
                      currentAttempt.isCorrect
                        ? 'border-[#059669]/35 bg-[#059669]/8 dark:bg-[#34D399]/10 text-[#17191F] dark:text-[#ECEFF4]'
                        : 'border-[#DC2626]/35 bg-[#DC2626]/8 dark:bg-[#F87171]/10 text-[#17191F] dark:text-[#ECEFF4]'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold">
                      {currentAttempt.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-[#34D399] shrink-0" />
                          <span>Correto — Gabarito oficial: {currentQuestion.answer}</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-[#DC2626] dark:text-[#F87171] shrink-0" />
                          <span>
                            Você marcou {currentAttempt.selectedOption} · Gabarito oficial:{' '}
                            {currentQuestion.answer}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      {!showErrorForm && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowErrorForm(true);
                            setErrorNote(currentErrorEntry?.note ?? '');
                            setErrorReason(currentErrorEntry?.reason ?? 'interpretacao');
                          }}
                          className="text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline underline-offset-4"
                        >
                          {currentErrorEntry
                            ? 'Atualizar anotação no Caderno de Erros'
                            : 'Enviar para o Caderno de Erros'}
                        </button>
                      )}
                      {activeModule.preCalcTopicIds.length > 0 && !currentAttempt.isCorrect && (
                        <button
                          type="button"
                          onClick={() => {
                            setMode('proibido');
                            handleSelectPreCalc(activeModule.preCalcTopicIds[0]);
                          }}
                          className="text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4] underline underline-offset-4"
                        >
                          Reforçar base no Livro Proibido
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {errorSavedFeedback && (
                  <p className="text-xs font-medium text-[#059669] dark:text-[#34D399] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{errorSavedFeedback}</span>
                  </p>
                )}

                {/* Inline Error Notebook Form */}
                {showErrorForm && (
                  <form
                    onSubmit={handleSaveError}
                    className="p-4 rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] bg-[#FAF9F5] dark:bg-[#0E1117] space-y-3"
                  >
                    <p className="text-xs font-semibold text-[#17191F] dark:text-[#ECEFF4] flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-[#D97706] dark:text-[#FBBF24]" />
                      Registrar no Caderno de Erros (Revisão em 1 dia)
                    </p>
                    <div>
                      <label htmlFor="error-reason-select" className="block text-[11px] text-[#5B606E] dark:text-[#94A0B4] mb-1">
                        Causa principal do erro
                      </label>
                      <select
                        id="error-reason-select"
                        value={errorReason}
                        onChange={(e) => setErrorReason(e.target.value as ErrorReason)}
                        className="w-full text-xs rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] bg-white dark:bg-[#161B24] px-2.5 py-2 text-[#17191F] dark:text-[#ECEFF4]"
                      >
                        {(Object.keys(ERROR_REASON_LABELS) as ErrorReason[]).map((key) => (
                          <option key={key} value={key}>
                            {ERROR_REASON_LABELS[key]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="error-note-input" className="block text-[11px] text-[#5B606E] dark:text-[#94A0B4] mb-1">
                        O que você precisa lembrar na próxima vez?
                      </label>
                      <textarea
                        id="error-note-input"
                        rows={2}
                        maxLength={1000}
                        placeholder="Ex.: esqueci de elevar a escala ao quadrado ao calcular área."
                        value={errorNote}
                        onChange={(e) => setErrorNote(e.target.value)}
                        className="w-full text-xs rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] bg-white dark:bg-[#161B24] px-2.5 py-2 text-[#17191F] dark:text-[#ECEFF4] resize-none"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowErrorForm(false)}
                        className="px-3 py-1.5 text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4]"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg"
                      >
                        Salvar no Caderno
                      </button>
                    </div>
                  </form>
                )}

                {/* Prev / Next Question Navigation */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E4E2DA] dark:border-[#262D3B]">
                  <button
                    type="button"
                    disabled={currentIndex <= 0}
                    onClick={() => {
                      if (currentIndex > 0) {
                        setSelectedQuestionId(moduleQuestions[currentIndex - 1].id);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] text-[#17191F] dark:text-[#ECEFF4] hover:bg-[#FAF9F5] dark:hover:bg-[#1E2532] disabled:opacity-40 whitespace-nowrap"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Anterior
                  </button>
                  <button
                    type="button"
                    disabled={currentIndex < 0 || currentIndex >= moduleQuestions.length - 1}
                    onClick={() => {
                      if (currentIndex < moduleQuestions.length - 1) {
                        setSelectedQuestionId(moduleQuestions[currentIndex + 1].id);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-40 whitespace-nowrap"
                  >
                    Próxima questão
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Next-step flow at the end of a block or when all solved */}
                {(currentIndex === moduleQuestions.length - 1 ||
                  solvedInBlockCount === moduleQuestions.length) && (
                  <div className="pt-3 border-t border-[#E4E2DA] dark:border-[#262D3B] flex flex-wrap items-center justify-between gap-2 text-xs">
                    {mode === 'm1' && m2ModuleCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('m2');
                          setSelectedQuestionId(null);
                        }}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        Ir para Material 2 ({m2ModuleCount} questões)
                      </button>
                    ) : nextModule ? (
                      <button
                        type="button"
                        onClick={() => {
                          setModuleId(nextModule.id);
                          setMode(
                            ALL_ENEM_QUESTIONS.some(
                              (q) => q.moduleId === nextModule.id && q.source === 'm1',
                            )
                              ? 'm1'
                              : 'm2',
                          );
                          setSelectedQuestionId(null);
                        }}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        Próximo módulo: {nextModule.title}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={onOpenTrack}
                      className="text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4] hover:underline underline-offset-4 whitespace-nowrap"
                    >
                      Voltar para Trilha
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-6 text-center space-y-3">
                <p className="text-sm font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                  Este módulo não possui questões extras no Material 1
                </p>
                <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] leading-relaxed">
                  Todas as {m2ModuleCount} questões oficiais deste assunto estão prontas na bateria do Material 2.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('m2');
                      setSelectedQuestionId(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg whitespace-nowrap"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Abrir Material 2 ({m2ModuleCount} questões)
                  </button>
                  <button
                    type="button"
                    onClick={onOpenTrack}
                    className="px-3.5 py-2 text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] border border-[#E4E2DA] dark:border-[#262D3B] rounded-lg hover:bg-[#FAF9F5] dark:hover:bg-[#1E2532] whitespace-nowrap"
                  >
                    Voltar para Trilha
                  </button>
                </div>
              </div>
            )}

            {/* Compact Question Matrix */}
            {moduleQuestions.length > 0 && (
              <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                    Mapa de questões ·{' '}
                    <span className="font-mono font-normal text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
                      {solvedInBlockCount}/{moduleQuestions.length}
                    </span>
                  </span>
                  {firstPendingQuestion && firstPendingQuestion.id !== currentQuestion?.id && (
                    <button
                      type="button"
                      onClick={() => setSelectedQuestionId(firstPendingQuestion.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline underline-offset-4 whitespace-nowrap"
                    >
                      <SkipForward className="w-3 h-3" />
                      Próxima pendente
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-6 sm:grid-cols-8 xl:grid-cols-6 gap-1.5 max-h-52 overflow-y-auto pr-1">
                  {moduleQuestions.map((q, idx) => {
                    const att = attempts[q.id];
                    const isCurrent = currentQuestion?.id === q.id;
                    let cls =
                      'border-[#E4E2DA] dark:border-[#262D3B] bg-[#FAF9F5] dark:bg-[#0E1117] text-[#5B606E] dark:text-[#94A0B4]';
                    if (att?.isCorrect) {
                      cls =
                        'border-[#059669]/40 bg-[#059669]/12 dark:bg-[#34D399]/15 text-[#059669] dark:text-[#34D399] font-semibold';
                    } else if (att && !att.isCorrect) {
                      cls =
                        'border-[#DC2626]/40 bg-[#DC2626]/12 dark:bg-[#F87171]/15 text-[#DC2626] dark:text-[#F87171] font-semibold';
                    }
                    if (isCurrent) {
                      cls += ' ring-2 ring-[#1D4ED8] dark:ring-[#60A5FA]';
                    }
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setSelectedQuestionId(q.id)}
                        aria-label={`Ir para questão ${idx + 1} (${q.label})`}
                        className={`h-8 text-xs font-mono tabular-nums rounded-md border transition-colors ${cls}`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
