'use client';
import { useEditorStore } from '@/lib/store';

export default function HistoryIndicator() {
  const history = useEditorStore((s: { history: any; }) => s.history);
  const pointer = useEditorStore((s: { historyPointer: any; }) => s.historyPointer);
  const total = history.length;
  const current = pointer + 1;
  return (
    <div className="mt-4 p-3 rounded-lg border border-slate-700 bg-slate-800 text-xs">
      <div className="font-semibold mb-1">History</div>
      <div>Step {current} / {total}</div>
      <div className="opacity-70">Min 20 steps retained</div>
    </div>
  );
}
