'use client';
import { useEditorStore } from '@/lib/store';
import { useState } from 'react';
import { DndContext, closestCenter } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import SortableLayer from './SortableLayer';

export default function LayersPanel() {
  const layers = useEditorStore(s => s.layers);
  const orderLayers = useEditorStore(s => s.orderLayers);
  const addText = useEditorStore(s => s.addTextLayer);
  const addCurved = useEditorStore(s => s.addCurvedTextLayer);
  const [activeId, setActiveId] = useState<string | null>(null);

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold">Layers</h3>
        <div className="flex gap-2">
          <button className="rounded-md text-sm px-2 py-1 bg-slate-800 border border-slate-700" onClick={() => addText()}>+ Text</button>
          <button className="rounded-md text-sm px-2 py-1 bg-slate-800 border border-slate-700" onClick={() => addCurved()}>+ Curved</button>
        </div>
      </div>
      <DndContext
        collisionDetection={closestCenter}
        onDragStart={(e) => setActiveId(String(e.active.id))}
        onDragEnd={(e) => {
          const { active, over } = e;
          setActiveId(null);
          if (!over || active.id === over.id) return;
          const oldIndex = layers.findIndex(l => l.id === active.id);
          const newIndex = layers.findIndex(l => l.id === over.id);
          const newOrder = arrayMove(layers, oldIndex, newIndex);
          orderLayers(newOrder.map(l => l.id));
        }}
      >
        <SortableContext items={layers.map(l => l.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {layers.map(layer => <SortableLayer key={layer.id} layer={layer as any} />)}
            {layers.length === 0 && <div className="text-sm opacity-60">No layers yet</div>}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
