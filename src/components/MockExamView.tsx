import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  ALL_ENEM_QUESTIONS,
  DIFFICULTY_LABELS,
  MODULE_BY_ID,
  UNIFIED_MODULES,
  type DifficultyBand,
  type MockExamMode,
  type UnifiedQuestion,
} from '../data/curriculum';
import type { AnswerOption } from '../data/generatedQuestions';
import {
  computeTriCoherenceReport,
  generateMockExamQuestions,
  MOCK_EXAM_CONFIG,
  type StoredAttempt,
  type StoredMockExam,
  type TriCoherenceReport,
} from '../domain/studyEngine';
import { PdfPageCanvas } from './PdfPageCanvas';

interface MockExamViewProps {
  attempts: Record<string, StoredAttempt>;
  mockExams: StoredMockExam[];
  onCompleteMockExam: (
    run: StoredMockExam,
    questions: UnifiedQuestion[],
    answers: Record<string, AnswerOption | undefined>,
    avgTimeSec: number,
  ) => void;
  onBatchSendErrors: (questions: UnifiedQuestion[]) => void;
  onOpenQuestionInStudio: (question: UnifiedQuestion) => void;
  onOpenTrack: () => void;
}

const OPTIONS: AnswerOption[] = ['A', 'B', 'C', 'D', 'E'];

