import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Clock, Flame, RotateCcw, Target } from 'lucide-react';
import {
  DIFFICULTY_LABELS,
  MODULE_BY_ID,
  PDF_ASSETS,
  type DifficultyBand,
  type MaterialKey,
} from '../data/curriculum';
import {
  MOCK_EXAM_CONFIG,
  type DashboardMetrics,
  type NextMissionRecommendation,
  type StoredMockExam,
} from '../domain/studyEngine';
import type { UserStudyProfile } from '../services/studyStore';

interface DashboardViewProps {
  profile: UserStudyProfile;
  metrics: DashboardMetrics;
  mission: NextMissionRecommendation;
  mockExams: StoredMockExam[];
  onStartMission: (mission: NextMissionRecommendation) => void;
  onContinueLastPoint: () => void;
  onOpenMaterial: (material: MaterialKey) => void;
  onOpenMockExams: () => void;
  onOpenTrack: () => void;
  onOpenErrors: () => void;
  onUpdateGoal: (targetScore: number, targetCorrect: number, displayName: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  metrics,
  mission,
  mockExams,
  onStartMission,
  onContinueLastPoint,
  onOpenMaterial,
  onOpenMockExams,
  onOpenTrack,
  onOpenErrors,
  onUpdateGoal,
}) => {
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalScore, setGoalScore] = useState(String(profile.targetScore));
  const [goalCorrect, setGoalCorrect] = useState(String(profile.targetCorrect));
  const [goalName, setGoalName] = useState(profile.displayName);

  const lastModule = MODULE_BY_ID.get(profile.lastModuleId);
  const lastAsset = PDF_ASSETS[profile.lastMaterial as MaterialKey] ?? PDF_ASSETS.m1;
  const progressPct = Math.round((metrics.solvedCount / Math.max(1, metrics.totalQuestions)) * 100);

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedScore = Math.max(450, Math.min(1000, parseInt(goalScore, 10) || 920));
    const parsedCorrect = Math.max(1, Math.min(45, parseInt(goalCorrect, 10) || 45));
    onUpdateGoal(parsedScore, parsedCorrect, goalName.trim() || 'Estudante ENEM');
    setEditingGoal(false);
  };

  return (
    <div className="space-y-8">
      {/* Editorial Hero + Single Dominant Focal Anchor */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-[#5B606E] dark:text-[#94A0B4]">
              Meta única · Matemática ENEM · 4 materiais integrados
            </p>
            <h1 className="text-3xl sm:text-4xl font-display font-semibold tracking-tight text-[#17191F] dark:text-[#ECEFF4]">
              Rumo aos {profile.targetCorrect}/45 e {profile.targetScore}+ na TRI
            </h1>
            <p className="text-sm sm:text-[15px] text-[#5B606E] dark:text-[#94A0B4] leading-relaxed max-w-2xl">
              Seus quatro PDFs trabalham juntos em um ciclo único: entenda a habilidade oficial, elimine lacunas no Modo Livro Proibido, valide na TRI e feche o tema nas 611 questões por assunto.
            </p>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#E4E2DA] dark:border-[#262D3B]">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-[#5B606E] dark:text-[#94A0B4]">
              <span>Progresso total no banco oficial (Materiais 1 + 2)</span>
              <span className="font-mono font-semibold text-[#17191F] dark:text-[#ECEFF4] tabular-nums whitespace-nowrap shrink-0">
                {metrics.solvedCount} / {metrics.totalQuestions} questões ({progressPct}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#EFECE3] dark:bg-[#232A38] overflow-hidden">
              <div
                className="h-full bg-[#1D4ED8] dark:bg-[#60A5FA] transition-all duration-300"
                style={{ width: `${Math.max(progressPct, metrics.solvedCount > 0 ? 2 : 0)}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="text-xs text-[#5B606E] dark:text-[#94A0B4]">
                Último ponto: <strong className="text-[#17191F] dark:text-[#ECEFF4] font-semibold">{lastModule?.title || 'Razão e Proporção'}</strong> · {lastAsset.shortTitle} · p. {profile.lastPdfPage}
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditingGoal((v) => !v)}
                  className="text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4] underline underline-offset-4 whitespace-nowrap"
                >
                  {editingGoal ? 'Cancelar edição' : 'Ajustar meta'}
                </button>
                <button
                  type="button"
                  onClick={onContinueLastPoint}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline underline-offset-4 whitespace-nowrap"
                >
                  Retomar leitura
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {editingGoal && (
              <form
                onSubmit={handleSaveGoal}
                className="mt-3 pt-4 border-t border-[#E4E2DA] dark:border-[#262D3B] grid grid-cols-1 sm:grid-cols-3 gap-3"
              >
                <div>
                  <label htmlFor="goal-name" className="block text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] mb-1">
                    Seu nome
                  </label>
                  <input
                    id="goal-name"
                    type="text"
                    maxLength={80}
                    value={goalName}
                    onChange={(e) => setGoalName(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] bg-[#FAF9F5] dark:bg-[#0E1117] text-[#17191F] dark:text-[#ECEFF4]"
                  />
                </div>
                <div>
                  <label htmlFor="goal-correct" className="block text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] mb-1">
                    Meta de acertos (de 45)
                  </label>
                  <input
                    id="goal-correct"
                    type="number"
                    min={1}
                    max={45}
                    value={goalCorrect}
                    onChange={(e) => setGoalCorrect(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm font-mono tabular-nums rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] bg-[#FAF9F5] dark:bg-[#0E1117] text-[#17191F] dark:text-[#ECEFF4]"
                  />
                </div>
                <div>
                  <label htmlFor="goal-score" className="block text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] mb-1">
                    Meta TRI (450–1000)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="goal-score"
                      type="number"
                      min={450}
                      max={1000}
                      value={goalScore}
                      onChange={(e) => setGoalScore(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm font-mono tabular-nums rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] bg-[#FAF9F5] dark:bg-[#0E1117] text-[#17191F] dark:text-[#ECEFF4]"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg whitespace-nowrap"
                    >
                      Salvar
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Dominant Next Mission Card */}
        <div className="lg:col-span-5 bg-white dark:bg-[#161B24] border border-[#1D4ED8]/35 dark:border-[#60A5FA]/35 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6 notebook-paper">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD]">
              <Target className="w-4 h-4 shrink-0" />
              <span>Próxima missão recomendada</span>
            </div>
            <h2 className="text-2xl font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
              {mission.title}
            </h2>
            <p className="text-xs font-medium text-[#5B606E] dark:text-[#94A0B4]">
              {mission.subtitle}
            </p>
            <p className="text-sm text-[#17191F]/85 dark:text-[#ECEFF4]/85 leading-relaxed">
              {mission.reason}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onStartMission(mission)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] rounded-lg transition-colors whitespace-nowrap"
            >
              {mission.actionLabel}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenTrack}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#17191F] dark:text-[#ECEFF4] bg-white/90 dark:bg-[#0E1117]/80 border border-[#E4E2DA] dark:border-[#262D3B] hover:bg-[#FAF9F5] dark:hover:bg-[#1E2532] rounded-lg transition-colors whitespace-nowrap"
            >
              Ver trilha completa
            </button>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#5B606E] dark:text-[#94A0B4]">
            <span>Precisão geral</span>
            <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
          </div>
          <p className="text-2xl font-mono font-semibold text-[#17191F] dark:text-[#ECEFF4] tabular-nums">
            {metrics.solvedCount > 0 ? `${metrics.overallAccuracyPct}%` : '—'}
          </p>
          <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
            {metrics.correctCount} acertos de {metrics.solvedCount} · proj. {metrics.projectedEnemCorrect}/45
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenErrors}
          className="text-left bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] hover:border-[#1D4ED8]/50 dark:hover:border-[#60A5FA]/50 rounded-xl p-5 space-y-1.5 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#5B606E] dark:text-[#94A0B4]">
            <span>Revisões hoje</span>
            <RotateCcw className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24]" />
          </div>
          <p className="text-2xl font-mono font-semibold text-[#17191F] dark:text-[#ECEFF4] tabular-nums">
            {metrics.dueReviewsCount}
          </p>
          <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
            {metrics.activeErrorsCount} {metrics.activeErrorsCount === 1 ? 'ativo' : 'ativos'} ·{' '}
            {metrics.masteredErrorsCount}{' '}
            {metrics.masteredErrorsCount === 1 ? 'dominado' : 'dominados'}
          </p>
        </button>

        <button
          type="button"
          onClick={onOpenMockExams}
          className="text-left bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] hover:border-[#1D4ED8]/50 dark:hover:border-[#60A5FA]/50 rounded-xl p-5 space-y-1.5 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#5B606E] dark:text-[#94A0B4]">
            <span>Melhor TRI em simulado</span>
            <Clock className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
          </div>
          <p className="text-2xl font-mono font-semibold text-[#17191F] dark:text-[#ECEFF4] tabular-nums">
            {metrics.bestTriEstimate ?? '—'}
          </p>
          <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
            {metrics.mockExamsCount} {metrics.mockExamsCount === 1 ? 'simulado concluído' : 'simulados concluídos'}
          </p>
        </button>

        <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#5B606E] dark:text-[#94A0B4]">
            <span>Constância de estudo</span>
            <Flame className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24]" />
          </div>
          <p className="text-2xl font-mono font-semibold text-[#17191F] dark:text-[#ECEFF4] tabular-nums">
            {profile.streakDays} {profile.streakDays === 1 ? 'dia' : 'dias'}
          </p>
          <p className="text-xs text-[#5B606E] dark:text-[#94A0B4]">
            {profile.lastStudyDate ? `Última sessão em ${profile.lastStudyDate}` : 'Resolva a 1ª questão hoje'}
          </p>
        </div>
      </section>

      {/* Two-Column Analytical Section: TRI Stability + Recent Simulados */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
              Raio-X de Coerência TRI por Faixa de Dificuldade
            </h2>
            <p className="text-xs text-[#5B606E] dark:text-[#94A0B4]">
              Para passar dos 900 pontos no ENEM, sua precisão nas fáceis precisa estar acima de 90% antes de disputar as difíceis.
            </p>
          </div>

          <div className="space-y-4">
            {(['facil', 'media', 'dificil'] as DifficultyBand[]).map((band) => {
              const stat = metrics.bandStats[band];
              const barColor =
                band === 'facil'
                  ? 'bg-[#059669] dark:bg-[#34D399]'
                  : band === 'media'
                    ? 'bg-[#1D4ED8] dark:bg-[#60A5FA]'
                    : 'bg-[#D97706] dark:bg-[#FBBF24]';
              return (
                <div key={band} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#17191F] dark:text-[#ECEFF4]">
                      {DIFFICULTY_LABELS[band]}
                    </span>
                    <span className="font-mono text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
                      {stat.solved > 0
                        ? `${stat.pct}% acerto (${stat.correct}/${stat.solved} resolvidas de ${stat.total})`
                        : `0 / ${stat.total} resolvidas`}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EFECE3] dark:bg-[#232A38] overflow-hidden">
                    <div
                      className={`h-full ${barColor} transition-all duration-300`}
                      style={{ width: `${stat.solved > 0 ? Math.max(stat.pct, 3) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#E4E2DA] dark:border-[#262D3B] grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#5B606E] dark:text-[#94A0B4]">
            {(Object.keys(PDF_ASSETS) as MaterialKey[]).map((key) => {
              const item = PDF_ASSETS[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onOpenMaterial(key)}
                  className="text-left p-2.5 -mx-1 rounded-lg hover:bg-[#FAF9F5] dark:hover:bg-[#1A202C] transition-colors space-y-0.5 group"
                >
                  <p className="font-semibold text-[#17191F] dark:text-[#ECEFF4] group-hover:text-[#1D4ED8] dark:group-hover:text-[#93C5FD] flex items-center justify-between gap-2">
                    <span className="truncate">{item.shortTitle}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 shrink-0" />
                  </p>
                  <p className="leading-relaxed">
                    {item.totalPages} págs. · {item.roleInMethod}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                Histórico de Simulados
              </h2>
              <button
                type="button"
                onClick={onOpenMockExams}
                className="text-xs font-semibold text-[#1D4ED8] dark:text-[#93C5FD] hover:underline underline-offset-4 whitespace-nowrap"
              >
                Novo simulado
              </button>
            </div>

            {mockExams.length === 0 ? (
              <div className="py-8 text-center space-y-3 border border-dashed border-[#E4E2DA] dark:border-[#262D3B] rounded-lg px-4">
                <BookOpen className="w-6 h-6 mx-auto text-[#5B606E] dark:text-[#94A0B4]" />
                <p className="text-sm font-medium text-[#17191F] dark:text-[#ECEFF4]">
                  Nenhum simulado cronometrado ainda
                </p>
                <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] leading-relaxed">
                  Comece por um Mini-Simulado de 15 questões (45 min) para medir seu tempo médio e sua coerência TRI atual.
                </p>
                <button
                  type="button"
                  onClick={onOpenMockExams}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap"
                >
                  Configurar 1º simulado
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#E4E2DA] dark:divide-[#262D3B]">
                {mockExams.slice(0, 5).map((run) => {
                  const cfg = MOCK_EXAM_CONFIG[run.mode];
                  const coherenceLabel =
                    run.coherenceStatus === 'alta'
                      ? 'Coerência Alta'
                      : run.coherenceStatus === 'media'
                        ? 'Coerência Média'
                        : 'Atenção TRI';
                  const coherenceColor =
                    run.coherenceStatus === 'alta'
                      ? 'text-[#059669] dark:text-[#34D399]'
                      : run.coherenceStatus === 'media'
                        ? 'text-[#D97706] dark:text-[#FBBF24]'
                        : 'text-[#DC2626] dark:text-[#F87171]';
                  return (
                    <div key={run.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#17191F] dark:text-[#ECEFF4] truncate">
                          {cfg.label}
                        </p>
                        <p className="text-xs text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
                          {run.correctCount}/{run.totalQuestions} acertos · {Math.round(run.durationSec / 60)} min ·{' '}
                          <span className={`font-medium ${coherenceColor}`}>{coherenceLabel}</span>
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-base font-mono font-semibold text-[#17191F] dark:text-[#ECEFF4] tabular-nums">
                          {run.estimatedTri}
                        </p>
                        <p className="text-[11px] text-[#5B606E] dark:text-[#94A0B4]">TRI est.</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
