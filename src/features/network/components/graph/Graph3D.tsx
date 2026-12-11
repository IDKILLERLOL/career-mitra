'use client';

import ForceGraph3D from 'react-force-graph-3d';
import type { GraphDataModel, GraphNode } from './graphModel';

export default function Graph3D({
  data,
  onSelectNode,
  reducedMotion,
  width,
  height,
}: {
  data: GraphDataModel;
  onSelectNode: (node: GraphNode) => void;
  reducedMotion: boolean;
  width: number;
  height: number;
}) {
  return (
    <ForceGraph3D
      width={width}
      height={height}
      graphData={data}
      nodeLabel={(n) => (n as GraphNode).name}
      nodeColor={(n) => (n as GraphNode).color}
      nodeVal={(n) => (n as GraphNode).val}
      linkWidth={(l) => ((l as { highlighted?: boolean }).highlighted ? 3 : 1)}
      linkColor={(l) => ((l as { highlighted?: boolean }).highlighted ? '#F59E0B' : '#94A3B8')}
      linkDirectionalParticles={(l) => ((l as { highlighted?: boolean }).highlighted && !reducedMotion ? 3 : 0)}
      enableNodeDrag={!reducedMotion}
      cooldownTicks={reducedMotion ? 0 : 80}
      backgroundColor="rgba(0,0,0,0)"
      onNodeClick={(n) => onSelectNode(n as GraphNode)}
    />
  );
}
