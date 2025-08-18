'use client';
import { useEffect, useMemo, useState } from 'react';
import { useEditorStore } from '@/lib/store';

export default function PropertiesPanel() {
  const selectedIds = useEditorStore((s: { selectedIds: any; }) => s.selectedIds);
  const layers = useEditorStore((s: { layers: any; }) => s.layers);
  const update = useEditorStore((s: { updateLayer: any; }) => s.updateLayer);
  const multi = selectedIds.length > 1;
  const customFonts = useEditorStore((s: { customFonts: any; }) => s.customFonts);

  const selected = useMemo(() => layers.filter((l: { id: any; }) => selectedIds.includes(l.id)), [layers, selectedIds]);
  const layer: any = selected[0];

  const [fonts, setFonts] = useState<{family: string, variants: string[], category: string}[]>([]);
  useEffect(() => {
    fetch('/api/fonts').then(r => r.json()).then(d => { if (d.families) setFonts(d.families); }).catch(() => {});
  }, []);

  if (!layer) {
    return (
      <div className="p-4 space-y-4">
        <h3 className="font-semibold">Properties</h3>
        <p className="text-sm opacity-70">Select a layer to edit its properties.</p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Properties</h3>
        {multi && <div className="text-xs opacity-70">{selected.length} selected</div>}
      </div>
      <div className="text-xs opacity-70 capitalize">Type: {layer.kind}</div>

      <div className="space-y-3 text-sm">
        <div>
          <label className="block opacity-80 mb-1">Text</label>
          <textarea className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1" rows={3} value={layer.text}
            onChange={(e) => update(selectedIds, { text: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block opacity-80 mb-1">Font</label>
            <select className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1" value={layer.fontFamily}
              onChange={(e) => update(selectedIds, { fontFamily: e.target.value })}>
              {[layer.fontFamily, ...customFonts, ...fonts.map(f => f.family)].filter((v, i, a) => a.indexOf(v) === i).slice(0, 700).map(f => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block opacity-80 mb-1">Weight</label>
            <select className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1" value={layer.fontWeight}
              onChange={(e) => update(selectedIds, { fontWeight: parseInt(e.target.value, 10) })}>
              {[100,200,300,400,500,600,700,800,900].map((w:number) => (<option key={w} value={w}>{w}</option>))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block opacity-80 mb-1">Size</label>
            <input type="number" className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1" value={layer.fontSize} min={6} max={512}
              onChange={(e) => update(selectedIds, { fontSize: parseInt(e.target.value || '0', 10) })} />
          </div>
          <div>
            <label className="block opacity-80 mb-1">Opacity</label>
            <input type="range" min={0} max={1} step={0.01} value={layer.opacity} onChange={(e) => update(selectedIds, { opacity: parseFloat(e.target.value) })} />
          </div>
          <div>
            <label className="block opacity-80 mb-1">Color</label>
            <input type="color" className="w-full h-9 bg-slate-900 border border-slate-700 rounded-md" value={layer.color}
              onChange={(e) => update(selectedIds, { color: e.target.value })} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block opacity-80 mb-1">Align</label>
            <select className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1" value={layer.align}
              onChange={(e) => update(selectedIds, { align: e.target.value as any })}>
              <option>left</option><option>center</option><option>right</option>
            </select>
          </div>
          <div>
            <label className="block opacity-80 mb-1">Line Height</label>
            <input type="number" step="0.05" className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1" value={layer.lineHeight}
              onChange={(e) => update(selectedIds, { lineHeight: parseFloat(e.target.value || '1') })} />
          </div>
          <div>
            <label className="block opacity-80 mb-1">Letter Spacing</label>
            <input type="number" step="0.1" className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1" value={layer.letterSpacing}
              onChange={(e) => update(selectedIds, { letterSpacing: parseFloat(e.target.value || '0') })} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="flex items-center gap-2">
            <input id="shadow" type="checkbox" checked={!!layer.shadow} onChange={(e) => update(selectedIds, { shadow: e.target.checked })} />
            <label htmlFor="shadow">Text shadow</label>
          </div>
          <div>
            <label className="block opacity-80 mb-1">Shadow Blur</label>
            <input type="number" min={0} className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1" value={layer.shadowBlur || 0}
              onChange={(e) => update(selectedIds, { shadowBlur: parseInt(e.target.value || '0', 10) })} />
          </div>
          <div>
            <label className="block opacity-80 mb-1">Shadow Color</label>
            <input type="color" className="w-full h-9 bg-slate-900 border border-slate-700 rounded-md" value={layer.shadowColor || '#000000'}
              onChange={(e) => update(selectedIds, { shadowColor: e.target.value })} />
          </div>
        </div>

        {layer.kind === 'curved' && (
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block opacity-80 mb-1">Radius (px)</label>
              <input type="number" min={10} className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1" value={layer.radius}
                onChange={(e) => update(selectedIds, { radius: parseFloat(e.target.value || '100') })} />
            </div>
            <div>
              <label className="block opacity-80 mb-1">Start Angle</label>
              <input type="number" className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1" value={layer.startAngle}
                onChange={(e) => update(selectedIds, { startAngle: parseFloat(e.target.value || '0') })} />
            </div>
            <div>
              <label className="block opacity-80 mb-1">End Angle</label>
              <input type="number" className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1" value={layer.endAngle}
                onChange={(e) => update(selectedIds, { endAngle: parseFloat(e.target.value || '0') })} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
