'use client';

import { Navigate } from 'react-router-dom';
import type { RouteObject } from '../_shared/router';
import { NetworkPage } from './pages/NetworkPage';

export const networkRoutes: RouteObject[] = [
  { path: '/network', element: <NetworkPage /> },
  { path: '/network/privacy', element: <Navigate to="/app/profile" replace /> },
  { path: '/network/*', element: <Navigate to="/network" replace /> },
];
