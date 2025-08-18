'use client';
import { useCallback } from 'react';
import { useEditorStore } from '@/lib/store';

export default function DropZone() {
  const setBg = useEditorStore((s: { setBackground: any; }) => s.setBackground);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (file.type !== 'image/png') { alert('Please drop a PNG image.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => setBg({ dataUrl: reader.result as string, width: img.width, height: img.height });
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  }, [setBg]);

  return (
    <div className="border border-dashed border-slate-600 rounded-2xl p-12 text-center max-w-xl" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
      <h2 className="text-lg font-semibold mb-2">Drop a PNG here</h2>
      <p className="text-sm opacity-75">or use the Upload PNG button on the left panel</p>
    </div>
  );
}
