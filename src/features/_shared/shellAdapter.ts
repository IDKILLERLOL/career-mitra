'use client';

import { useCallback, useEffect, useState } from 'react';
import { emitWorldEvent, subscribeWorldEvents } from './events';
import { LIFE_STAGE_MATRIX } from './lifeStage';
import { localPersistence, STORAGE_KEYS } from './storage';
import type {
  LifeStage,
  ProfileDocument,
  SpendingProfile,
  UserSignals,
} from './types';

let activeStage: LifeStage = 'student';
const stageListeners = new Set<(stage: LifeStage) => void>();

export function createEmptySignals(stage: LifeStage): UserSignals {
  return {
    id: 'me',
    name: 'You',
    email: '',
    stage,
    skills: [],
    learningTopics: [],
    goals: [],
    appliedCategories: [],
    savedOpportunityIds: [],
    documents: [],
    spendingProfile: {
      monthlyByCategory: {
        groceries: 0,
        travel: 0,
        dining: 0,
        utilities: 0,
        shopping: 0,
      },
      annualFeeTolerance: 1500,
      avgMonthlyBalance: 50000,
      needLiquidity: true,
      horizonYears: 5,
      monthlyCapacity: 15000,
    },
    riskAppetite: 'medium',
    notificationPrefs: {
      opportunities: true,
      deadlines: '7d',
      channels: ['in-app'],
    },
  };
}

export function getActiveStage(): LifeStage {
  return activeStage;
}

export async function initActiveStage(): Promise<LifeStage> {
  const saved = await localPersistence.get<LifeStage>(STORAGE_KEYS.userStage);
  if (saved && saved in LIFE_STAGE_MATRIX) {
    activeStage = saved;
    stageListeners.forEach((fn) => fn(activeStage));
  }
  return activeStage;
}

export async function setActiveStage(stage: LifeStage): Promise<void> {
  activeStage = stage;
  await localPersistence.set(STORAGE_KEYS.userStage, stage);
  stageListeners.forEach((fn) => fn(stage));
  emitWorldEvent({ type: 'stage:change', stage });
}

export function useLifeStage(): [LifeStage, (stage: LifeStage) => void] {
  const [stage, setStage] = useState<LifeStage>(activeStage);
  useEffect(() => {
    stageListeners.add(setStage);
    return () => {
      stageListeners.delete(setStage);
    };
  }, []);
  return [stage, (next) => void setActiveStage(next)];
}

export async function getUserProfileOverrides(): Promise<Partial<UserSignals>> {
  return (await localPersistence.get<Partial<UserSignals>>(STORAGE_KEYS.userProfile)) ?? {};
}

export async function saveUserProfileOverrides(patch: Partial<UserSignals>): Promise<void> {
  const current = await getUserProfileOverrides();
  await localPersistence.set(STORAGE_KEYS.userProfile, { ...current, ...patch });
  if (patch.skills) {
    emitWorldEvent({ type: 'skills:add', skills: patch.skills });
  }
}

export async function getAddedSkills(): Promise<string[]> {
  return (await localPersistence.get<string[]>(STORAGE_KEYS.userSkillsAdded)) ?? [];
}

export async function addSkillsToProfile(newSkills: string[]): Promise<string[]> {
  const existing = await getAddedSkills();
  const merged = Array.from(new Set([...existing, ...newSkills]));
  await localPersistence.set(STORAGE_KEYS.userSkillsAdded, merged);
  emitWorldEvent({ type: 'skills:add', skills: newSkills });
  return merged;
}

export async function getUploadedDocuments(): Promise<ProfileDocument[]> {
  return (await localPersistence.get<ProfileDocument[]>(STORAGE_KEYS.userDocuments)) ?? [];
}

export async function uploadLocalDocument(
  file: File,
  kind: ProfileDocument['kind'] = 'resume',
): Promise<ProfileDocument> {
  const objectUrl =
    typeof window !== 'undefined' && typeof URL !== 'undefined'
      ? URL.createObjectURL(file)
      : undefined;

  const doc: ProfileDocument = {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind,
    name: file.name,
    sizeBytes: file.size,
    updatedAt: new Date().toISOString().slice(0, 10),
    url: objectUrl,
  };
  const existing = await getUploadedDocuments();
  await localPersistence.set(STORAGE_KEYS.userDocuments, [doc, ...existing]);
  return doc;
}

export async function removeLocalDocument(docId: string): Promise<void> {
  const existing = await getUploadedDocuments();
  await localPersistence.set(
    STORAGE_KEYS.userDocuments,
    existing.filter((d) => d.id !== docId),
  );
}

export async function saveSpendProfileOverride(
  stage: LifeStage,
  profile: SpendingProfile,
): Promise<void> {
  const map =
    (await localPersistence.get<Partial<Record<LifeStage, SpendingProfile>>>(
      STORAGE_KEYS.userSpendProfile,
    )) ?? {};
  map[stage] = profile;
  await localPersistence.set(STORAGE_KEYS.userSpendProfile, map);
}

export async function readUserSignals(stageOverride?: LifeStage): Promise<UserSignals> {
  const stage = stageOverride ?? activeStage;
  const base = createEmptySignals(stage);
  const [profileOverrides, addedSkills, uploadedDocs, savedIds, spendMap] = await Promise.all([
    getUserProfileOverrides(),
    getAddedSkills(),
    getUploadedDocuments(),
    localPersistence.get<string[]>(STORAGE_KEYS.oppSaved),
    localPersistence.get<Partial<Record<LifeStage, SpendingProfile>>>(
      STORAGE_KEYS.userSpendProfile,
    ),
  ]);

  let shellOverlay: Partial<UserSignals> = {};
  if (typeof window !== 'undefined') {
    const bridge = (
      window as unknown as { __cm?: { getUserSignals?: () => Promise<Partial<UserSignals>> } }
    ).__cm;
    if (bridge?.getUserSignals) {
      try {
        shellOverlay = await bridge.getUserSignals();
      } catch {
        shellOverlay = {};
      }
    }
  }

  return {
    ...base,
    ...profileOverrides,
    ...shellOverlay,
    stage,
    skills: Array.from(
      new Set([
        ...(profileOverrides.skills ?? []),
        ...(shellOverlay.skills ?? []),
        ...addedSkills,
      ]),
    ),
    documents: [...uploadedDocs, ...(shellOverlay.documents ?? [])],
    savedOpportunityIds: savedIds ?? base.savedOpportunityIds,
    spendingProfile:
      spendMap?.[stage] ??
      shellOverlay.spendingProfile ??
      profileOverrides.spendingProfile ??
      base.spendingProfile,
  };
}

export function useUserSignals(): {
  signals: UserSignals;
  loading: boolean;
  refresh: () => Promise<void>;
} {
  const [stage] = useLifeStage();
  const [signals, setSignals] = useState<UserSignals>(() => createEmptySignals(stage));
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const next = await readUserSignals(stage);
    setSignals(next);
    setLoading(false);
  }, [stage]);

  useEffect(() => {
    setLoading(true);
    void refresh();
  }, [refresh]);

  useEffect(() => {
    return subscribeWorldEvents((e) => {
      if (e.type === 'skills:add' || e.type === 'stage:change') {
        void refresh();
      }
    });
  }, [refresh]);

  return { signals, loading, refresh };
}
