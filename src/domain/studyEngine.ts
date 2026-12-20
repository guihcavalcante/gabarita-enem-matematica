import type { AnswerOption } from '../data/generatedQuestions';
import type {
  DifficultyBand,
  ErrorReason,
  MockExamMode,
  UnifiedModule,
  UnifiedQuestion,
} from '../data/curriculum';

export interface StoredAttempt {
  questionId: string;
  source: 'm1' | 'm2';
  moduleId: string;
  habilidade: number;
  selectedOption: AnswerOption;
  correctOption: AnswerOption;
  isCorrect: boolean;
  tri: number;
  timeSpentSec: number;
  isDoubt: boolean;
  updatedAtIso: string;
}

export interface StoredErrorEntry {
  questionId: string;
  source: 'm1' | 'm2';
  moduleId: string;
  pdfPage: number;
  habilidade: number;
  reason: ErrorReason;
  note: string;
  reviewStage: number; // 0 -> 1d, 1 -> 3d, 2 -> 7d, 3 -> 15d, 4 -> 30d, 5 -> mastered
  reviewCount: number;
  nextReviewAt: string; // YYYY-MM-DD
  status: 'active' | 'mastered';
  updatedAtIso: string;
}

export interface StoredMockExam {
  id: string;
  mode: MockExamMode;
  totalQuestions: number;
  correctCount: number;
  estimatedTri: number;
  coherenceStatus: 'alta' | 'media' | 'atencao';
  durationSec: number;
  easyCorrect: number;
  easyTotal: number;
  mediumCorrect: number;
  mediumTotal: number;
  hardCorrect: number;
  hardTotal: number;
  wrongQuestionIds: string[];
  createdAtIso: string;
}

export interface StoredCalculusProgress {
  topicId: string;
  completed: boolean;
  note: string;
  updatedAtIso: string;
}

