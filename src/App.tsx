import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  Cloud,
  CloudOff,
  Compass,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  RotateCcw,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import {
  ALL_ENEM_QUESTIONS,
  UNIFIED_MODULES,
  type ErrorReason,
  type HabilidadeInfo,
  type MaterialKey,
  type UnifiedQuestion,
} from './data/curriculum';
import type { AnswerOption } from './data/generatedQuestions';
import {
  addDaysToIsoDate,
  computeDashboardMetrics,
  computeNextMission,
  computeSpacedRepetitionNext,
  formatIsoDate,
  updateStudyStreak,
  type NextMissionRecommendation,
  type StoredAttempt,
  type StoredCalculusProgress,
  type StoredErrorEntry,
  type StoredMockExam,
} from './domain/studyEngine';
import { auth, signInWithGoogle, signOutAccount } from './services/firebase';
import {
  deleteErrorEntryFromCloud,
  loadCloudStudyData,
  loadLocalSnapshot,
  saveLocalSnapshot,
  syncAttemptToCloud,
  syncCalculusProgressToCloud,
  syncErrorEntryToCloud,
  syncGoalToCloud,
  syncMockExamToCloud,
  syncProgressPointerToCloud,
  syncThemeToCloud,
  type LocalStudySnapshot,
} from './services/studyStore';
import { DashboardView } from './components/DashboardView';
import { TrackView } from './components/TrackView';
import { StudyStudioView, type StudioMode } from './components/StudyStudioView';
import { MockExamView } from './components/MockExamView';
import { HabilidadesView } from './components/HabilidadesView';
import { ErrorNotebookView } from './components/ErrorNotebookView';
import { CalculusView } from './components/CalculusView';

type AppView =
  | 'painel'
  | 'trilha'
  | 'estudio'
  | 'simulados'
  | 'habilidades'
  | 'caderno'
  | 'calculo';

const VIEW_LABELS: Record<AppView, string> = {
  painel: 'Painel · Meta Única',
  trilha: 'Trilha Unificada (4 PDFs)',
  estudio: 'Estúdio de PDFs',
  simulados: 'Simulados Cronometrados',
  habilidades: 'Guia das 30 Habilidades',
  caderno: 'Caderno de Erros',
  calculo: 'Cálculo Universitário (Opcional)',
};

const SHORT_VIEW_LABELS: Record<AppView, string> = {
  painel: 'Painel',
  trilha: 'Trilha Unificada',
  estudio: 'Estúdio de PDFs',
  simulados: 'Simulados',
  habilidades: '30 Habilidades',
  caderno: 'Caderno de Erros',
  calculo: 'Cálculo',
};

function parseHashView(): AppView {
  if (typeof window === 'undefined') return 'painel';
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0] as AppView;
  return raw in VIEW_LABELS ? raw : 'painel';
}

