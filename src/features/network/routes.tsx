'use client';

import type { RouteObject } from '../_shared/router';
import { CollaborationBoardPage } from './pages/CollaborationBoardPage';
import { GraphPage } from './pages/GraphPage';
import { NetworkOpportunitiesPage } from './pages/NetworkOpportunitiesPage';
import { NetworkPage } from './pages/NetworkPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { SmartNetworkingPage } from './pages/SmartNetworkingPage';

export const networkRoutes: RouteObject[] = [
  { path: '/world/people', element: <NetworkPage /> },
  { path: '/world/board', element: <CollaborationBoardPage /> },
  { path: '/world/network-opportunities', element: <NetworkOpportunitiesPage /> },
  { path: '/world/smart', element: <SmartNetworkingPage /> },
  { path: '/world/map', element: <GraphPage /> },
  { path: '/world/privacy', element: <PrivacyPage /> },
];
