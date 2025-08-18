'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
    Background,
    Layer,
    TextLayer,
    CurvedTextLayer,
} from './types';

type Snapshot = {
    background: Background | null;
    layers: Layer[];
    selectedIds: string[];
};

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
    nudgeSelection: (
        dir: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight',
        amt: number
    ) => void;
    resetAll: () => void;
    undo: () => void;
    redo: () => void;
    exportPNG: () => void;
    registerCustomFont: (family: string) => void;
};

const baseLayer = (): Omit<TextLayer, 'text' | 'kind'> => ({
    // NOTE: no `kind` here (we set it in the concrete layer creators)
    id: Math.random().toString(36).slice(2),
    x: 40,
    y: 40,
    width: 360,
    height: 80,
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
    locked: false,
});

const defaultText = (): TextLayer => ({
    ...baseLayer(),
    kind: 'text',
    text: 'Double-click to edit',
});

const defaultCurved = (): CurvedTextLayer => ({
    ...(baseLayer() as any),
    kind: 'curved',
    text: 'Curved text',
    radius: 200,
    startAngle: -60,
    endAngle: 60,
});

function cloneSnapshot(s: Snapshot): Snapshot {
    return {
        background: s.background ? { ...s.background } : null,
        layers: s.layers.map((l) => ({ ...l })),
        selectedIds: [...s.selectedIds],
    };
}

const historyLimit = 50;

