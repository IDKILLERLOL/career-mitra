'use client';

import type { RouteObject } from '../_shared/router';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { OpportunityDetailPage } from './pages/OpportunityDetailPage';
import { SavedTrackerPage } from './pages/SavedTrackerPage';

export const opportunityRoutes: RouteObject[] = [
  { path: '/opportunities', element: <OpportunitiesPage /> },
  { path: '/opportunities/saved', element: <SavedTrackerPage /> },
  { path: '/opportunities/:id', element: <OpportunityDetailPage /> },
];
