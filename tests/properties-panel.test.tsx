import { describe, it, expect, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { screen, fireEvent } from '@testing-library/dom';
import PropertiesPanel from '@/components/PropertiesPanel';
import { useEditorStore } from '@/lib/store';

function prepOneLayer() {
  useEditorStore.setState({
    background: null,
    layers: [{
      id: 'a',
      kind: 'text',
      text: 'Hello',
      x: 40, y: 40, width: 360, height: 80, rotation: 0, opacity: 1, locked: false,
      fontFamily: 'Inter', fontSize: 40, fontWeight: 700, color: '#ffffff',
      align: 'left', lineHeight: 1.2, letterSpacing: 0, shadow: false, shadowBlur: 0, shadowColor: '#000000'
    }],
    selectedIds: ['a'],
    history: [], historyPointer: -1, canUndo: false, canRedo: false,
    customFonts: []
  } as any);
}

describe('PropertiesPanel', () => {
  beforeEach(() => prepOneLayer());

  it('renders and updates font size', () => {
    render(<PropertiesPanel />);
    expect(screen.getByText('Properties')).toBeInTheDocument();
    const sizeInput = screen.getByDisplayValue('40') as HTMLInputElement;
    fireEvent.change(sizeInput, { target: { value: '52' } });
    const state = useEditorStore.getState();
    expect(state.layers[0].fontSize).toBe(52);
  });
});