export const SPACED_INTERVALS_DAYS = [1, 3, 7, 15, 30] as const;

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToIsoDate(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function computeSpacedRepetitionNext(
  currentStage: number,
  outcome: 'acertou_seguro' | 'acertou_duvida' | 'errou',
  todayIso: string,
): {
  nextStage: number;
  nextReviewAt: string;
  status: 'active' | 'mastered';
  intervalDays: number;
} {
  if (outcome === 'errou') {
    return {
      nextStage: 0,
      nextReviewAt: addDaysToIsoDate(todayIso, SPACED_INTERVALS_DAYS[0]),
      status: 'active',
      intervalDays: SPACED_INTERVALS_DAYS[0],
    };
  }
  if (outcome === 'acertou_duvida') {
    const stayStage = Math.max(0, Math.min(currentStage, SPACED_INTERVALS_DAYS.length - 1));
    const days = SPACED_INTERVALS_DAYS[stayStage];
    return {
      nextStage: stayStage,
      nextReviewAt: addDaysToIsoDate(todayIso, days),
      status: 'active',
      intervalDays: days,
    };
  }
  // acertou_seguro advances one stage; beyond 30d becomes mastered
  const advanced = currentStage + 1;
  if (advanced >= SPACED_INTERVALS_DAYS.length) {
    return {
      nextStage: SPACED_INTERVALS_DAYS.length,
      nextReviewAt: addDaysToIsoDate(todayIso, 30),
      status: 'mastered',
      intervalDays: 30,
    };
  }
  const days = SPACED_INTERVALS_DAYS[advanced];
  return {
    nextStage: advanced,
    nextReviewAt: addDaysToIsoDate(todayIso, days),
    status: 'active',
    intervalDays: days,
  };
}

export function isReviewDue(entry: StoredErrorEntry, todayIso: string): boolean {
  return entry.status === 'active' && entry.nextReviewAt <= todayIso;
}

export function sortDueReviews(entries: StoredErrorEntry[], todayIso: string): StoredErrorEntry[] {
  return [...entries]
    .filter((e) => e.status === 'active')
    .sort((a, b) => {
      const aDue = a.nextReviewAt <= todayIso ? 0 : 1;
      const bDue = b.nextReviewAt <= todayIso ? 0 : 1;
      if (aDue !== bDue) return aDue - bDue;
      if (a.nextReviewAt !== b.nextReviewAt) return a.nextReviewAt.localeCompare(b.nextReviewAt);
      return a.reviewStage - b.reviewStage;
    });
}

export interface TriCoherenceReport {
  totalQuestions: number;
  correctCount: number;
  accuracyPct: number;
  estimatedTri: number;
  coherenceStatus: 'alta' | 'media' | 'atencao';
  coherenceMessage: string;
  avgTimePerQuestionSec: number;
  breakdown: Record<DifficultyBand, { correct: number; total: number }>;
  wrongQuestionIds: string[];
}

export function computeTriCoherenceReport(
  questions: UnifiedQuestion[],
  answers: Record<string, AnswerOption | undefined>,
  durationSec: number,
): TriCoherenceReport {
  const breakdown: Record<DifficultyBand, { correct: number; total: number }> = {
    facil: { correct: 0, total: 0 },
    media: { correct: 0, total: 0 },
    dificil: { correct: 0, total: 0 },
  };
  const wrongQuestionIds: string[] = [];
  let correctCount = 0;

  for (const q of questions) {
    breakdown[q.difficultyBand].total += 1;
    const chosen = answers[q.id];
    if (chosen === q.answer) {
      correctCount += 1;
      breakdown[q.difficultyBand].correct += 1;
    } else {
      wrongQuestionIds.push(q.id);
    }
  }

  const total = questions.length;
  const accuracyPct = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  const easyRate =
    breakdown.facil.total > 0 ? breakdown.facil.correct / breakdown.facil.total : accuracyPct / 100;
  const mediumRate =
    breakdown.media.total > 0 ? breakdown.media.correct / breakdown.media.total : accuracyPct / 100;
  const hardRate =
    breakdown.dificil.total > 0 ? breakdown.dificil.correct / breakdown.dificil.total : 0;

  // ENEM TRI rewards consistency: Easy items carry heavy base stability; missing easy items while hitting hard items lowers coherence
  const weightedMastery = easyRate * 0.5 + mediumRate * 0.34 + hardRate * 0.16;
  const incoherenceGap = Math.max(0, hardRate - easyRate);
  const incoherencePenalty = incoherenceGap > 0.15 ? Math.round((incoherenceGap - 0.15) * 140) : 0;

  let estimatedTri = Math.round(370 + weightedMastery * 615 - incoherencePenalty);
  if (correctCount === 0) estimatedTri = 340;
  if (correctCount === total && total > 0) estimatedTri = 985;
  estimatedTri = Math.max(320, Math.min(985, estimatedTri));

  let coherenceStatus: 'alta' | 'media' | 'atencao' = 'alta';
  let coherenceMessage =
    'Coerência TRI sólida: você garantiu bem as questões de base antes de pontuar nas difíceis.';

  if (breakdown.facil.total >= 2 && (easyRate < 0.65 || incoherenceGap > 0.2)) {
    coherenceStatus = 'atencao';
    coherenceMessage =
      'Atenção à coerência TRI: erros em questões fáceis derrubam fortemente a nota mesmo acertando difíceis. Revise a Fase 1 e o Caderno de Erros.';
  } else if (breakdown.facil.total >= 2 && (easyRate < 0.85 || incoherenceGap > 0.1)) {
    coherenceStatus = 'media';
    coherenceMessage =
      'Coerência TRI boa, mas ainda há pontos "baratos" escapando em questões fáceis/médias.';
  }

  return {
    totalQuestions: total,
    correctCount,
    accuracyPct,
    estimatedTri,
    coherenceStatus,
    coherenceMessage,
    avgTimePerQuestionSec: total > 0 ? Math.round(durationSec / total) : 0,
    breakdown,
    wrongQuestionIds,
  };
}

export const MOCK_EXAM_CONFIG: Record<
  MockExamMode,
  { label: string; count: number; durationMin: number; description: string }
> = {
  rapido: {
    label: 'Mini-Simulado Rápido',
    count: 15,
    durationMin: 45,
    description: '15 questões oficiais · 45 min (ritmo 3 min/questão)',
  },
  meio: {
    label: 'Meio Simulado ENEM',
    count: 22,
    durationMin: 70,
    description: '22 questões oficiais · 1h10 (resistência intermediária)',
  },
  completo: {
    label: 'Prova Completa ENEM',
    count: 45,
    durationMin: 150,
    description: '45 questões oficiais · 2h30 (ritmo real do 2º dia)',
  },
};

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface MockExamOptions {
  onlyUnseen?: boolean;
  phaseFilter?: 0 | 1 | 2 | 3 | 4; // 0 = all phases
  modulePhaseById: Record<string, number>;
  seed?: number;
}

export function generateMockExamQuestions(
  mode: MockExamMode,
  allQuestions: UnifiedQuestion[],
  attemptsMap: Record<string, StoredAttempt>,
  options: MockExamOptions,
): UnifiedQuestion[] {
  const targetCount = MOCK_EXAM_CONFIG[mode].count;
  const rng = seededRandom(options.seed ?? Date.now());

  let pool = allQuestions.filter((q) => {
    if (options.phaseFilter && options.phaseFilter > 0) {
      if (options.modulePhaseById[q.moduleId] !== options.phaseFilter) return false;
    }
    return true;
  });

  if (options.onlyUnseen) {
    const unseen = pool.filter((q) => !attemptsMap[q.id]);
    if (unseen.length >= targetCount) {
      pool = unseen;
    } else if (unseen.length > 0) {
      // Prioritize unseen first, then fill remainder from pool
      const seen = pool.filter((q) => Boolean(attemptsMap[q.id]));
      pool = [...unseen, ...shuffleWithRng(seen, rng)];
    }
  }

  // ENEM realistic distribution: ~35% Easy, ~45% Medium, ~20% Hard
  const easyTarget = Math.round(targetCount * 0.35);
  const hardTarget = Math.round(targetCount * 0.2);
  const mediumTarget = targetCount - easyTarget - hardTarget;

  const byBand: Record<DifficultyBand, UnifiedQuestion[]> = {
    facil: shuffleWithRng(pool.filter((q) => q.difficultyBand === 'facil'), rng),
    media: shuffleWithRng(pool.filter((q) => q.difficultyBand === 'media'), rng),
    dificil: shuffleWithRng(pool.filter((q) => q.difficultyBand === 'dificil'), rng),
  };

  const chosen: UnifiedQuestion[] = [];
  const usedIds = new Set<string>();

  const takeFrom = (list: UnifiedQuestion[], n: number) => {
    for (const q of list) {
      if (chosen.length >= targetCount || n <= 0) break;
      if (!usedIds.has(q.id)) {
        chosen.push(q);
        usedIds.add(q.id);
        n--;
      }
    }
  };

  takeFrom(byBand.facil, easyTarget);
  takeFrom(byBand.media, mediumTarget);
  takeFrom(byBand.dificil, hardTarget);

  if (chosen.length < targetCount) {
    takeFrom(shuffleWithRng(pool, rng), targetCount - chosen.length);
  }
  if (chosen.length < targetCount) {
    takeFrom(shuffleWithRng(allQuestions, rng), targetCount - chosen.length);
  }

  return shuffleWithRng(chosen, rng);
}

export interface NextMissionRecommendation {
  kind: 'review_due' | 'strengthen_module' | 'continue_track';
  title: string;
  subtitle: string;
  reason: string;
  actionLabel: string;
  targetView: 'caderno' | 'estudio';
  moduleId?: string;
  source?: 'm1' | 'm2';
  dueCount?: number;
}

export function computeNextMission(
  modules: UnifiedModule[],
  allQuestions: UnifiedQuestion[],
  attemptsMap: Record<string, StoredAttempt>,
  errorNotebook: StoredErrorEntry[],
  todayIso: string,
): NextMissionRecommendation {
  const dueEntries = errorNotebook.filter((e) => isReviewDue(e, todayIso));
  if (dueEntries.length >= 3) {
    return {
      kind: 'review_due',
      title: `Revisar ${dueEntries.length} erros vencidos hoje`,
      subtitle: 'Caderno de Erros · Revisão Espaçada',
      reason: 'Refazer erros no intervalo exato consolida a memória de longo prazo e evita repetir falhas na TRI.',
      actionLabel: 'Iniciar revisão de hoje',
      targetView: 'caderno',
      dueCount: dueEntries.length,
    };
  }

  // Compute accuracy per module prioritized by Phase 1 -> 4
  const sortedModules = [...modules].sort((a, b) => a.order - b.order);

  // Check if any started Phase 1/2/3 module has < 75% accuracy with >= 3 attempts
  let weakest: { mod: UnifiedModule; acc: number; solved: number } | null = null;
  for (const mod of sortedModules) {
    const modQs = allQuestions.filter((q) => q.moduleId === mod.id);
    const modAttempts = modQs.map((q) => attemptsMap[q.id]).filter(Boolean);
    if (modAttempts.length >= 3) {
      const acc = modAttempts.filter((a) => a.isCorrect).length / modAttempts.length;
      if (acc < 0.75 && (!weakest || mod.phase < weakest.mod.phase || acc < weakest.acc)) {
        weakest = { mod, acc, solved: modAttempts.length };
      }
    }
  }

  if (weakest) {
    const pct = Math.round(weakest.acc * 100);
    return {
      kind: 'strengthen_module',
      title: `Reforçar ${weakest.mod.title}`,
      subtitle: `${weakest.mod.phaseName} · ${pct}% de acerto atual`,
      reason: `${weakest.mod.triPriorityNote} Vale alternar com o Modo Livro Proibido para eliminar a lacuna de base.`,
      actionLabel: 'Abrir módulo no Estúdio',
      targetView: 'estudio',
      moduleId: weakest.mod.id,
      source: 'm1',
    };
  }

  // Otherwise recommend the first module in track order with incomplete Material 1 or low Material 2 progress
  for (const mod of sortedModules) {
    const m1Qs = allQuestions.filter((q) => q.moduleId === mod.id && q.source === 'm1');
    const m1Solved = m1Qs.filter((q) => Boolean(attemptsMap[q.id])).length;
    if (m1Qs.length > 0 && m1Solved < m1Qs.length) {
      return {
        kind: 'continue_track',
        title: `${mod.order}. ${mod.title}`,
        subtitle: `${mod.phaseName} · Material 1 (Habilidades & TRI)`,
        reason: mod.triPriorityNote,
        actionLabel: m1Solved === 0 ? 'Começar este módulo' : 'Continuar bloco TRI',
        targetView: 'estudio',
        moduleId: mod.id,
        source: 'm1',
      };
    }

    const m2Qs = allQuestions.filter((q) => q.moduleId === mod.id && q.source === 'm2');
    const m2Solved = m2Qs.filter((q) => Boolean(attemptsMap[q.id])).length;
    if (m2Solved < m2Qs.length) {
      return {
        kind: 'continue_track',
        title: `${mod.order}. ${mod.title}`,
        subtitle: `${mod.phaseName} · Material 2 (${m2Solved}/${m2Qs.length} resolvidas)`,
        reason: 'Habilidades dominadas — agora consolide velocidade e resistência na bateria oficial de questões por assunto.',
        actionLabel: 'Continuar bateria ENEM',
        targetView: 'estudio',
        moduleId: mod.id,
        source: 'm2',
      };
    }
  }

  return {
    kind: 'continue_track',
    title: 'Manter ritmo com Simulado Completo',
    subtitle: 'Todas as 706 questões oficiais já foram percorridas',
    reason: 'Excelente consistência! Mantenha simulados cronometrados de 45 questões para segurar o ritmo de 45/45.',
    actionLabel: 'Abrir Estúdio',
    targetView: 'estudio',
    moduleId: sortedModules[0]?.id,
    source: 'm1',
  };
}

export interface DashboardMetrics {
  totalQuestions: number;
  solvedCount: number;
  correctCount: number;
  overallAccuracyPct: number;
  dueReviewsCount: number;
  activeErrorsCount: number;
  masteredErrorsCount: number;
  mockExamsCount: number;
  bestTriEstimate: number | null;
  bandStats: Record<DifficultyBand, { solved: number; correct: number; total: number; pct: number }>;
  projectedEnemCorrect: number; // out of 45
}

export function computeDashboardMetrics(
  allQuestions: UnifiedQuestion[],
  attemptsMap: Record<string, StoredAttempt>,
  errorNotebook: StoredErrorEntry[],
  mockExams: StoredMockExam[],
  todayIso: string,
): DashboardMetrics {
  const bandStats: Record<
    DifficultyBand,
    { solved: number; correct: number; total: number; pct: number }
  > = {
    facil: { solved: 0, correct: 0, total: 0, pct: 0 },
    media: { solved: 0, correct: 0, total: 0, pct: 0 },
    dificil: { solved: 0, correct: 0, total: 0, pct: 0 },
  };

  let solvedCount = 0;
  let correctCount = 0;

  for (const q of allQuestions) {
    bandStats[q.difficultyBand].total += 1;
    const att = attemptsMap[q.id];
    if (att) {
      solvedCount += 1;
      bandStats[q.difficultyBand].solved += 1;
      if (att.isCorrect) {
        correctCount += 1;
        bandStats[q.difficultyBand].correct += 1;
      }
    }
  }

  for (const band of ['facil', 'media', 'dificil'] as DifficultyBand[]) {
    const b = bandStats[band];
    b.pct = b.solved > 0 ? Math.round((b.correct / b.solved) * 100) : 0;
  }

  const overallAccuracyPct = solvedCount > 0 ? Math.round((correctCount / solvedCount) * 100) : 0;
  const dueReviewsCount = errorNotebook.filter((e) => isReviewDue(e, todayIso)).length;
  const activeErrorsCount = errorNotebook.filter((e) => e.status === 'active').length;
  const masteredErrorsCount = errorNotebook.filter((e) => e.status === 'mastered').length;
  const bestTriEstimate =
    mockExams.length > 0 ? Math.max(...mockExams.map((m) => m.estimatedTri)) : null;

  const projectedEnemCorrect =
    solvedCount > 0 ? Math.round((overallAccuracyPct / 100) * 45) : 0;

  return {
    totalQuestions: allQuestions.length,
    solvedCount,
    correctCount,
    overallAccuracyPct,
    dueReviewsCount,
    activeErrorsCount,
    masteredErrorsCount,
    mockExamsCount: mockExams.length,
    bestTriEstimate,
    bandStats,
    projectedEnemCorrect,
  };
}

export function updateStudyStreak(
  currentStreak: number,
  lastStudyDate: string,
  todayIso: string,
): { streakDays: number; lastStudyDate: string } {
  if (!lastStudyDate) {
    return { streakDays: 1, lastStudyDate: todayIso };
  }
  if (lastStudyDate === todayIso) {
    return { streakDays: Math.max(1, currentStreak), lastStudyDate: todayIso };
  }
  const yesterdayIso = addDaysToIsoDate(todayIso, -1);
  if (lastStudyDate === yesterdayIso) {
    return { streakDays: currentStreak + 1, lastStudyDate: todayIso };
  }
  return { streakDays: 1, lastStudyDate: todayIso };
}
