'use client';

import dynamic from 'next/dynamic';
import { useState, useEffect } from 'react';
import { useEditorStore } from '@/lib/store';
import TopBar from '@/components/TopBar';
import LayersPanel from '@/components/LayersPanel';
import PropertiesPanel from '@/components/PropertiesPanel';
import DropZone from '@/components/DropZone';
import HistoryIndicator from '@/components/HistoryIndicator';
import FontUploader from '@/components/FontUploader';

const CanvasEditor = dynamic(() => import('@/components/CanvasEditor'), { ssr: false });

export default function Page() {
  const bg = useEditorStore((s: { background: any; }) => s.background);
  const reset = useEditorStore((s: { resetAll: any; }) => s.resetAll);
  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 1024);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  return (
    <div className="flex flex-col h-screen">
      <TopBar />
      {!isDesktop && (
        <div className="flex-1 grid place-items-center p-8">
          <div className="max-w-xl text-center space-y-4">
            <h1 className="text-2xl font-semibold">Desktop only</h1>
            <p>Please open this editor on a desktop/laptop device (≥1024px).</p>
          </div>
        </div>
      )}
      {isDesktop && (
        <div className="flex flex-1 overflow-hidden">
          <aside className="w-72 border-r border-slate-700 bg-[var(--panel)] overflow-y-auto scroll-thin">
            <div className="p-4 space-y-4">
              <button
                className="w-full rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 py-2 text-sm"
                onClick={() => document.getElementById('bg-file')?.click()}
              >
                Upload PNG
              </button>
              <input
                id="bg-file"
                type="file"
                accept="image/png"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const img = new Image();
                    img.onload = () => {
                      useEditorStore.getState().setBackground({
                        dataUrl: reader.result as string,
                        width: img.width,
                        height: img.height
                      });
                    };
                    img.src = reader.result as string;
                  };
                  reader.readAsDataURL(file);
                }}
              />
              <FontUploader />
              <LayersPanel />
              <HistoryIndicator />
              <button
                className="w-full rounded-xl bg-red-700 hover:bg-red-600 border border-red-500 py-2 text-sm"
                onClick={() => { if (confirm('Clear saved design and reset the editor?')) reset(); }}
              >
                Reset design
              </button>
            </div>
          </aside>

          <main className="flex-1 grid grid-cols-[1fr_320px]">
            <div className="relative bg-slate-950">
              {!bg && (
                <div className="absolute inset-0 grid place-items-center">
                  <DropZone />
                </div>
              )}
              <CanvasEditor />
            </div>
            <aside className="border-l border-slate-700 bg-[var(--panel-2)] overflow-y-auto scroll-thin">
              <PropertiesPanel />
            </aside>
          </main>
        </div>
      )}
    </div>
  );
}
