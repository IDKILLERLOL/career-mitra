import type { LifeStage, OpportunityCategory } from './types';

export interface StageConfig {
  worldAccess: boolean;
  categories: OpportunityCategory[];
  defaultCategory: OpportunityCategory | null;
  badgeColorClass: string;
  dotColorClass: string;
  labelKey: 'stage.child' | 'stage.student' | 'stage.young-pro' | 'stage.adult';
}

/**
 * Single flag governing Adult access to Events & Competitions (Q5 sign-off).
 */
export const ADULT_SEES_EVENTS = true;

export const LIFE_STAGE_MATRIX: Record<LifeStage, StageConfig> = {
  child: {
    worldAccess: false,
    categories: [],
    defaultCategory: null,
    badgeColorClass: 'border-stage-child',
    dotColorClass: 'bg-stage-child',
    labelKey: 'stage.child',
  },
  student: {
    worldAccess: true,
    categories: ['scholarship', 'job', 'course', 'event'],
    defaultCategory: 'scholarship',
    badgeColorClass: 'border-stage-student',
    dotColorClass: 'bg-stage-student',
    labelKey: 'stage.student',
  },
  'young-pro': {
    worldAccess: true,
    categories: ['job', 'course', 'event', 'financial'],
    defaultCategory: 'job',
    badgeColorClass: 'border-stage-young-pro',
    dotColorClass: 'bg-stage-young-pro',
    labelKey: 'stage.young-pro',
  },
  adult: {
    worldAccess: true,
    categories: ADULT_SEES_EVENTS ? ['financial', 'event'] : ['financial'],
    defaultCategory: 'financial',
    badgeColorClass: 'border-stage-adult',
    dotColorClass: 'bg-stage-adult',
    labelKey: 'stage.adult',
  },
};

export function canAccessWorld(stage: LifeStage): boolean {
  return LIFE_STAGE_MATRIX[stage].worldAccess;
}

export function getAllowedCategories(stage: LifeStage): OpportunityCategory[] {
  return LIFE_STAGE_MATRIX[stage].categories;
}

export function getDefaultCategory(stage: LifeStage): OpportunityCategory | null {
  return LIFE_STAGE_MATRIX[stage].defaultCategory;
}