export const useEditorStore = create<State & Actions>()(
    persist(
        (set, get) => {
            // keep this helper inside the closure (no need to put it on the store)
            const pushHistory = () => {
                const { history, historyPointer } = get();
                const snap: Snapshot = cloneSnapshot({
                    background: get().background,
                    layers: get().layers,
                    selectedIds: get().selectedIds,
                });
                const newHistory = history.slice(0, historyPointer + 1);
                newHistory.push(snap);
                if (newHistory.length > historyLimit) newHistory.shift();
                const newPointer = newHistory.length - 1;
                set({
                    history: newHistory,
                    historyPointer: newPointer,
                    canUndo: newPointer > 0,
                    canRedo: false,
                });
            };

            return {
                background: null,
                layers: [],
                selectedIds: [],
                history: [],
                historyPointer: -1,
                canUndo: false,
                canRedo: false,
                customFonts: [],

                setBackground(bg) {
                    set({ background: bg });
                    pushHistory();
                },

                addTextLayer() {
                    set({ layers: [defaultText(), ...get().layers] });
                    pushHistory();
                },

                addCurvedTextLayer() {
                    set({ layers: [defaultCurved(), ...get().layers] });
                    pushHistory();
                },

                updateLayer(ids, patch) {
                    set({
                        layers: get().layers.map((l) =>
                            ids.includes(l.id) ? ({ ...l, ...patch } as Layer) : l
                        ),
                    });
                    pushHistory();
                },

                removeLayer(id) {
                    set({
                        layers: get().layers.filter((l) => l.id !== id),
                        selectedIds: get().selectedIds.filter((s) => s !== id),
                    });
                    pushHistory();
                },

                duplicateLayer(id) {
                    const src = get().layers.find((l) => l.id === id);
                    if (!src) return;
                    const dup: Layer = {
                        ...(src as any),
                        id: Math.random().toString(36).slice(2),
                        x: src.x + 20,
                        y: src.y + 20,
                    };
                    set({ layers: [dup, ...get().layers] });
                    pushHistory();
                },

                orderLayers(orderedIds) {
                    const byId = new Map(get().layers.map((l) => [l.id, l]));
                    const ordered = orderedIds
                        .map((id) => byId.get(id))
                        .filter(Boolean) as Layer[];
                    set({ layers: ordered });
                    pushHistory();
                },

                selectOnly(id) {
                    set({ selectedIds: [id] });
                },
                selectAdd(id) {
                    const sel = new Set(get().selectedIds);
                    if (sel.has(id)) sel.delete(id);
                    else sel.add(id);
                    set({ selectedIds: Array.from(sel) });
                },
                selectAll() {
                    set({ selectedIds: get().layers.map((l) => l.id) });
                },
                clearSelection() {
                    set({ selectedIds: [] });
                },

                toggleLock(id) {
                    set({
                        layers: get().layers.map((l) =>
                            l.id === id ? ({ ...l, locked: !l.locked } as Layer) : l
                        ),
                    });
                    pushHistory();
                },

                nudgeSelection(dir, amt) {
                    const ids = get().selectedIds;
                    if (ids.length === 0) return;
                    const delta = { x: 0, y: 0 };
                    if (dir === 'ArrowUp') delta.y = -amt;
                    if (dir === 'ArrowDown') delta.y = amt;
                    if (dir === 'ArrowLeft') delta.x = -amt;
                    if (dir === 'ArrowRight') delta.x = amt;
                    set({
                        layers: get().layers.map((l) =>
                            ids.includes(l.id)
                                ? ({ ...l, x: l.x + delta.x, y: l.y + delta.y } as Layer)
                                : l
                        ),
                    });
                    pushHistory();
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
                        customFonts: [],
                    });
                    if (typeof window !== 'undefined') {
                        try {
                            localStorage.removeItem('editor-store');
                        } catch {}
                    }
                },

                undo() {
                    const { history, historyPointer } = get();
                    if (historyPointer <= 0) return;
                    const newPointer = historyPointer - 1;
                    const snap = history[newPointer];
                    set({
                        ...cloneSnapshot(snap),
                        historyPointer: newPointer,
                        canUndo: newPointer > 0,
                        canRedo: true,
                    });
                },

                redo() {
                    const { history, historyPointer } = get();
                    if (historyPointer >= history.length - 1) return;
                    const newPointer = historyPointer + 1;
                    const snap = history[newPointer];
                    set({
                        ...cloneSnapshot(snap),
                        historyPointer: newPointer,
                        canUndo: true,
                        canRedo: newPointer < history.length - 1,
                    });
                },

                async exportPNG() {
                    const bg = get().background;
                    if (!bg) {
                        alert('No background image.');
                        return;
                    }
                    try {
                        const off = document.createElement('canvas');
                        off.width = bg.width;
                        off.height = bg.height;
                        const ctx = off.getContext('2d')!;
                        const img = new Image();
                        img.src = bg.dataUrl;
                        await img.decode();
                        ctx.drawImage(img, 0, 0, bg.width, bg.height);

                        // draw layers from bottom to top
                        for (const l of get().layers.slice().reverse()) {
                            if (l.kind === 'text') {
                                const t = l as TextLayer;
                                ctx.save();
                                ctx.translate(t.x + t.width / 2, t.y + t.height / 2);
                                ctx.rotate((t.rotation * Math.PI) / 180);
                                ctx.globalAlpha = t.opacity;
                                ctx.font = `${t.fontWeight} ${t.fontSize}px "${t.fontFamily}"`;
                                ctx.fillStyle = t.color;
                                ctx.textAlign = t.align as CanvasTextAlign;
                                ctx.textBaseline = 'top';
                                if (t.shadow) {
                                    ctx.shadowBlur = t.shadowBlur || 0;
                                    ctx.shadowColor = t.shadowColor || '#000';
                                }
                                const lines = t.text.split('\n');
                                const lineHeightPx = t.fontSize * (t.lineHeight || 1.2);
                                const startX =
                                    t.align === 'center' ? 0 : t.align === 'right' ? t.width / 2 : -t.width / 2;
                                let y = -t.height / 2;
                                for (const line of lines) {
                                    if (t.letterSpacing) {
                                        let x = startX;
                                        for (const ch of line) {
                                            ctx.fillText(ch, x, y);
                                            x += ctx.measureText(ch).width + t.letterSpacing;
                                        }
                                    } else {
                                        ctx.fillText(line, startX, y, t.width);
                                    }
                                    y += lineHeightPx;
                                }
                                ctx.restore();
                            } else {
                                const c = l as CurvedTextLayer;
                                const radius = c.radius;
                                const start = (c.startAngle * Math.PI) / 180;
                                const end = (c.endAngle * Math.PI) / 180;
                                const clockwise = end >= start;
                                const centerX = c.x + c.width / 2;
                                const centerY = c.y + c.height / 2;

                                ctx.save();
                                ctx.globalAlpha = c.opacity;
                                ctx.font = `${c.fontWeight} ${c.fontSize}px "${c.fontFamily}"`;
                                ctx.fillStyle = c.color;
                                ctx.textBaseline = 'middle';

                                const totalAngle = clockwise ? end - start : start - end;
                                let totalWidth = 0;
                                for (const ch of c.text) totalWidth += ctx.measureText(ch).width + c.letterSpacing;
                                const anglePerPx = totalAngle / Math.max(1, totalWidth);

                                let accAngle = start;
                                for (const ch of c.text) {
                                    const w = ctx.measureText(ch).width + c.letterSpacing;
                                    const charAngle = w * anglePerPx;
                                    const mid = accAngle + (clockwise ? charAngle / 2 : -charAngle / 2);
                                    const x = centerX + radius * Math.cos(mid);
                                    const y = centerY + radius * Math.sin(mid);
                                    ctx.save();
                                    ctx.translate(x, y);
                                    ctx.rotate(mid + Math.PI / 2);
                                    ctx.fillText(ch, 0, 0);
                                    ctx.restore();
                                    accAngle = clockwise ? accAngle + charAngle : accAngle - charAngle;
                                }

                                ctx.restore();
                            }
                        }

                        const data = off.toDataURL('image/png');
                        const a = document.createElement('a');
                        a.href = data;
                        a.download = 'image-text-composition.png';
                        a.click();
                    } catch {
                        alert('Export failed.');
                    }
                },

                registerCustomFont(family) {
                    const list = get().customFonts;
                    if (!list.includes(family)) set({ customFonts: [...list, family] });
                },
            };
        },
        {
            name: 'editor-store',
            storage:
                typeof window !== 'undefined'
                    ? createJSONStorage(() => localStorage)
                    : undefined,
            skipHydration: true,
            partialize: (state) => ({
                background: state.background,
                layers: state.layers,
                selectedIds: state.selectedIds,
                customFonts: state.customFonts,
            }),
            onRehydrateStorage: () => (state) => {
                // optional post-hydration hook
                void state;
            },
        }
    )
);