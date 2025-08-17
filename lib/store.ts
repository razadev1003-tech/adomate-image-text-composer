'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Background, Layer, TextLayer, CurvedTextLayer } from './types';

type Snapshot = { background: Background | null; layers: Layer[]; selectedIds: string[] };

type State = Snapshot & {
  history: Snapshot[];
  historyPointer: number;
  canUndo: boolean;
  canRedo: boolean;
  customFonts: string[];
};

type Actions = {
  setBackground: (bg: Background) => void;
  addTextLayer: () => void;
  addCurvedTextLayer: () => void;
  updateLayer: (ids: string[], patch: Partial<Layer>) => void;
  removeLayer: (id: string) => void;
  duplicateLayer: (id: string) => void;
  orderLayers: (orderedIds: string[]) => void;
  selectOnly: (id: string) => void;
  selectAdd: (id: string) => void;
  selectAll: () => void;
  clearSelection: () => void;
  toggleLock: (id: string) => void;
  nudgeSelection: (dir: 'ArrowUp'|'ArrowDown'|'ArrowLeft'|'ArrowRight', amt: number) => void;
  resetAll: () => void;
  undo: () => void;
  redo: () => void;
  exportPNG: () => void;
  registerCustomFont: (family: string) => void;
};

const baseLayer = (): Omit<TextLayer, 'text'|'kind'> => ({
  id: Math.random().toString(36).slice(2),
  kind: 'text' as const,
  x: 40, y: 40,
  width: 360, height: 80,
  rotation: 0,
  opacity: 1,
  fontFamily: 'Inter',
  fontSize: 40,
  fontWeight: 700,
  color: '#ffffff',
  align: 'left',
  lineHeight: 1.2,
  letterSpacing: 0,
  shadow: false,
  shadowBlur: 0,
  shadowColor: '#000000',
  locked: false
});

const defaultText = (): TextLayer => ({
  ...baseLayer(),
  text: 'Double-click to edit',
  kind: 'text'
});

const defaultCurved = (): CurvedTextLayer => ({
  ...(baseLayer() as any),
  text: 'Curved text',
  kind: 'curved',
  radius: 200,
  startAngle: -60,
  endAngle: 60
});

function cloneSnapshot(s: Snapshot): Snapshot {
  return {
    background: s.background ? { ...s.background } : null,
    layers: s.layers.map(l => ({ ...l })),
    selectedIds: [...s.selectedIds]
  };
}

const historyLimit = 50;

