'use client';

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Skeleton } from '../../../_shared/ui/Primitives';
import Graph2D from './Graph2D';
import { GraphListView } from './GraphListView';
import type { GraphDataModel, GraphNode } from './graphModel';
import { useWebGLCapability } from './useWebGLCapability';

const LazyGraph3D = lazy(() => import('./Graph3D'));

export function ConnectionGraph({
  data,
  mode,
  onSelectNode,
}: {
  data: GraphDataModel;
  mode: '3d' | '2d' | 'list';
  onSelectNode: (node: GraphNode) => void;
}) {
  const cap = useWebGLCapability();
  const containerRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ width: 720, height: 480 });

  useEffect(() => {
    if (typeof window === 'undefined' || !containerRef.current) return;
    const update = () => {
      if (!containerRef.current) return;
      setDims({
        width: Math.max(300, containerRef.current.clientWidth),
        height: 480,
      });
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  if (mode === 'list') {
    return <GraphListView data={data} onSelectNode={onSelectNode} />;
  }

  const use3D = mode === '3d' && cap.can3D;

  return (
    <div
      ref={containerRef}
      className="w-full h-[480px] rounded-md border border-cm-border bg-cm-surface overflow-hidden relative"
    >
      {use3D ? (
        <Suspense fallback={<Skeleton className="w-full h-full" />}>
          <LazyGraph3D
            data={data}
            onSelectNode={onSelectNode}
            reducedMotion={cap.reducedMotion}
            width={dims.width}
            height={dims.height}
          />
        </Suspense>
      ) : (
        <Graph2D
          data={data}
          onSelectNode={onSelectNode}
          width={dims.width}
          height={dims.height}
        />
      )}
    </div>
  );
}
