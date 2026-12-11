'use client';

import type { RouteObject } from '../_shared/router';
import { CollaborationBoardPage } from './pages/CollaborationBoardPage';
import { GraphPage } from './pages/GraphPage';
import { NetworkOpportunitiesPage } from './pages/NetworkOpportunitiesPage';
import { NetworkPage } from './pages/NetworkPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { SmartNetworkingPage } from './pages/SmartNetworkingPage';

export const networkRoutes: RouteObject[] = [
  { path: '/network', element: <NetworkPage /> },
  { path: '/network/board', element: <CollaborationBoardPage /> },
  { path: '/network/opportunities', element: <NetworkOpportunitiesPage /> },
  { path: '/network/smart', element: <SmartNetworkingPage /> },
  { path: '/network/map', element: <GraphPage /> },
  { path: '/network/privacy', element: <PrivacyPage /> },
];
