'use client';

import ForceGraph2D from 'react-force-graph-2d';
import type { GraphDataModel, GraphNode } from './graphModel';

export default function Graph2D({
  data,
  onSelectNode,
  width,
  height,
}: {
  data: GraphDataModel;
  onSelectNode: (node: GraphNode) => void;
  width: number;
  height: number;
}) {
  return (
    <ForceGraph2D
      width={width}
      height={height}
      graphData={data}
      nodeLabel={(n) => (n as GraphNode).name}
      nodeColor={(n) => (n as GraphNode).color}
      nodeVal={(n) => (n as GraphNode).val}
      linkWidth={(l) => ((l as { highlighted?: boolean }).highlighted ? 3 : 1)}
      linkColor={(l) => ((l as { highlighted?: boolean }).highlighted ? '#F59E0B' : '#94A3B8')}
      backgroundColor="rgba(0,0,0,0)"
      onNodeClick={(n) => onSelectNode(n as GraphNode)}
    />
  );
}
