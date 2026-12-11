'use client';

import type { GraphDataModel, GraphNode } from './graphModel';
import { Badge, Card } from '../../../_shared/ui/Primitives';

export function GraphListView({
  data,
  onSelectNode,
}: {
  data: GraphDataModel;
  onSelectNode: (node: GraphNode) => void;
}) {
  const peopleNodes = data.nodes.filter((n) => n.kind === 'person');

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {peopleNodes.map((node) => (
        <Card key={node.id} padding="md" className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onSelectNode(node)}
              className="cm-focus-ring text-left font-headline text-headline-sm text-cm-text hover:text-cm-primary"
            >
              {node.name}
            </button>
            {node.person && (
              <p className="font-body text-body-md text-cm-muted truncate">
                {node.person.role}
                {node.person.company ? ` @ ${node.person.company}` : ''}
              </p>
            )}
          </div>
          {node.domain && <Badge>{node.domain}</Badge>}
        </Card>
      ))}
    </div>
  );
}