export default function App() {
  const [state, setState] = useState<LocalStudySnapshot>(() => loadLocalSnapshot());
  const [activeView, setActiveView] = useState<AppView>(() => parseHashView());
  const [viewHistory, setViewHistory] = useState<AppView[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Studio navigation params
  const [studioModuleId, setStudioModuleId] = useState<string>(
    () => state.profile.lastModuleId || 'razao-proporcao',
  );
  const [studioMode, setStudioMode] = useState<StudioMode>('m1');
  const [studioQuestionId, setStudioQuestionId] = useState<string | null>(null);
  const [studioPreCalcId, setStudioPreCalcId] = useState<string | null>(null);
  const [studioPdfPageOverride, setStudioPdfPageOverride] = useState<number | null>(null);
  const [studioNavNonce, setStudioNavNonce] = useState<number>(0);

  // Firebase Auth & Sync state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [cloudSyncing, setCloudSyncing] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  // Track which doc IDs already exist in cloud so we choose create vs update cleanly
  const cloudAttemptIdsRef = useRef<Set<string>>(new Set());
  const cloudErrorIdsRef = useRef<Set<string>>(new Set());
  const cloudCalcIdsRef = useRef<Set<string>>(new Set());
  const pointerTimeoutRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3400);
  }, []);

  // Sync HTML .dark class and localStorage whenever state changes
  useEffect(() => {
    const root = document.documentElement;
    if (state.profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveLocalSnapshot(state);
  }, [state]);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        cloudAttemptIdsRef.current.clear();
        cloudErrorIdsRef.current.clear();
        cloudCalcIdsRef.current.clear();
        return;
      }

      setCloudSyncing(true);
      try {
        const localCurrent = loadLocalSnapshot();
        const cloudData = await loadCloudStudyData(
          nextUser.uid,
          localCurrent,
          nextUser.displayName,
        );

        cloudAttemptIdsRef.current = new Set(Object.keys(cloudData.attempts));
        cloudErrorIdsRef.current = new Set(Object.keys(cloudData.errorNotebook));
        cloudCalcIdsRef.current = new Set(Object.keys(cloudData.calculusProgress));

        // Merge local-only records into cloud seamlessly on first login
        const mergedAttempts = { ...localCurrent.attempts, ...cloudData.attempts };
        const mergedErrors = { ...localCurrent.errorNotebook, ...cloudData.errorNotebook };
        const mergedCalc = { ...localCurrent.calculusProgress, ...cloudData.calculusProgress };
        const cloudMockIds = new Set(cloudData.mockExams.map((m) => m.id));
        const localOnlyMocks = localCurrent.mockExams.filter((m) => !cloudMockIds.has(m.id));
        const mergedMocks = [...cloudData.mockExams, ...localOnlyMocks].sort((a, b) =>
          b.createdAtIso.localeCompare(a.createdAtIso),
        );

        setState({
          profile: cloudData.profile,
          attempts: mergedAttempts,
          errorNotebook: mergedErrors,
          mockExams: mergedMocks,
          calculusProgress: mergedCalc,
        });

        // Push any local-only attempts/errors created before sign-in
        const pushPromises: Promise<void>[] = [];
        for (const [qid, att] of Object.entries(localCurrent.attempts)) {
          if (!cloudAttemptIdsRef.current.has(qid)) {
            cloudAttemptIdsRef.current.add(qid);
            pushPromises.push(syncAttemptToCloud(nextUser.uid, att, false));
          }
        }
        for (const [qid, err] of Object.entries(localCurrent.errorNotebook)) {
          if (!cloudErrorIdsRef.current.has(qid)) {
            cloudErrorIdsRef.current.add(qid);
            pushPromises.push(syncErrorEntryToCloud(nextUser.uid, err, 'create'));
          }
        }
        for (const [tid, cp] of Object.entries(localCurrent.calculusProgress)) {
          if (!cloudCalcIdsRef.current.has(tid)) {
            cloudCalcIdsRef.current.add(tid);
            pushPromises.push(syncCalculusProgressToCloud(nextUser.uid, cp, false));
          }
        }
        for (const run of localOnlyMocks.slice(0, 10)) {
          pushPromises.push(syncMockExamToCloud(nextUser.uid, run));
        }
        if (pushPromises.length > 0) {
          await Promise.allSettled(pushPromises);
        }

        showToast('Progresso sincronizado com sua conta Google.');
      } catch (err) {
        console.error('Erro ao sincronizar com Firestore:', err);
        showToast('Modo local ativo — não foi possível concluir a sincronização agora.');
      } finally {
        setCloudSyncing(false);
      }
    });
    return () => unsub();
  }, [showToast]);

  const todayIso = useMemo(() => formatIsoDate(new Date()), []);
  const errorEntriesList = useMemo(
    () => Object.values(state.errorNotebook),
    [state.errorNotebook],
  );

  const metrics = useMemo(
    () =>
      computeDashboardMetrics(
        ALL_ENEM_QUESTIONS,
        state.attempts,
        errorEntriesList,
        state.mockExams,
        todayIso,
      ),
    [state.attempts, errorEntriesList, state.mockExams, todayIso],
  );

  const mission = useMemo(
    () =>
      computeNextMission(
        UNIFIED_MODULES,
        ALL_ENEM_QUESTIONS,
        state.attempts,
        errorEntriesList,
        todayIso,
      ),
    [state.attempts, errorEntriesList, todayIso],
  );

  // Actions
  const handleToggleTheme = () => {
    const nextTheme = state.profile.theme === 'dark' ? 'light' : 'dark';
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, theme: nextTheme },
    }));
    if (user) {
      void syncThemeToCloud(user.uid, nextTheme).catch(() => {});
    }
  };

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('unauthorized-domain')) {
        showToast(
          'Adicione seu domínio github.io em Firebase Console → Authentication → Settings → Authorized domains para ativar o login na nuvem.',
        );
      } else if (!msg.includes('popup-closed-by-user')) {
        showToast('Não foi possível abrir o login Google. Verifique se popups estão permitidos.');
      }
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutAccount();
      showToast('Conta desconectada. Seu progresso segue salvo neste navegador.');
    } catch {
      showToast('Não foi possível sair da conta agora.');
    }
  };

  const handleUpdateGoal = (targetScore: number, targetCorrect: number, displayName: string) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, targetScore, targetCorrect, displayName },
    }));
    if (user) {
      void syncGoalToCloud(user.uid, targetScore, targetCorrect, displayName).catch(() => {});
    }
    showToast('Meta de estudo atualizada.');
  };

  const handlePointerChange = useCallback(
    (moduleId: string, material: MaterialKey, pdfPage: number) => {
      setState((prev) => {
        if (
          prev.profile.lastModuleId === moduleId &&
          prev.profile.lastMaterial === material &&
          prev.profile.lastPdfPage === pdfPage
        ) {
          return prev;
        }
        return {
          ...prev,
          profile: {
            ...prev.profile,
            lastModuleId: moduleId,
            lastMaterial: material,
            lastPdfPage: pdfPage,
          },
        };
      });

      if (user) {
        if (pointerTimeoutRef.current) {
          window.clearTimeout(pointerTimeoutRef.current);
        }
        pointerTimeoutRef.current = window.setTimeout(() => {
          void syncProgressPointerToCloud(user.uid, {
            lastModuleId: moduleId,
            lastMaterial: material,
            lastPdfPage: pdfPage,
          }).catch(() => {});
        }, 1200);
      }
    },
    [user],
  );

  const handleRecordAttempt = (
    question: UnifiedQuestion,
    selected: AnswerOption,
    timeSpentSec: number,
    isDoubt: boolean,
  ) => {
    const attempt: StoredAttempt = {
      questionId: question.id,
      source: question.source,
      moduleId: question.moduleId,
      habilidade: question.habilidade,
      selectedOption: selected,
      correctOption: question.answer,
      isCorrect: selected === question.answer,
      tri: question.tri,
      timeSpentSec,
      isDoubt,
      updatedAtIso: new Date().toISOString(),
    };

    const nextStreak = updateStudyStreak(
      state.profile.streakDays,
      state.profile.lastStudyDate,
      todayIso,
    );

    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        streakDays: nextStreak.streakDays,
        lastStudyDate: nextStreak.lastStudyDate,
        lastModuleId: question.moduleId,
        lastMaterial: question.source,
        lastPdfPage: question.pdfPage,
      },
      attempts: {
        ...prev.attempts,
        [question.id]: attempt,
      },
    }));

    if (user) {
      const exists = cloudAttemptIdsRef.current.has(question.id);
      cloudAttemptIdsRef.current.add(question.id);
      void syncAttemptToCloud(user.uid, attempt, exists).catch(() => {});
      void syncProgressPointerToCloud(user.uid, {
        streakDays: nextStreak.streakDays,
        lastStudyDate: nextStreak.lastStudyDate,
        lastModuleId: question.moduleId,
        lastMaterial: question.source,
        lastPdfPage: question.pdfPage,
      }).catch(() => {});
    }
  };

  const handleAddErrorEntry = (
    question: UnifiedQuestion,
    reason: ErrorReason,
    note: string,
  ) => {
    const existing = state.errorNotebook[question.id];
    const nextReviewAt = addDaysToIsoDate(todayIso, 1);
    const entry: StoredErrorEntry = existing
      ? {
          ...existing,
          reason,
          note,
          status: 'active',
          updatedAtIso: new Date().toISOString(),
        }
      : {
          questionId: question.id,
          source: question.source,
          moduleId: question.moduleId,
          pdfPage: question.pdfPage,
          habilidade: question.habilidade,
          reason,
          note,
          reviewStage: 0,
          reviewCount: 0,
          nextReviewAt,
          status: 'active',
          updatedAtIso: new Date().toISOString(),
        };

    setState((prev) => ({
      ...prev,
      errorNotebook: {
        ...prev.errorNotebook,
        [question.id]: entry,
      },
    }));

    if (user) {
      const existsInCloud = cloudErrorIdsRef.current.has(question.id);
      cloudErrorIdsRef.current.add(question.id);
      const syncMode = !existsInCloud
        ? 'create'
        : existing?.status === 'mastered'
          ? 'reopen'
          : 'edit_note';
      void syncErrorEntryToCloud(user.uid, entry, syncMode).catch(() => {});
    }
  };

  const handleReviewOutcome = (
    entry: StoredErrorEntry,
    outcome: 'acertou_seguro' | 'acertou_duvida' | 'errou',
  ) => {
    const next = computeSpacedRepetitionNext(entry.reviewStage, outcome, todayIso);
    const updated: StoredErrorEntry = {
      ...entry,
      reviewStage: next.nextStage,
      reviewCount: entry.reviewCount + 1,
      nextReviewAt: next.nextReviewAt,
      status: next.status,
      updatedAtIso: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      errorNotebook: {
        ...prev.errorNotebook,
        [entry.questionId]: updated,
      },
    }));
    if (user) {
      const existsInCloud = cloudErrorIdsRef.current.has(entry.questionId);
      cloudErrorIdsRef.current.add(entry.questionId);
      void syncErrorEntryToCloud(user.uid, updated, existsInCloud ? 'review' : 'create').catch(
        () => {},
      );
    }
    showToast(
      next.status === 'mastered'
        ? 'Questão marcada como dominada no Caderno de Erros!'
        : `Próxima revisão agendada em ${next.intervalDays} ${next.intervalDays === 1 ? 'dia' : 'dias'}.`,
    );
  };

  const handleUpdateErrorNote = (entry: StoredErrorEntry, reason: ErrorReason, note: string) => {
    const updated: StoredErrorEntry = {
      ...entry,
      reason,
      note,
      updatedAtIso: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      errorNotebook: { ...prev.errorNotebook, [entry.questionId]: updated },
    }));
    if (user) {
      void syncErrorEntryToCloud(user.uid, updated, 'edit_note').catch(() => {});
    }
    showToast('Anotação do erro atualizada.');
  };

  const handleReopenError = (entry: StoredErrorEntry) => {
    const updated: StoredErrorEntry = {
      ...entry,
      reviewStage: 0,
      nextReviewAt: todayIso,
      status: 'active',
      updatedAtIso: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      errorNotebook: { ...prev.errorNotebook, [entry.questionId]: updated },
    }));
    if (user) {
      void syncErrorEntryToCloud(user.uid, updated, 'reopen').catch(() => {});
    }
  };

  const handleDeleteError = (questionId: string) => {
    setState((prev) => {
      const copy = { ...prev.errorNotebook };
      delete copy[questionId];
      return { ...prev, errorNotebook: copy };
    });
    if (user && cloudErrorIdsRef.current.has(questionId)) {
      cloudErrorIdsRef.current.delete(questionId);
      void deleteErrorEntryFromCloud(user.uid, questionId).catch(() => {});
    }
  };

  const handleCompleteMockExam = (
    run: StoredMockExam,
    questions: UnifiedQuestion[],
    examAnswers: Record<string, AnswerOption | undefined>,
    avgTimeSec: number,
  ) => {
    const nextStreak = updateStudyStreak(
      state.profile.streakDays,
      state.profile.lastStudyDate,
      todayIso,
    );

    const newAttempts: Record<string, StoredAttempt> = {};
    for (const q of questions) {
      const sel = examAnswers[q.id];
      if (!sel) continue;
      newAttempts[q.id] = {
        questionId: q.id,
        source: q.source,
        moduleId: q.moduleId,
        habilidade: q.habilidade,
        selectedOption: sel,
        correctOption: q.answer,
        isCorrect: sel === q.answer,
        tri: q.tri,
        timeSpentSec: avgTimeSec,
        isDoubt: false,
        updatedAtIso: new Date().toISOString(),
      };
    }

    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        streakDays: nextStreak.streakDays,
        lastStudyDate: nextStreak.lastStudyDate,
      },
      attempts: { ...prev.attempts, ...newAttempts },
      mockExams: [run, ...prev.mockExams],
    }));

    if (user) {
      void syncMockExamToCloud(user.uid, run).catch(() => {});
      for (const att of Object.values(newAttempts)) {
        const exists = cloudAttemptIdsRef.current.has(att.questionId);
        cloudAttemptIdsRef.current.add(att.questionId);
        void syncAttemptToCloud(user.uid, att, exists).catch(() => {});
      }
    }
    showToast(`Simulado concluído · TRI estimada ${run.estimatedTri}.`);
  };

  const handleBatchSendErrors = (questions: UnifiedQuestion[]) => {
    for (const q of questions) {
      if (!state.errorNotebook[q.id]) {
        handleAddErrorEntry(
          q,
          'tempo',
          `Erro registrado em simulado cronometrado (${q.label}). Refazer com calma.`,
        );
      }
    }
    showToast(`${questions.length} questões adicionadas ao Caderno de Erros.`);
  };

  const handleSaveCalculusProgress = (topicId: string, completed: boolean, note: string) => {
    const item: StoredCalculusProgress = {
      topicId,
      completed,
      note,
      updatedAtIso: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      calculusProgress: { ...prev.calculusProgress, [topicId]: item },
    }));
    if (user) {
      const exists = cloudCalcIdsRef.current.has(topicId);
      cloudCalcIdsRef.current.add(topicId);
      void syncCalculusProgressToCloud(user.uid, item, exists).catch(() => {});
    }
  };

  // Sync with browser Back / Forward via URL hash (100% GitHub Pages compatible)
  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashView();
      setActiveView((current) => {
        if (current === next) return current;
        setViewHistory((hist) => {
          const lastIdx = hist.lastIndexOf(next);
          return lastIdx >= 0 ? hist.slice(0, lastIdx) : hist;
        });
        return next;
      });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Navigation helpers
  const navigateTo = useCallback(
    (view: AppView, options?: { resetHistory?: boolean }) => {
      setMobileMenuOpen(false);
      setActiveView((prev) => {
        if (prev === view) return prev;
        setViewHistory((hist) => {
          if (options?.resetHistory) return [];
          const nextHist = [...hist, prev];
          return nextHist.slice(-12);
        });
        return view;
      });
      if (typeof window !== 'undefined') {
        const nextHash = `#${view}`;
        if (window.location.hash !== nextHash) {
          window.history.pushState(null, '', nextHash);
        }
        window.scrollTo(0, 0);
      }
    },
    [],
  );

  const previousView: AppView | null = useMemo(() => {
    if (viewHistory.length > 0) {
      return viewHistory[viewHistory.length - 1];
    }
    if (activeView === 'estudio') return 'trilha';
    if (activeView !== 'painel') return 'painel';
    return null;
  }, [viewHistory, activeView]);

  const handleGoBack = useCallback(() => {
    if (viewHistory.length > 0) {
      const target = viewHistory[viewHistory.length - 1];
      setViewHistory((hist) => hist.slice(0, -1));
      setActiveView(target);
      if (typeof window !== 'undefined') {
        const nextHash = `#${target}`;
        if (window.location.hash !== nextHash) {
          window.history.pushState(null, '', nextHash);
        }
        window.scrollTo(0, 0);
      }
      return;
    }
    const fallback: AppView = activeView === 'estudio' ? 'trilha' : 'painel';
    navigateTo(fallback, { resetHistory: true });
  }, [viewHistory, activeView, navigateTo]);

  const openModuleInStudio = (
    moduleId: string,
    mode: StudioMode,
    preCalcId?: string,
    questionId?: string,
    pdfPageOverride?: number,
  ) => {
    setStudioModuleId(moduleId);
    setStudioMode(mode);
    setStudioPreCalcId(preCalcId ?? null);
    setStudioQuestionId(questionId ?? null);
    setStudioPdfPageOverride(pdfPageOverride ?? null);
    setStudioNavNonce((n) => n + 1);
    navigateTo('estudio');
  };

  const handleStartMission = (m: NextMissionRecommendation) => {
    if (m.targetView === 'caderno') {
      navigateTo('caderno');
    } else {
      openModuleInStudio(m.moduleId || 'razao-proporcao', m.source || 'm1');
    }
  };

  const handleOpenHabilidade = (hab: HabilidadeInfo, openGuidePage = false) => {
    if (openGuidePage) {
      openModuleInStudio(hab.primaryModuleId, 'm1', undefined, undefined, hab.guidePdfPage);
      return;
    }
    const firstQ = ALL_ENEM_QUESTIONS.find((q) => q.source === 'm1' && q.habilidade === hab.id);
    openModuleInStudio(
      firstQ?.moduleId ?? hab.primaryModuleId,
      'm1',
      undefined,
      firstQ?.id,
      firstQ?.pdfPage ?? hab.questionsPdfPage,
    );
  };

  const primaryNavItems: { id: AppView; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'painel', label: 'Painel Meta Única', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'trilha', label: 'Trilha Unificada', icon: <Compass className="w-4 h-4" /> },
    { id: 'estudio', label: 'Estúdio de PDFs', icon: <FileText className="w-4 h-4" /> },
    { id: 'simulados', label: 'Simulados ENEM', icon: <Timer className="w-4 h-4" /> },
    { id: 'habilidades', label: '30 Habilidades', icon: <BookOpen className="w-4 h-4" /> },
    {
      id: 'caderno',
      label: 'Caderno de Erros',
      icon: <RotateCcw className="w-4 h-4" />,
      count: metrics.dueReviewsCount > 0 ? metrics.dueReviewsCount : undefined,
    },
  ];

  return (
    <div className="min-h-screen flex bg-[#FAF9F5] dark:bg-[#0E1117] text-[#17191F] dark:text-[#ECEFF4]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#E4E2DA] dark:border-[#262D3B] bg-white dark:bg-[#131720] sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-[#E4E2DA] dark:border-[#262D3B]">
          <button
            type="button"
            onClick={() => navigateTo('painel')}
            className="text-left text-lg font-display font-bold tracking-tight text-[#17191F] dark:text-[#ECEFF4] whitespace-nowrap"
          >
            Gabarita ENEM
          </button>
          <p className="text-[11px] text-[#5B606E] dark:text-[#94A0B4] mt-0.5">
            Matemática · 4 Materiais Unidos
          </p>
        </div>

        <nav aria-label="Navegação principal" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {primaryNavItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1D4ED8]/10 dark:bg-[#60A5FA]/14 text-[#1D4ED8] dark:text-[#93C5FD] font-semibold'
                    : 'text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4] hover:bg-[#FAF9F5] dark:hover:bg-[#1A202C]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span className="font-mono text-xs font-semibold text-[#D97706] dark:text-[#FBBF24] tabular-nums">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-[#E4E2DA] dark:border-[#262D3B]">
            <p className="px-3 pb-1.5 text-[11px] font-medium text-[#5B606E] dark:text-[#94A0B4]">
              Extra opcional
            </p>
            <button
              type="button"
              onClick={() => navigateTo('calculo')}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm rounded-lg transition-colors whitespace-nowrap ${
                activeView === 'calculo'
                  ? 'bg-[#1D4ED8]/10 dark:bg-[#60A5FA]/14 text-[#1D4ED8] dark:text-[#93C5FD] font-semibold'
                  : 'text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4] hover:bg-[#FAF9F5] dark:hover:bg-[#1A202C]'
              }`}
            >
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span className="truncate">Cálculo Universitário</span>
            </button>
          </div>
        </nav>

        {/* Account & Theme Footer */}
        <div className="p-3 border-t border-[#E4E2DA] dark:border-[#262D3B] space-y-2">
          <button
            type="button"
            onClick={handleToggleTheme}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4] rounded-lg hover:bg-[#FAF9F5] dark:hover:bg-[#1A202C] transition-colors"
          >
            <span className="flex items-center gap-2">
              {state.profile.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
              <span>{state.profile.theme === 'dark' ? 'Tema Claro (Caderno)' : 'Modo Escuro'}</span>
            </span>
          </button>

          {user ? (
            <div className="px-3 py-2 rounded-lg bg-[#FAF9F5] dark:bg-[#0E1117] border border-[#E4E2DA] dark:border-[#262D3B] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#17191F] dark:text-[#ECEFF4] truncate">
                  <Cloud className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399] shrink-0" />
                  <span className="truncate">{user.displayName || state.profile.displayName}</span>
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sair da conta Google"
                  className="text-[#5B606E] hover:text-[#DC2626] dark:hover:text-[#F87171]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-[#5B606E] dark:text-[#94A0B4]">
                {cloudSyncing ? 'Sincronizando na nuvem...' : 'Nuvem sincronizada'}
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              disabled={!authReady}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#17191F] dark:text-[#ECEFF4] border border-[#E4E2DA] dark:border-[#262D3B] bg-[#FAF9F5] dark:bg-[#0E1117] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] rounded-lg transition-colors whitespace-nowrap"
            >
              <CloudOff className="w-3.5 h-3.5 text-[#5B606E] dark:text-[#94A0B4]" />
              <span>Entrar com Google</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#131720] h-full flex flex-col border-r border-[#E4E2DA] dark:border-[#262D3B]">
            <div className="px-5 py-4 border-b border-[#E4E2DA] dark:border-[#262D3B] flex items-center justify-between">
              <span className="text-lg font-display font-bold text-[#17191F] dark:text-[#ECEFF4]">
                Gabarita ENEM
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                className="p-1.5 rounded-lg text-[#5B606E] hover:text-[#17191F] dark:hover:text-[#ECEFF4]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {primaryNavItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-sm rounded-lg ${
                    activeView === item.id
                      ? 'bg-[#1D4ED8]/10 dark:bg-[#60A5FA]/14 text-[#1D4ED8] dark:text-[#93C5FD] font-semibold'
                      : 'text-[#5B606E] dark:text-[#94A0B4]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span className="font-mono text-xs font-semibold text-[#D97706] dark:text-[#FBBF24]">
                      {item.count}
                    </span>
                  )}
                </button>
              ))}
              <div className="pt-3 mt-3 border-t border-[#E4E2DA] dark:border-[#262D3B]">
                <button
                  type="button"
                  onClick={() => navigateTo('calculo')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm rounded-lg ${
                    activeView === 'calculo'
                      ? 'bg-[#1D4ED8]/10 dark:bg-[#60A5FA]/14 text-[#1D4ED8] dark:text-[#93C5FD] font-semibold'
                      : 'text-[#5B606E] dark:text-[#94A0B4]'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Cálculo Universitário</span>
                </button>
              </div>
            </nav>
            <div className="p-3 border-t border-[#E4E2DA] dark:border-[#262D3B] space-y-2">
              <button
                type="button"
                onClick={handleToggleTheme}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#5B606E] dark:text-[#94A0B4]"
              >
                {state.profile.theme === 'dark' ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
                <span>{state.profile.theme === 'dark' ? 'Tema Claro (Caderno)' : 'Modo Escuro'}</span>
              </button>
              {user ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold border border-[#E4E2DA] dark:border-[#262D3B] rounded-lg"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sair ({user.displayName || 'Conta Google'})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg"
                >
                  Entrar com Google
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Contextual Top Bar */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 lg:px-8 border-b border-[#E4E2DA] dark:border-[#262D3B] bg-[#FAF9F5]/95 dark:bg-[#0E1117]/95 backdrop-blur-xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu de navegação"
              className="lg:hidden p-1.5 -ml-1.5 rounded-lg text-[#17191F] dark:text-[#ECEFF4] hover:bg-[#EFECE3] dark:hover:bg-[#1E2532]"
            >
              <Menu className="w-5 h-5" />
            </button>

            {previousView && activeView !== 'painel' && (
              <button
                type="button"
                onClick={handleGoBack}
                aria-label={`Voltar para ${SHORT_VIEW_LABELS[previousView]}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#17191F] dark:text-[#ECEFF4] bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  Voltar para {SHORT_VIEW_LABELS[previousView]}
                </span>
                <span className="sm:hidden">Voltar</span>
              </button>
            )}

            <p className="text-sm font-semibold text-[#17191F] dark:text-[#ECEFF4] truncate">
              {VIEW_LABELS[activeView]}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={
                state.profile.theme === 'dark'
                  ? 'Alternar para tema claro'
                  : 'Alternar para modo escuro'
              }
              className="p-2 rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] bg-white dark:bg-[#161B24] text-[#5B606E] dark:text-[#94A0B4] hover:text-[#17191F] dark:hover:text-[#ECEFF4] transition-colors"
            >
              {state.profile.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => openModuleInStudio(studioModuleId, 'proibido')}
              title="Abrir Exercícios do Pré-Cálculo lado a lado com Resoluções Manuscritas ocultas"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#17191F] dark:text-[#ECEFF4] bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] rounded-lg transition-colors whitespace-nowrap"
            >
              <BookMarked className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
              Modo Livro Proibido
            </button>

            {!user && (
              <button
                type="button"
                onClick={handleSignIn}
                className="lg:hidden px-3 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] rounded-lg transition-colors whitespace-nowrap"
              >
                Nuvem
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-8">
          {activeView === 'painel' && (
            <DashboardView
              profile={state.profile}
              metrics={metrics}
              mission={mission}
              mockExams={state.mockExams}
              onStartMission={handleStartMission}
              onContinueLastPoint={() =>
                openModuleInStudio(
                  state.profile.lastModuleId || 'razao-proporcao',
                  state.profile.lastMaterial === 'm3' || state.profile.lastMaterial === 'm4'
                    ? 'proibido'
                    : state.profile.lastMaterial,
                  undefined,
                  undefined,
                  state.profile.lastPdfPage,
                )
              }
              onOpenMaterial={(mat) =>
                openModuleInStudio(
                  state.profile.lastModuleId || 'razao-proporcao',
                  mat === 'm3' || mat === 'm4' ? 'proibido' : mat,
                )
              }
              onOpenMockExams={() => navigateTo('simulados')}
              onOpenTrack={() => navigateTo('trilha')}
              onOpenErrors={() => navigateTo('caderno')}
              onUpdateGoal={handleUpdateGoal}
            />
          )}

          {activeView === 'trilha' && (
            <TrackView
              attempts={state.attempts}
              recommendedModuleId={mission.moduleId}
              onOpenModuleStudio={(modId, initialTab, preCalcId) =>
                openModuleInStudio(modId, initialTab, preCalcId)
              }
            />
          )}

          {activeView === 'estudio' && (
            <StudyStudioView
              initialModuleId={studioModuleId}
              initialMode={studioMode}
              initialQuestionId={studioQuestionId}
              initialPreCalcId={studioPreCalcId}
              initialPdfPageOverride={studioPdfPageOverride}
              navigationNonce={studioNavNonce}
              backLabel={previousView ? SHORT_VIEW_LABELS[previousView] : 'Trilha Unificada'}
              onBack={handleGoBack}
              onOpenTrack={() => navigateTo('trilha')}
              attempts={state.attempts}
              errorNotebook={state.errorNotebook}
              onRecordAttempt={handleRecordAttempt}
              onAddErrorEntry={handleAddErrorEntry}
              onPointerChange={handlePointerChange}
            />
          )}

          {activeView === 'simulados' && (
            <MockExamView
              attempts={state.attempts}
              mockExams={state.mockExams}
              onCompleteMockExam={handleCompleteMockExam}
              onBatchSendErrors={handleBatchSendErrors}
              onOpenQuestionInStudio={(q) =>
                openModuleInStudio(q.moduleId, q.source, undefined, q.id, q.pdfPage)
              }
              onOpenTrack={() => navigateTo('trilha')}
            />
          )}

          {activeView === 'habilidades' && (
            <HabilidadesView
              attempts={state.attempts}
              onOpenHabilidadeQuestions={handleOpenHabilidade}
            />
          )}

          {activeView === 'caderno' && (
            <ErrorNotebookView
              entries={errorEntriesList}
              onReviewOutcome={handleReviewOutcome}
              onUpdateEntryNote={handleUpdateErrorNote}
              onReopenEntry={handleReopenError}
              onDeleteEntry={handleDeleteError}
              onGoToStudio={() => openModuleInStudio(studioModuleId, 'm1')}
              onOpenQuestionInStudio={(q) =>
                openModuleInStudio(q.moduleId, q.source, undefined, q.id, q.pdfPage)
              }
            />
          )}

          {activeView === 'calculo' && (
            <CalculusView
              progressMap={state.calculusProgress}
              onSaveTopicProgress={handleSaveCalculusProgress}
            />
          )}
        </main>

        {/* Compact 1-tap Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Navegação rápida mobile"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white/95 dark:bg-[#131720]/95 backdrop-blur-xs border-t border-[#E4E2DA] dark:border-[#262D3B] grid grid-cols-5"
        >
          {(
            [
              { id: 'painel' as AppView, label: 'Painel', icon: <LayoutDashboard className="w-4 h-4" /> },
              { id: 'trilha' as AppView, label: 'Trilha', icon: <Compass className="w-4 h-4" /> },
              { id: 'estudio' as AppView, label: 'Estúdio', icon: <FileText className="w-4 h-4" /> },
              { id: 'simulados' as AppView, label: 'Simulado', icon: <Timer className="w-4 h-4" /> },
              {
                id: 'caderno' as AppView,
                label: 'Erros',
                icon: <RotateCcw className="w-4 h-4" />,
                count: metrics.dueReviewsCount > 0 ? metrics.dueReviewsCount : undefined,
              },
            ]
          ).map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  active
                    ? 'text-[#1D4ED8] dark:text-[#60A5FA] font-semibold'
                    : 'text-[#5B606E] dark:text-[#94A0B4]'
                }`}
              >
                {item.icon}
                <span className="truncate max-w-full px-1">{item.label}</span>
                {item.count !== undefined && (
                  <span className="absolute top-1.5 right-3 font-mono text-[10px] font-bold text-[#D97706] dark:text-[#FBBF24] tabular-nums">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 lg:bottom-5 right-5 z-50 max-w-sm px-4 py-3 text-xs font-medium bg-[#17191F] dark:bg-[#ECEFF4] text-white dark:text-[#0E1117] rounded-lg shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
