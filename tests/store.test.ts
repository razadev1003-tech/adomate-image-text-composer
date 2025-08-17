import { describe, it, expect, beforeEach } from 'vitest';
import { useEditorStore } from '@/lib/store';

function resetStore() {
  useEditorStore.setState({
    background: null,
    layers: [],
    selectedIds: [],
    history: [],
    historyPointer: -1,
    canUndo: false,
    canRedo: false,
    customFonts: []
  } as any);
  try { localStorage.clear(); } catch {}
}

describe('editor store', () => {
  beforeEach(() => resetStore());

  it('adds and updates a text layer, then undo works', () => {
    const s = useEditorStore.getState();
    s.addTextLayer();
    let state = useEditorStore.getState();
    expect(state.layers.length).toBe(1);
    const id = state.layers[0].id;
    s.updateLayer([id], { fontSize: 48 });
    state = useEditorStore.getState();
    expect(state.layers[0].fontSize).toBe(48);
    s.undo();
    state = useEditorStore.getState();
    expect(state.layers[0].fontSize).toBe(40);
  });

  it('reorders layers', () => {
    const s = useEditorStore.getState();
    s.addTextLayer(); s.addTextLayer(); s.addTextLayer();
    let ids = useEditorStore.getState().layers.map(l => l.id);
    const newOrder = [ids[2], ids[0], ids[1]];
    s.orderLayers(newOrder);
    ids = useEditorStore.getState().layers.map(l => l.id);
    expect(ids[0]).toBe(newOrder[0]);
  });

  it('duplicate layer creates a shifted copy', () => {
    const s = useEditorStore.getState();
    s.addTextLayer();
    const first = useEditorStore.getState().layers[0];
    s.duplicateLayer(first.id);
    const layers = useEditorStore.getState().layers;
    expect(layers.length).toBe(2);
    const dup = layers.find(l => l.id !== first.id)!;
    expect(dup.x).toBe(first.x + 20);
    expect(dup.y).toBe(first.y + 20);
  });

  it('nudge moves selected layers', () => {
    const s = useEditorStore.getState();
    s.addTextLayer();
    const id = useEditorStore.getState().layers[0].id;
    useEditorStore.setState({ selectedIds: [id] });
    s.nudgeSelection('ArrowRight', 10);
    const after = useEditorStore.getState().layers[0];
    expect(after.x).toBe(50);
  });

  it('registerCustomFont stores the family', () => {
    const s = useEditorStore.getState();
    s.registerCustomFont('Custom-Foo');
    expect(useEditorStore.getState().customFonts).toContain('Custom-Foo');
  });
});
