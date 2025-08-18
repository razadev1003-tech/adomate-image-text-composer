'use client';
import { useEditorStore } from '@/lib/store';

export default function TopBar() {
  const exportPNG = useEditorStore((s: { exportPNG: any; }) => s.exportPNG);
  const undo = useEditorStore((s: { undo: any; }) => s.undo);
  const redo = useEditorStore((s: { redo: any; }) => s.redo);
  const canUndo = useEditorStore((s: { canUndo: any; }) => s.canUndo);
  const canRedo = useEditorStore((s: { canRedo: any; }) => s.canRedo);

  return (
    <header className="h-12 border-b border-slate-800 bg-slate-900/70 backdrop-blur flex items-center justify-between px-4">
      <div className="flex items-center gap-2">
        <span className="font-semibold">Image Text Composer</span>
        <span className="text-xs opacity-70">Built for Adomate using Next.js • React Konva • Zustand</span>
      </div>
      <div className="flex items-center gap-2">
        <button className="px-3 py-1 text-sm rounded-md bg-slate-800 border border-slate-700 disabled:opacity-50" onClick={undo} disabled={!canUndo} title="Undo (Ctrl/Cmd+Z)">Undo</button>
        <button className="px-3 py-1 text-sm rounded-md bg-slate-800 border border-slate-700 disabled:opacity-50" onClick={redo} disabled={!canRedo} title="Redo (Shift+Ctrl/Cmd+Z)">Redo</button>
        <button className="px-3 py-1 text-sm rounded-md bg-emerald-700 hover:bg-emerald-600 border border-emerald-500" onClick={exportPNG} title="Export PNG">Export PNG</button>
      </div>
    </header>
  );
}
