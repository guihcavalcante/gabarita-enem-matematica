import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type { MaterialKey } from '../data/curriculum';
import type {
  StoredAttempt,
  StoredCalculusProgress,
  StoredErrorEntry,
  StoredMockExam,
} from '../domain/studyEngine';

export interface UserStudyProfile {
  displayName: string;
  targetScore: number;
  targetCorrect: number;
  theme: 'light' | 'dark';
  streakDays: number;
  lastStudyDate: string;
  lastModuleId: string;
  lastMaterial: MaterialKey;
  lastPdfPage: number;
}

export interface LocalStudySnapshot {
  profile: UserStudyProfile;
  attempts: Record<string, StoredAttempt>;
  errorNotebook: Record<string, StoredErrorEntry>;
  mockExams: StoredMockExam[];
  calculusProgress: Record<string, StoredCalculusProgress>;
}

const LOCAL_STORAGE_KEY = 'gabarita-enem-state-v1';
const THEME_STORAGE_KEY = 'gabarita-enem-theme';

export const DEFAULT_PROFILE: UserStudyProfile = {
  displayName: 'Estudante ENEM',
  targetScore: 920,
  targetCorrect: 45,
  theme: 'light',
  streakDays: 0,
  lastStudyDate: '',
  lastModuleId: 'razao-proporcao',
  lastMaterial: 'm1',
  lastPdfPage: 14,
};

export function createEmptySnapshot(): LocalStudySnapshot {
  let savedTheme: 'light' | 'dark' = 'light';
  try {
    if (typeof window !== 'undefined' && localStorage.getItem(THEME_STORAGE_KEY) === 'dark') {
      savedTheme = 'dark';
    }
  } catch {
    // ignore storage errors
  }
  return {
    profile: { ...DEFAULT_PROFILE, theme: savedTheme },
    attempts: {},
    errorNotebook: {},
    mockExams: [],
    calculusProgress: {},
  };
}

export function loadLocalSnapshot(): LocalStudySnapshot {
  const fallback = createEmptySnapshot();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LocalStudySnapshot>;
    return {
      profile: { ...fallback.profile, ...(parsed.profile ?? {}) },
      attempts: parsed.attempts ?? {},
      errorNotebook: parsed.errorNotebook ?? {},
      mockExams: Array.isArray(parsed.mockExams) ? parsed.mockExams : [],
      calculusProgress: parsed.calculusProgress ?? {},
    };
  } catch {
    return fallback;
  }
}

export function saveLocalSnapshot(snapshot: LocalStudySnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snapshot));
    localStorage.setItem(THEME_STORAGE_KEY, snapshot.profile.theme);
  } catch {
    // ignore storage quota issues
  }
}

function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function sanitizeId(value: string, maxLen = 64): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, maxLen) || 'razao-proporcao';
}