export const MockExamView: React.FC<MockExamViewProps> = ({
  attempts,
  mockExams,
  onCompleteMockExam,
  onBatchSendErrors,
  onOpenQuestionInStudio,
  onOpenTrack,
}) => {
  const [stage, setStage] = useState<'setup' | 'running' | 'report'>('setup');
  const [confirmCancel, setConfirmCancel] = useState<boolean>(false);
  const [selectedMode, setSelectedMode] = useState<MockExamMode>('rapido');
  const [onlyUnseen, setOnlyUnseen] = useState<boolean>(true);
  const [phaseFilter, setPhaseFilter] = useState<0 | 1 | 2 | 3 | 4>(0);

  // Active exam state
  const [examQuestions, setExamQuestions] = useState<UnifiedQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [pdfPage, setPdfPage] = useState<number>(1);
  const [answers, setAnswers] = useState<Record<string, AnswerOption | undefined>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [remainingSec, setRemainingSec] = useState<number>(45 * 60);
  const [totalDurationSec, setTotalDurationSec] = useState<number>(45 * 60);

  // Report state
  const [lastReport, setLastReport] = useState<TriCoherenceReport | null>(null);
  const [batchSent, setBatchSent] = useState<boolean>(false);

  const modulePhaseById = useMemo(
    () => Object.fromEntries(UNIFIED_MODULES.map((m) => [m.id, m.phase])),
    [],
  );

  const currentQuestion = examQuestions[currentIdx] ?? null;

  useEffect(() => {
    if (stage === 'running' && currentQuestion) {
      setPdfPage(currentQuestion.pdfPage);
    }
  }, [stage, currentQuestion?.id]);

  // Countdown timer
  useEffect(() => {
    if (stage !== 'running') return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage]);

  // Auto-finish if timer reaches zero
  useEffect(() => {
    if (stage === 'running' && remainingSec === 0 && examQuestions.length > 0) {
      finishExam();
    }
  }, [remainingSec, stage]);

  const startExam = () => {
    const qs = generateMockExamQuestions(selectedMode, ALL_ENEM_QUESTIONS, attempts, {
      onlyUnseen,
      phaseFilter,
      modulePhaseById,
    });
    const dur = MOCK_EXAM_CONFIG[selectedMode].durationMin * 60;
    setExamQuestions(qs);
    setCurrentIdx(0);
    setPdfPage(qs[0]?.pdfPage ?? 1);
    setAnswers({});
    setFlaggedIds({});
    setRemainingSec(dur);
    setTotalDurationSec(dur);
    setBatchSent(false);
    setConfirmCancel(false);
    setStage('running');
  };

  const finishExam = () => {
    const usedSec = Math.max(1, totalDurationSec - remainingSec);
    const report = computeTriCoherenceReport(examQuestions, answers, usedSec);
    const run: StoredMockExam = {
      id: `mock-${Date.now()}`,
      mode: selectedMode,
      totalQuestions: report.totalQuestions,
      correctCount: report.correctCount,
      estimatedTri: report.estimatedTri,
      coherenceStatus: report.coherenceStatus,
      durationSec: usedSec,
      easyCorrect: report.breakdown.facil.correct,
      easyTotal: report.breakdown.facil.total,
      mediumCorrect: report.breakdown.media.correct,
      mediumTotal: report.breakdown.media.total,
      hardCorrect: report.breakdown.dificil.correct,
      hardTotal: report.breakdown.dificil.total,
      wrongQuestionIds: report.wrongQuestionIds,
      createdAtIso: new Date().toISOString(),
    };
    setLastReport(report);
    setStage('report');
    onCompleteMockExam(run, examQuestions, answers, report.avgTimePerQuestionSec);
  };

  const formatCountdown = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (stage === 'running' && currentQuestion) {
    const answeredCount = Object.values(answers).filter(Boolean).length;
    const lowTime = remainingSec < totalDurationSec * 0.15;
    const mod = MODULE_BY_ID.get(currentQuestion.moduleId);

    return (
      <div className="space-y-4">
        {/* Distraction-free exam bar */}
        <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#17191F] dark:text-[#ECEFF4]">
              {MOCK_EXAM_CONFIG[selectedMode].label} · Questão {currentIdx + 1} de{' '}
              {examQuestions.length}
            </p>
            <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
              {answeredCount} respondidas · {examQuestions.length - answeredCount} em branco
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className={`inline-flex items-center gap-1.5 font-mono text-base font-semibold tabular-nums ${
                lowTime
                  ? 'text-[#DC2626] dark:text-[#F87171]'
                  : 'text-[#17191F] dark:text-[#ECEFF4]'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>{formatCountdown(remainingSec)}</span>
            </div>

            {confirmCancel ? (
              <div className="inline-flex items-center gap-1.5 pl-2 border-l border-[#E4E2DA] dark:border-[#262D3B]">
                <span className="text-xs text-[#5B606E] dark:text-[#94A0B4]">
                  Cancelar simulado?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmCancel(false);
                    setStage('setup');
                  }}
                  className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg whitespace-nowrap"
                >
                  Sim, sair
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCancel(false)}
                  className="px-2.5 py-1.5 text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4] whitespace-nowrap"
                >
                  Continuar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="px-3 py-2 text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] border border-[#E4E2DA] dark:border-[#262D3B] hover:text-[#DC2626] dark:hover:text-[#F87171] hover:border-[#DC2626]/40 rounded-lg transition-colors whitespace-nowrap"
              >
                Sair sem salvar
              </button>
            )}

            <button
              type="button"
              onClick={finishExam}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap"
            >
              Finalizar e corrigir
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-8">
            <PdfPageCanvas
              material={currentQuestion.source}
              page={pdfPage}
              onPageChange={setPdfPage}
              titleOverride={`Questão ${currentIdx + 1} · ${currentQuestion.label} (${mod?.title || 'ENEM'})`}
              testId="pdf-canvas-simulado"
            />
          </div>

          <div className="xl:col-span-4 space-y-4">
            <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-5 space-y-4">
              <div>
                <p className="text-xs text-[#5B606E] dark:text-[#94A0B4]">
                  {currentQuestion.source === 'm1' ? 'Material 1' : 'Material 2'} · p.{' '}
                  {currentQuestion.pdfPage}
                </p>
                <h2 className="text-lg font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                  {currentQuestion.label}
                </h2>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {OPTIONS.map((opt) => {
                  const chosen = answers[currentQuestion.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [currentQuestion.id]: chosen ? undefined : opt,
                        }))
                      }
                      aria-label={`Marcar alternativa ${opt}`}
                      className={`h-11 rounded-lg border text-sm font-mono font-semibold transition-colors ${
                        chosen
                          ? 'border-[#1D4ED8] dark:border-[#60A5FA] bg-[#1D4ED8] dark:bg-[#2563EB] text-white'
                          : 'border-[#E4E2DA] dark:border-[#262D3B] bg-[#FAF9F5] dark:bg-[#0E1117] text-[#17191F] dark:text-[#ECEFF4] hover:border-[#1D4ED8]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() =>
                  setFlaggedIds((prev) => ({
                    ...prev,
                    [currentQuestion.id]: !prev[currentQuestion.id],
                  }))
                }
                className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                  flaggedIds[currentQuestion.id]
                    ? 'border-[#D97706] bg-[#D97706]/10 text-[#D97706] dark:text-[#FBBF24]'
                    : 'border-[#E4E2DA] dark:border-[#262D3B] text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4]'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                {flaggedIds[currentQuestion.id]
                  ? 'Marcada para revisar antes de entregar'
                  : 'Pular / marcar para revisar'}
              </button>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E4E2DA] dark:border-[#262D3B]">
                <button
                  type="button"
                  disabled={currentIdx <= 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Anterior
                </button>
                <button
                  type="button"
                  disabled={currentIdx >= examQuestions.length - 1}
                  onClick={() => setCurrentIdx((i) => Math.min(examQuestions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-40"
                >
                  Próxima
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Question navigator */}
            <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-4 space-y-2.5">
              <p className="text-xs font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                Cartão de navegação
              </p>
              <div className="grid grid-cols-5 sm:grid-cols-9 xl:grid-cols-5 gap-1.5">
                {examQuestions.map((q, i) => {
                  const hasAns = Boolean(answers[q.id]);
                  const isFlagged = Boolean(flaggedIds[q.id]);
                  const isActive = i === currentIdx;
                  let cls =
                    'border-[#E4E2DA] dark:border-[#262D3B] bg-[#FAF9F5] dark:bg-[#0E1117] text-[#5B606E] dark:text-[#94A0B4]';
                  if (hasAns) {
                    cls =
                      'border-[#1D4ED8]/40 bg-[#1D4ED8]/12 dark:bg-[#60A5FA]/15 text-[#1D4ED8] dark:text-[#93C5FD] font-semibold';
                  }
                  if (isFlagged) {
                    cls =
                      'border-[#D97706]/50 bg-[#D97706]/12 text-[#D97706] dark:text-[#FBBF24] font-semibold';
                  }
                  if (isActive) cls += ' ring-2 ring-[#1D4ED8] dark:ring-[#60A5FA]';
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(i)}
                      className={`h-8 text-xs font-mono tabular-nums rounded-md border ${cls}`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'report' && lastReport) {
    const wrongQuestions = examQuestions.filter((q) => lastReport.wrongQuestionIds.includes(q.id));
    const coherenceColor =
      lastReport.coherenceStatus === 'alta'
        ? 'text-[#059669] dark:text-[#34D399]'
        : lastReport.coherenceStatus === 'media'
          ? 'text-[#D97706] dark:text-[#FBBF24]'
          : 'text-[#DC2626] dark:text-[#F87171]';

    return (
      <div className="space-y-6">
        <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#5B606E] dark:text-[#94A0B4]">
                Relatório Pós-Simulado · {MOCK_EXAM_CONFIG[selectedMode].label}
              </p>
              <h1 className="text-3xl font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                Nota TRI estimada: <span className="font-mono tabular-nums">{lastReport.estimatedTri}</span>
              </h1>
              <p className={`text-sm font-medium ${coherenceColor}`}>
                {lastReport.coherenceMessage}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start">
              <button
                type="button"
                onClick={onOpenTrack}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] border border-[#E4E2DA] dark:border-[#262D3B] rounded-lg hover:bg-[#FAF9F5] dark:hover:bg-[#1E2532] whitespace-nowrap"
              >
                Voltar para Trilha
              </button>
              <button
                type="button"
                onClick={() => setStage('setup')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-[#E4E2DA] dark:border-[#262D3B] rounded-lg hover:bg-[#FAF9F5] dark:hover:bg-[#1E2532] whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Novo simulado
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-[#E4E2DA] dark:border-[#262D3B]">
            <div>
              <p className="text-xs text-[#5B606E] dark:text-[#94A0B4]">Acertos</p>
              <p className="text-2xl font-mono font-semibold tabular-nums text-[#17191F] dark:text-[#ECEFF4]">
                {lastReport.correctCount}/{lastReport.totalQuestions} ({lastReport.accuracyPct}%)
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5B606E] dark:text-[#94A0B4]">Ritmo médio</p>
              <p className="text-2xl font-mono font-semibold tabular-nums text-[#17191F] dark:text-[#ECEFF4]">
                {Math.floor(lastReport.avgTimePerQuestionSec / 60)}m{' '}
                {lastReport.avgTimePerQuestionSec % 60}s
              </p>
            </div>
            {(['facil', 'media'] as DifficultyBand[]).map((band) => {
              const b = lastReport.breakdown[band];
              return (
                <div key={band}>
                  <p className="text-xs text-[#5B606E] dark:text-[#94A0B4]">
                    {DIFFICULTY_LABELS[band]}
                  </p>
                  <p className="text-2xl font-mono font-semibold tabular-nums text-[#17191F] dark:text-[#ECEFF4]">
                    {b.correct}/{b.total}
                  </p>
                </div>
              );
            })}
          </div>

          {wrongQuestions.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E4E2DA] dark:border-[#262D3B]">
              <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24]" />
                <span>
                  {wrongQuestions.length} questões erradas ou em branco podem ir direto para a fila de revisão espaçada.
                </span>
              </p>
              <button
                type="button"
                disabled={batchSent}
                onClick={() => {
                  onBatchSendErrors(wrongQuestions);
                  setBatchSent(true);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-[#059669] rounded-lg transition-colors whitespace-nowrap"
              >
                {batchSent
                  ? 'Erros enviados ao Caderno de Erros'
                  : `Enviar ${wrongQuestions.length} erros ao Caderno`}
              </button>
            </div>
          )}
        </div>

        {/* Question-by-question breakdown */}
        <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E4E2DA] dark:border-[#262D3B]">
            <h2 className="text-base font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
              Gabarito detalhado questão por questão
            </h2>
          </div>
          <div className="divide-y divide-[#E4E2DA] dark:divide-[#262D3B]">
            {examQuestions.map((q, idx) => {
              const userAns = answers[q.id];
              const ok = userAns === q.answer;
              const mod = MODULE_BY_ID.get(q.moduleId);
              return (
                <div
                  key={q.id}
                  className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {ok ? (
                      <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-[#34D399] shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[#DC2626] dark:text-[#F87171] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-[#17191F] dark:text-[#ECEFF4] truncate">
                        {idx + 1}. {q.label} · {mod?.title}
                      </p>
                      <p className="text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
                        {DIFFICULTY_LABELS[q.difficultyBand]} · Sua resposta: {userAns || 'Em branco'} · Gabarito: {q.answer}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenQuestionInStudio(q)}
                    className="font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline underline-offset-4 whitespace-nowrap"
                  >
                    Abrir no Estúdio (p. {q.pdfPage})
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // SETUP SCREEN
  return (
    <div className="space-y-8">
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-[#5B606E] dark:text-[#94A0B4]">
          Simulados Cronometrados · 706 questões oficiais ENEM disponíveis
        </p>
        <h1 className="text-3xl font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
          Treine no ritmo real do 2º dia do ENEM
        </h1>
        <p className="text-sm text-[#5B606E] dark:text-[#94A0B4] max-w-2xl">
          Cada simulado equilibra questões fáceis (35%), médias (45%) e difíceis (20%) para avaliar não só sua quantidade de acertos, mas sua coerência na TRI.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {(['rapido', 'meio', 'completo'] as MockExamMode[]).map((modeKey) => {
          const cfg = MOCK_EXAM_CONFIG[modeKey];
          const active = selectedMode === modeKey;
          return (
            <button
              key={modeKey}
              type="button"
              onClick={() => setSelectedMode(modeKey)}
              className={`text-left p-5 rounded-xl border transition-colors space-y-2 ${
                active
                  ? 'bg-white dark:bg-[#161B24] border-[#1D4ED8] dark:border-[#60A5FA] ring-1 ring-[#1D4ED8] dark:ring-[#60A5FA]'
                  : 'bg-white dark:bg-[#161B24] border-[#E4E2DA] dark:border-[#262D3B] hover:border-[#1D4ED8]/50'
              }`}
            >
              <p className="text-xs font-mono text-[#1D4ED8] dark:text-[#93C5FD] tabular-nums">
                {cfg.count} questões · {cfg.durationMin} min
              </p>
              <h2 className="text-lg font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                {cfg.label}
              </h2>
              <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] leading-relaxed">
                {cfg.description}
              </p>
            </button>
          );
        })}
      </div>

      <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-sm text-[#17191F] dark:text-[#ECEFF4] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyUnseen}
                onChange={(e) => setOnlyUnseen(e.target.checked)}
                className="rounded border-[#E4E2DA] text-[#1D4ED8]"
              />
              <span>Priorizar questões que ainda não resolvi</span>
            </label>

            <div className="flex items-center gap-2">
              <label htmlFor="mock-phase-filter" className="text-xs text-[#5B606E] dark:text-[#94A0B4]">
                Recorte de temas:
              </label>
              <select
                id="mock-phase-filter"
                value={phaseFilter}
                onChange={(e) => setPhaseFilter(Number(e.target.value) as 0 | 1 | 2 | 3 | 4)}
                className="text-xs font-medium rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] bg-[#FAF9F5] dark:bg-[#0E1117] px-2.5 py-1.5 text-[#17191F] dark:text-[#ECEFF4]"
              >
                <option value={0}>Todas as fases (prova completa)</option>
                <option value={1}>Somente Fase 1 (Base TRI)</option>
                <option value={2}>Somente Fase 2 (Geometria)</option>
                <option value={3}>Somente Fase 3 (Funções & Álgebra)</option>
                <option value={4}>Somente Fase 4 (Diferenciais 900+)</option>
              </select>
            </div>
          </div>
          <p className="text-xs text-[#5B606E] dark:text-[#94A0B4]">
            Ao iniciar, o cronômetro regressivo começa e as páginas originais dos PDFs abrem direto em cada questão.
          </p>
        </div>

        <button
          type="button"
          onClick={startExam}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Play className="w-4 h-4" />
          Iniciar {MOCK_EXAM_CONFIG[selectedMode].label}
        </button>
      </div>

      {/* History table */}
      {mockExams.length > 0 && (
        <section className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E4E2DA] dark:border-[#262D3B]">
            <h2 className="text-base font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
              Simulados anteriores
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F5] dark:bg-[#12161F] text-[#5B606E] dark:text-[#94A0B4] border-b border-[#E4E2DA] dark:border-[#262D3B]">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Formato</th>
                  <th className="px-4 py-2.5 font-medium text-right">Acertos</th>
                  <th className="px-4 py-2.5 font-medium text-right">Fáceis</th>
                  <th className="px-4 py-2.5 font-medium text-right">Médias</th>
                  <th className="px-4 py-2.5 font-medium text-right">Difíceis</th>
                  <th className="px-4 py-2.5 font-medium text-right">TRI Est.</th>
                  <th className="px-5 py-2.5 font-medium">Coerência</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E2DA] dark:divide-[#262D3B] tabular-nums">
                {mockExams.map((run) => (
                  <tr key={run.id} className="hover:bg-[#FAF9F5] dark:hover:bg-[#1B212D]">
                    <td className="px-5 py-3 font-medium text-[#17191F] dark:text-[#ECEFF4]">
                      {MOCK_EXAM_CONFIG[run.mode].label}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      {run.correctCount}/{run.totalQuestions}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      {run.easyCorrect}/{run.easyTotal}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      {run.mediumCorrect}/{run.mediumTotal}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      {run.hardCorrect}/{run.hardTotal}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                      {run.estimatedTri}
                    </td>
                    <td className="px-5 py-3">
                      {run.coherenceStatus === 'alta'
                        ? 'Alta'
                        : run.coherenceStatus === 'media'
                          ? 'Média'
                          : 'Atenção TRI'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
