import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_ENEM_QUESTIONS,
  CALCULUS_MODULES,
  COMPETENCIAS,
  HABILIDADES,
  PDF_ASSETS,
  PRECALC_TOPICS,
  UNIFIED_MODULES,
} from '../data/curriculum';
import {
  computeDashboardMetrics,
  computeNextMission,
  computeSpacedRepetitionNext,
  computeTriCoherenceReport,
  generateMockExamQuestions,
  updateStudyStreak,
  type StoredAttempt,
  type StoredErrorEntry,
} from './studyEngine';

test('catalog integrity: 706 real ENEM questions, 30 Habilidades, 15 Modules, valid PDF pages', () => {
  const m1 = ALL_ENEM_QUESTIONS.filter((q) => q.source === 'm1');
  const m2 = ALL_ENEM_QUESTIONS.filter((q) => q.source === 'm2');

  assert.equal(m1.length, 95);
  assert.equal(m2.length, 611);
  assert.equal(ALL_ENEM_QUESTIONS.length, 706);
  assert.equal(COMPETENCIAS.length, 7);
  assert.equal(HABILIDADES.length, 30);
  assert.equal(UNIFIED_MODULES.length, 15);
  assert.equal(CALCULUS_MODULES.length, 4);

  const validAnswers = new Set(['A', 'B', 'C', 'D', 'E']);
  for (const q of ALL_ENEM_QUESTIONS) {
    assert.ok(validAnswers.has(q.answer), `Invalid answer on ${q.id}`);
    const maxPage = PDF_ASSETS[q.source].totalPages;
    assert.ok(q.pdfPage >= 1 && q.pdfPage <= maxPage, `Page out of bounds on ${q.id}: ${q.pdfPage}`);
  }

  for (const pc of PRECALC_TOPICS) {
    assert.ok(pc.m3StartPage >= 1 && pc.m3EndPage <= PDF_ASSETS.m3.totalPages);
    assert.ok(pc.m4StartPage >= 1 && pc.m4EndPage <= PDF_ASSETS.m4.totalPages);
  }
});

test('spaced repetition advances 1d -> 3d -> 7d -> 15d -> 30d -> mastered and resets on error', () => {
  const today = '2026-12-19';
  const s1 = computeSpacedRepetitionNext(0, 'acertou_seguro', today);
  assert.equal(s1.nextStage, 1);
  assert.equal(s1.intervalDays, 3);
  assert.equal(s1.nextReviewAt, '2026-12-22');
  assert.equal(s1.status, 'active');

  const s4 = computeSpacedRepetitionNext(4, 'acertou_seguro', today);
  assert.equal(s4.nextStage, 5);
  assert.equal(s4.status, 'mastered');

  const reset = computeSpacedRepetitionNext(3, 'errou', today);
  assert.equal(reset.nextStage, 0);
  assert.equal(reset.intervalDays, 1);
  assert.equal(reset.nextReviewAt, '2026-12-20');
  assert.equal(reset.status, 'active');
});

test('TRI coherence report rewards solid easy/medium base and penalizes incoherence', () => {
  const easyQs = ALL_ENEM_QUESTIONS.filter((q) => q.difficultyBand === 'facil').slice(0, 5);
  const hardQs = ALL_ENEM_QUESTIONS.filter((q) => q.difficultyBand === 'dificil').slice(0, 5);
  const sample = [...easyQs, ...hardQs];

  const coherentAnswers: Record<string, 'A' | 'B' | 'C' | 'D' | 'E'> = {};
  for (const q of easyQs) coherentAnswers[q.id] = q.answer;
  for (const q of hardQs) coherentAnswers[q.id] = q.answer === 'A' ? 'B' : 'A';

  const incoherentAnswers: Record<string, 'A' | 'B' | 'C' | 'D' | 'E'> = {};
  for (const q of easyQs) incoherentAnswers[q.id] = q.answer === 'A' ? 'B' : 'A';
  for (const q of hardQs) incoherentAnswers[q.id] = q.answer;

  const coherentReport = computeTriCoherenceReport(sample, coherentAnswers, 1800);
  const incoherentReport = computeTriCoherenceReport(sample, incoherentAnswers, 1800);

  assert.equal(coherentReport.correctCount, 5);
  assert.equal(incoherentReport.correctCount, 5);
  assert.equal(coherentReport.coherenceStatus, 'alta');
  assert.equal(incoherentReport.coherenceStatus, 'atencao');
  assert.ok(
    coherentReport.estimatedTri > incoherentReport.estimatedTri,
    `Expected coherent TRI (${coherentReport.estimatedTri}) > incoherent TRI (${incoherentReport.estimatedTri})`,
  );
});