function timestampToIso(ts: unknown): string {
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as Timestamp).toDate === 'function') {
    return (ts as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function ensureCloudUserProfile(
  uid: string,
  fallbackProfile: UserStudyProfile,
  googleDisplayName?: string | null,
): Promise<UserStudyProfile> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        displayName: String(data.displayName || googleDisplayName || fallbackProfile.displayName),
        targetScore: Number(data.targetScore || fallbackProfile.targetScore),
        targetCorrect: Number(data.targetCorrect || fallbackProfile.targetCorrect),
        theme: data.theme === 'dark' ? 'dark' : 'light',
        streakDays: Number(data.streakDays || 0),
        lastStudyDate: String(data.lastStudyDate || ''),
        lastModuleId: sanitizeId(String(data.lastModuleId || fallbackProfile.lastModuleId)),
        lastMaterial: (['m1', 'm2', 'm3', 'm4'].includes(String(data.lastMaterial))
          ? data.lastMaterial
          : 'm1') as MaterialKey,
        lastPdfPage: Math.max(1, Math.min(400, Number(data.lastPdfPage || 14))),
      };
    }

    const initial: UserStudyProfile = {
      ...fallbackProfile,
      displayName: clampString(googleDisplayName || fallbackProfile.displayName || 'Estudante ENEM', 120),
    };
    await setDoc(ref, {
      uid,
      displayName: initial.displayName,
      targetScore: Math.max(450, Math.min(1000, Math.round(initial.targetScore))),
      targetCorrect: Math.max(1, Math.min(45, Math.round(initial.targetCorrect))),
      theme: initial.theme,
      streakDays: Math.max(0, Math.min(3650, Math.round(initial.streakDays))),
      lastStudyDate: clampString(initial.lastStudyDate, 20),
      lastModuleId: sanitizeId(initial.lastModuleId),
      lastMaterial: initial.lastMaterial,
      lastPdfPage: Math.max(1, Math.min(400, Math.round(initial.lastPdfPage))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadCloudStudyData(
  uid: string,
  localFallback: LocalStudySnapshot,
  googleDisplayName?: string | null,
): Promise<LocalStudySnapshot> {
  const profile = await ensureCloudUserProfile(uid, localFallback.profile, googleDisplayName);

  const attempts: Record<string, StoredAttempt> = {};
  const errorNotebook: Record<string, StoredErrorEntry> = {};
  const mockExams: StoredMockExam[] = [];
  const calculusProgress: Record<string, StoredCalculusProgress> = {};

  const attemptsPath = `users/${uid}/attempts`;
  try {
    const qAttempts = query(
      collection(db, attemptsPath),
      where('uid', '==', uid),
      limit(800),
    );
    const snap = await getDocs(qAttempts);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const qid = String(d.questionId || docSnap.id);
      attempts[qid] = {
        questionId: qid,
        source: d.source === 'm1' ? 'm1' : 'm2',
        moduleId: String(d.moduleId || 'razao-proporcao'),
        habilidade: Number(d.habilidade || 0),
        selectedOption: d.selectedOption,
        correctOption: d.correctOption,
        isCorrect: Boolean(d.isCorrect),
        tri: Number(d.tri || 0),
        timeSpentSec: Number(d.timeSpentSec || 0),
        isDoubt: Boolean(d.isDoubt),
        updatedAtIso: timestampToIso(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, attemptsPath);
  }

  const errorsPath = `users/${uid}/errorNotebook`;
  try {
    const qErrors = query(
      collection(db, errorsPath),
      where('uid', '==', uid),
      limit(400),
    );
    const snap = await getDocs(qErrors);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const qid = String(d.questionId || docSnap.id);
      errorNotebook[qid] = {
        questionId: qid,
        source: d.source === 'm1' ? 'm1' : 'm2',
        moduleId: String(d.moduleId || 'razao-proporcao'),
        pdfPage: Number(d.pdfPage || 1),
        habilidade: Number(d.habilidade || 0),
        reason: d.reason,
        note: String(d.note || ''),
        reviewStage: Number(d.reviewStage || 0),
        reviewCount: Number(d.reviewCount || 0),
        nextReviewAt: String(d.nextReviewAt || ''),
        status: d.status === 'mastered' ? 'mastered' : 'active',
        updatedAtIso: timestampToIso(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, errorsPath);
  }

  const mocksPath = `users/${uid}/mockExams`;
  try {
    const qMocks = query(
      collection(db, mocksPath),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(qMocks);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      mockExams.push({
        id: docSnap.id,
        mode: d.mode,
        totalQuestions: Number(d.totalQuestions || 0),
        correctCount: Number(d.correctCount || 0),
        estimatedTri: Number(d.estimatedTri || 0),
        coherenceStatus: d.coherenceStatus,
        durationSec: Number(d.durationSec || 0),
        easyCorrect: Number(d.easyCorrect || 0),
        easyTotal: Number(d.easyTotal || 0),
        mediumCorrect: Number(d.mediumCorrect || 0),
        mediumTotal: Number(d.mediumTotal || 0),
        hardCorrect: Number(d.hardCorrect || 0),
        hardTotal: Number(d.hardTotal || 0),
        wrongQuestionIds: Array.isArray(d.wrongQuestionIds) ? d.wrongQuestionIds.map(String) : [],
        createdAtIso: timestampToIso(d.createdAt),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, mocksPath);
  }

  const calcPath = `users/${uid}/calculusProgress`;
  try {
    const qCalc = query(
      collection(db, calcPath),
      where('uid', '==', uid),
      limit(50),
    );
    const snap = await getDocs(qCalc);
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const tid = String(d.topicId || docSnap.id);
      calculusProgress[tid] = {
        topicId: tid,
        completed: Boolean(d.completed),
        note: String(d.note || ''),
        updatedAtIso: timestampToIso(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, calcPath);
  }

  return {
    profile,
    attempts,
    errorNotebook,
    mockExams,
    calculusProgress,
  };
}

export async function syncThemeToCloud(uid: string, theme: 'light' | 'dark'): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      theme,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncGoalToCloud(
  uid: string,
  targetScore: number,
  targetCorrect: number,
  displayName: string,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      targetScore: Math.max(450, Math.min(1000, Math.round(targetScore))),
      targetCorrect: Math.max(1, Math.min(45, Math.round(targetCorrect))),
      displayName: clampString(displayName, 120) || 'Estudante ENEM',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncProgressPointerToCloud(
  uid: string,
  payload: {
    streakDays?: number;
    lastStudyDate?: string;
    lastModuleId: string;
    lastMaterial: MaterialKey;
    lastPdfPage: number;
  },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const base: Record<string, unknown> = {
      lastModuleId: sanitizeId(payload.lastModuleId),
      lastMaterial: payload.lastMaterial,
      lastPdfPage: Math.max(1, Math.min(400, Math.round(payload.lastPdfPage))),
      updatedAt: serverTimestamp(),
    };
    if (typeof payload.streakDays === 'number' && typeof payload.lastStudyDate === 'string') {
      base.streakDays = Math.max(0, Math.min(3650, Math.round(payload.streakDays)));
      base.lastStudyDate = clampString(payload.lastStudyDate, 20);
    }
    await updateDoc(doc(db, 'users', uid), base);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncAttemptToCloud(
  uid: string,
  attempt: StoredAttempt,
  existsInCloud: boolean,
): Promise<void> {
  const id = sanitizeId(attempt.questionId);
  const path = `users/${uid}/attempts/${id}`;
  const ref = doc(db, 'users', uid, 'attempts', id);
  try {
    if (existsInCloud) {
      await updateDoc(ref, {
        selectedOption: attempt.selectedOption,
        isCorrect: attempt.isCorrect,
        timeSpentSec: Math.max(0, Math.min(7200, Math.round(attempt.timeSpentSec))),
        isDoubt: attempt.isDoubt,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid,
        questionId: id,
        source: attempt.source,
        moduleId: sanitizeId(attempt.moduleId),
        habilidade: Math.max(0, Math.min(30, Math.round(attempt.habilidade))),
        selectedOption: attempt.selectedOption,
        correctOption: attempt.correctOption,
        isCorrect: attempt.isCorrect,
        tri: Math.max(0, Math.min(2000, Number(attempt.tri))),
        timeSpentSec: Math.max(0, Math.min(7200, Math.round(attempt.timeSpentSec))),
        isDoubt: attempt.isDoubt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function syncErrorEntryToCloud(
  uid: string,
  entry: StoredErrorEntry,
  mode: 'create' | 'edit_note' | 'review' | 'reopen',
): Promise<void> {
  const id = sanitizeId(entry.questionId);
  const path = `users/${uid}/errorNotebook/${id}`;
  const ref = doc(db, 'users', uid, 'errorNotebook', id);
  try {
    if (mode === 'create') {
      await setDoc(ref, {
        uid,
        questionId: id,
        source: entry.source,
        moduleId: sanitizeId(entry.moduleId),
        pdfPage: Math.max(1, Math.min(200, Math.round(entry.pdfPage))),
        habilidade: Math.max(0, Math.min(30, Math.round(entry.habilidade))),
        reason: entry.reason,
        note: clampString(entry.note, 1000),
        reviewStage: Math.max(0, Math.min(5, Math.round(entry.reviewStage))),
        reviewCount: Math.max(0, Math.min(500, Math.round(entry.reviewCount))),
        nextReviewAt: entry.nextReviewAt,
        status: entry.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (mode === 'edit_note') {
      await updateDoc(ref, {
        reason: entry.reason,
        note: clampString(entry.note, 1000),
        updatedAt: serverTimestamp(),
      });
    } else if (mode === 'review') {
      await updateDoc(ref, {
        reviewStage: Math.max(0, Math.min(5, Math.round(entry.reviewStage))),
        reviewCount: Math.max(0, Math.min(500, Math.round(entry.reviewCount))),
        nextReviewAt: entry.nextReviewAt,
        status: entry.status,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        reviewStage: 0,
        nextReviewAt: entry.nextReviewAt,
        status: 'active',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      mode === 'create' ? OperationType.CREATE : OperationType.UPDATE,
      path,
    );
  }
}

export async function deleteErrorEntryFromCloud(uid: string, questionId: string): Promise<void> {
  const id = sanitizeId(questionId);
  const path = `users/${uid}/errorNotebook/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'errorNotebook', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncMockExamToCloud(uid: string, run: StoredMockExam): Promise<void> {
  const id = sanitizeId(run.id, 128);
  const path = `users/${uid}/mockExams/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'mockExams', id), {
      uid,
      mode: run.mode,
      totalQuestions: Math.max(1, Math.min(45, Math.round(run.totalQuestions))),
      correctCount: Math.max(0, Math.min(45, Math.round(run.correctCount))),
      estimatedTri: Math.max(0, Math.min(1000, Math.round(run.estimatedTri))),
      coherenceStatus: run.coherenceStatus,
      durationSec: Math.max(0, Math.min(18000, Math.round(run.durationSec))),
      easyCorrect: Math.max(0, Math.min(45, Math.round(run.easyCorrect))),
      easyTotal: Math.max(0, Math.min(45, Math.round(run.easyTotal))),
      mediumCorrect: Math.max(0, Math.min(45, Math.round(run.mediumCorrect))),
      mediumTotal: Math.max(0, Math.min(45, Math.round(run.mediumTotal))),
      hardCorrect: Math.max(0, Math.min(45, Math.round(run.hardCorrect))),
      hardTotal: Math.max(0, Math.min(45, Math.round(run.hardTotal))),
      wrongQuestionIds: run.wrongQuestionIds.slice(0, 45).map((q) => sanitizeId(q)),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncCalculusProgressToCloud(
  uid: string,
  progress: StoredCalculusProgress,
  existsInCloud: boolean,
): Promise<void> {
  const id = sanitizeId(progress.topicId);
  const path = `users/${uid}/calculusProgress/${id}`;
  const ref = doc(db, 'users', uid, 'calculusProgress', id);
  try {
    if (existsInCloud) {
      await updateDoc(ref, {
        completed: progress.completed,
        note: clampString(progress.note, 1500),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid,
        topicId: id,
        completed: progress.completed,
        note: clampString(progress.note, 1500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}
