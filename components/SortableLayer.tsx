'use client';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useEditorStore } from '@/lib/store';
import clsx from 'classnames';

export default function SortableLayer({ layer }: { layer: any }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: layer.id });
  const select = useEditorStore((s: { selectOnly: any; }) => s.selectOnly);
  const toggleLock = useEditorStore((s: { toggleLock: any; }) => s.toggleLock);
  const removeLayer = useEditorStore((s: { removeLayer: any; }) => s.removeLayer);
  const duplicateLayer = useEditorStore((s: { duplicateLayer: any; }) => s.duplicateLayer);
  const isSelected = useEditorStore((s: { selectedIds: string | any[]; }) => s.selectedIds.includes(layer.id));

  const style: React.CSSProperties = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={clsx('flex items-center justify-between rounded-lg border px-3 py-2 text-sm',
        isSelected ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-700 bg-slate-800',
        isDragging && 'opacity-70')}
      onClick={() => select(layer.id)}
    >
      <div className="flex items-center gap-2 min-w-0">
        <div className="cursor-grab" {...attributes} {...listeners} title="Drag to reorder">≡</div>
        <div className="truncate">{layer.text || (layer.kind === 'curved' ? 'Curved text' : 'Text')}</div>
        <span className="text-[10px] opacity-60 capitalize">({layer.kind})</span>
      </div>
      <div className="flex items-center gap-2">
        <button className={clsx('px-2 py-0.5 rounded border', layer.locked ? 'border-yellow-500 text-yellow-400' : 'border-slate-600')}
          onClick={(e) => { e.stopPropagation(); toggleLock(layer.id); }} title={layer.locked ? 'Unlock' : 'Lock'}>🔒</button>
        <button className="px-2 py-0.5 rounded border border-slate-600" onClick={(e) => { e.stopPropagation(); duplicateLayer(layer.id); }} title="Duplicate">⧉</button>
        <button className="px-2 py-0.5 rounded border border-red-500 text-red-400" onClick={(e) => { e.stopPropagation(); removeLayer(layer.id); }} title="Delete">✕</button>
      </div>
    </div>
  );
}
