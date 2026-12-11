'use client';

import type { RouteObject } from '../_shared/router';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { OpportunityDetailPage } from './pages/OpportunityDetailPage';
import { SavedTrackerPage } from './pages/SavedTrackerPage';

export const opportunityRoutes: RouteObject[] = [
  { path: '/world/opportunities', element: <OpportunitiesPage /> },
  { path: '/world/opportunities/saved', element: <SavedTrackerPage /> },
  { path: '/world/opportunities/:id', element: <OpportunityDetailPage /> },
];
