'use client';

/**
 * Router adapter so all feature components stay Next.js App Router drop-in ready.
 * When migrating to Next.js, swap this single file's exports for `next/link` & `next/navigation`.
 */
export {
  Link,
  Outlet,
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
  useLocation,
  type RouteObject,
} from 'react-router-dom';
