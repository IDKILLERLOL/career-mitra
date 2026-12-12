import type { Transition } from 'motion/react';

/**
 * Shared Motion configuration for sidebar and button animations.
 * Restricted to GPU-friendly `transform` and `opacity` properties.
 */

export const SPRING_DEFAULT: Transition = {
  type: 'spring',
  stiffness: 350,
  damping: 28,
};

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
};

export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