test('mock exam generator returns exact unique counts for rapido, meio and completo', () => {
  const phaseById = Object.fromEntries(UNIFIED_MODULES.map((m) => [m.id, m.phase]));
  for (const [mode, expected] of [
    ['rapido', 15],
    ['meio', 22],
    ['completo', 45],
  ] as const) {
    const qs = generateMockExamQuestions(mode, ALL_ENEM_QUESTIONS, {}, {
      modulePhaseById: phaseById,
      seed: 42,
    });
    assert.equal(qs.length, expected);
    assert.equal(new Set(qs.map((q) => q.id)).size, expected);
  }
});

test('next mission prioritizes due reviews >= 3, then weakest module, then track order', () => {
  const today = '2026-12-19';
  const freshMission = computeNextMission(UNIFIED_MODULES, ALL_ENEM_QUESTIONS, {}, [], today);
  assert.equal(freshMission.kind, 'continue_track');
  assert.equal(freshMission.moduleId, 'razao-proporcao');

  const dueErrors: StoredErrorEntry[] = [1, 2, 3].map((i) => ({
    questionId: `m1-0${i}`,
    source: 'm1',
    moduleId: 'razao-proporcao',
    pdfPage: 14,
    habilidade: 1,
    reason: 'interpretacao',
    note: 'Revisar',
    reviewStage: 0,
    reviewCount: 0,
    nextReviewAt: '2026-12-18',
    status: 'active',
    updatedAtIso: today,
  }));
  const reviewMission = computeNextMission(
    UNIFIED_MODULES,
    ALL_ENEM_QUESTIONS,
    {},
    dueErrors,
    today,
  );
  assert.equal(reviewMission.kind, 'review_due');
  assert.equal(reviewMission.dueCount, 3);
});

test('dashboard metrics and streak progression compute accurately', () => {
  const q1 = ALL_ENEM_QUESTIONS[0];
  const attempts: Record<string, StoredAttempt> = {
    [q1.id]: {
      questionId: q1.id,
      source: q1.source,
      moduleId: q1.moduleId,
      habilidade: q1.habilidade,
      selectedOption: q1.answer,
      correctOption: q1.answer,
      isCorrect: true,
      tri: q1.tri,
      timeSpentSec: 95,
      isDoubt: false,
      updatedAtIso: '2026-12-19T12:00:00Z',
    },
  };
  const metrics = computeDashboardMetrics(ALL_ENEM_QUESTIONS, attempts, [], [], '2026-12-19');
  assert.equal(metrics.solvedCount, 1);
  assert.equal(metrics.correctCount, 1);
  assert.equal(metrics.overallAccuracyPct, 100);
  assert.equal(metrics.projectedEnemCorrect, 45);

  const s1 = updateStudyStreak(3, '2026-12-18', '2026-12-19');
  assert.equal(s1.streakDays, 4);
  const sSame = updateStudyStreak(4, '2026-12-19', '2026-12-19');
  assert.equal(sSame.streakDays, 4);
  const sBreak = updateStudyStreak(4, '2026-12-15', '2026-12-19');
  assert.equal(sBreak.streakDays, 1);
});