export const useEditorStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      background: null,
      layers: [],
      selectedIds: [],

      history: [],
      historyPointer: -1,
      canUndo: false,
      canRedo: false,

      customFonts: [],

      pushHistory() {
        const { history, historyPointer } = get() as any;
        const snap: Snapshot = cloneSnapshot({
          background: get().background,
          layers: get().layers,
          selectedIds: get().selectedIds
        });
        const newHistory = history.slice(0, historyPointer + 1);
        newHistory.push(snap);
        if (newHistory.length > historyLimit) newHistory.shift();
        const newPointer = newHistory.length - 1;
        set({ history: newHistory, historyPointer: newPointer, canUndo: newPointer > 0, canRedo: false });
      },

      setBackground(bg) {
        set({ background: bg }, false, 'setBackground');
        (get() as any).pushHistory();
      },

      addTextLayer() {
        set({ layers: [defaultText(), ...get().layers] }, false, 'addTextLayer');
        (get() as any).pushHistory();
      },

      addCurvedTextLayer() {
        set({ layers: [defaultCurved(), ...get().layers] }, false, 'addCurvedTextLayer');
        (get() as any).pushHistory();
      },

      updateLayer(ids, patch) {
        set({
          layers: get().layers.map(l => ids.includes(l.id) ? ({ ...l, ...patch }) as Layer : l)
        }, false, 'updateLayer');
        (get() as any).pushHistory();
      },

      removeLayer(id) {
        set({ layers: get().layers.filter(l => l.id !== id), selectedIds: get().selectedIds.filter(s => s !== id) }, false, 'removeLayer');
        (get() as any).pushHistory();
      },

      duplicateLayer(id) {
        const src = get().layers.find(l => l.id === id);
        if (!src) return;
        const dup = { ...src, id: Math.random().toString(36).slice(2), x: src.x + 20, y: src.y + 20 } as Layer;
        set({ layers: [dup, ...get().layers] }, false, 'duplicateLayer');
        (get() as any).pushHistory();
      },

      orderLayers(orderedIds) {
        const map = new Map(get().layers.map(l => [l.id, l]));
        const ordered = orderedIds.map(id => map.get(id)!).filter(Boolean) as Layer[];
        set({ layers: ordered }, false, 'orderLayers');
        (get() as any).pushHistory();
      },

      selectOnly(id) { set({ selectedIds: [id] }); },
      selectAdd(id) {
        const sel = new Set(get().selectedIds);
        if (sel.has(id)) sel.delete(id); else sel.add(id);
        set({ selectedIds: Array.from(sel) });
      },
      selectAll() { set({ selectedIds: get().layers.map(l => l.id) }); },
      clearSelection() { set({ selectedIds: [] }); },
      toggleLock(id) {
        set({ layers: get().layers.map(l => l.id === id ? { ...l, locked: !l.locked } as Layer : l) }, false, 'toggleLock');
        (get() as any).pushHistory();
      },
      nudgeSelection(dir, amt) {
        const ids = get().selectedIds;
        if (ids.length === 0) return;
        const delta = { x: 0, y: 0 };
        if (dir === 'ArrowUp') delta.y = -amt;
        if (dir === 'ArrowDown') delta.y = amt;
        if (dir === 'ArrowLeft') delta.x = -amt;
        if (dir === 'ArrowRight') delta.x = amt;
        set({ layers: get().layers.map(l => ids.includes(l.id) ? { ...l, x: l.x + delta.x, y: l.y + delta.y } as Layer : l) }, false, 'nudgeSelection');
        (get() as any).pushHistory();
      },

      resetAll() {
        set({
          background: null,
          layers: [],
          selectedIds: [],
          history: [],
          historyPointer: -1,
          canUndo: false,
          canRedo: false,
          customFonts: []
        });
        try { localStorage.removeItem('editor-store'); } catch {}
      },

      undo() {
        const { history, historyPointer } = get();
        if (historyPointer <= 0) return;
        const newPointer = historyPointer - 1;
        const snap = history[newPointer];
        set({ ...cloneSnapshot(snap), historyPointer: newPointer, canUndo: newPointer > 0, canRedo: true });
      },

      redo() {
        const { history, historyPointer } = get();
        if (historyPointer >= history.length - 1) return;
        const newPointer = historyPointer + 1;
        const snap = history[newPointer];
        set({ ...cloneSnapshot(snap), historyPointer: newPointer, canUndo: true, canRedo: newPointer < history.length - 1 });
      },

      async exportPNG() {
        const bg = get().background;
        if (!bg) { alert('No background image.'); return; }
        try {
          const off = document.createElement('canvas');
          off.width = bg.width; off.height = bg.height;
          const ctx = off.getContext('2d')!;
          const img = new Image();
          img.src = bg.dataUrl; await img.decode();
          ctx.drawImage(img, 0, 0, bg.width, bg.height);

          for (const l of get().layers.slice().reverse()) {
            if (l.kind === 'text') {
              ctx.save();
              ctx.translate(l.x + (l.width/2), l.y + (l.height/2));
              ctx.rotate((l.rotation * Math.PI) / 180);
              ctx.globalAlpha = l.opacity;
              ctx.font = `${l.fontWeight} ${l.fontSize}px "${l.fontFamily}"`;
              ctx.fillStyle = l.color;
              ctx.textAlign = l.align as CanvasTextAlign;
              ctx.textBaseline = 'top';
              if ((l as any).shadow) { ctx.shadowBlur = (l as any).shadowBlur || 0; ctx.shadowColor = (l as any).shadowColor || '#000'; }
              const lines = (l as any).text.split('\n');
              const lineHeightPx = (l as any).fontSize * ((l as any).lineHeight || 1.2);
              const startX = (l as any).align === 'center' ? 0 : (l as any).align === 'right' ? (l.width/2) : -(l.width/2);
              let y = -(l.height/2);
              for (const line of lines) {
                if ((l as any).letterSpacing) {
                  let x = startX;
                  for (const ch of line) { ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + (l as any).letterSpacing; }
                } else {
                  ctx.fillText(line, startX, y, l.width);
                }
                y += lineHeightPx;
              }
              ctx.restore();
            } else if (l.kind === 'curved') {
              const radius = (l as any).radius;
              const start = ((l as any).startAngle) * Math.PI/180;
              const end = ((l as any).endAngle) * Math.PI/180;
              const clockwise = end >= start;
              const text = (l as any).text;
              ctx.save();
              ctx.globalAlpha = l.opacity;
              ctx.font = `${l.fontWeight} ${l.fontSize}px "${l.fontFamily}"`;
              ctx.fillStyle = l.color;
              ctx.textBaseline = 'middle';
              const totalAngle = clockwise ? (end - start) : (start - end);
              const centerX = l.x + l.width/2;
              const centerY = l.y + l.height/2;
              let totalWidth = 0;
              for (const ch of text) totalWidth += ctx.measureText(ch).width + (l as any).letterSpacing;
              const anglePerPx = totalAngle / Math.max(1, totalWidth);
              let accAngle = start;
              for (const ch of text) {
                const w = ctx.measureText(ch).width + (l as any).letterSpacing;
                const charAngle = w * anglePerPx;
                const mid = accAngle + (clockwise ? charAngle/2 : -charAngle/2);
                const x = centerX + radius * Math.cos(mid);
                const y = centerY + radius * Math.sin(mid);
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(mid + Math.PI/2);
                ctx.fillText(ch, 0, 0);
                ctx.restore();
                accAngle = clockwise ? accAngle + charAngle : accAngle - charAngle;
              }
              ctx.restore();
            }
          }
          const data = off.toDataURL('image/png');
          const a = document.createElement('a');
          a.href = data; a.download = 'image-text-composition.png'; a.click();
        } catch {
          alert('Export failed.');
        }
      },

      registerCustomFont(family) {
        const list = get().customFonts;
        if (!list.includes(family)) set({ customFonts: [...list, family] });
      }
    }),
    {
      name: 'editor-store',
      partialize: (state) => ({ background: state.background, layers: state.layers, selectedIds: state.selectedIds, customFonts: state.customFonts }),
      onRehydrateStorage: () => (state) => { (state as any)?.pushHistory?.(); }
    }
  )
) as any;
