'use client';

import { useEffect, useState } from 'react';

export interface WebGLCapability {
  can3D: boolean;
  reducedMotion: boolean;
  reason: string;
}

export function useWebGLCapability(): WebGLCapability {
  const [cap, setCap] = useState<WebGLCapability>({
    can3D: false,
    reducedMotion: false,
    reason: 'Checking display capabilities…',
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const wideEnough = window.innerWidth >= 768;
    const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
    const enoughMemory = mem === undefined || mem >= 4;

    let hasWebGL2 = false;
    try {
      const canvas = document.createElement('canvas');
      hasWebGL2 = Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
    } catch {
      hasWebGL2 = false;
    }

    if (!hasWebGL2) {
      setCap({ can3D: false, reducedMotion, reason: 'WebGL unavailable — using 2D canvas' });
    } else if (!wideEnough) {
      setCap({ can3D: false, reducedMotion, reason: 'Compact viewport — using 2D canvas' });
    } else if (reducedMotion) {
      setCap({ can3D: false, reducedMotion, reason: 'Reduced motion enabled — using 2D canvas' });
    } else if (!enoughMemory) {
      setCap({ can3D: false, reducedMotion, reason: 'Low-memory device — using 2D canvas' });
    } else {
      setCap({ can3D: true, reducedMotion, reason: '3D WebGL active' });
    }
  }, []);

  return cap;
}
