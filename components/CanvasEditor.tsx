'use client';

import { useEffect, useRef, useState } from 'react';
import { Stage, Layer as KonvaLayer, Text as KText, Line, Transformer, Image as KImage, Rect, TextPath } from 'react-konva';
import { useEditorStore } from '@/lib/store';
import type { Layer as L, TextLayer, CurvedTextLayer } from '@/lib/types';

function useContainerScale(bg: { width: number, height: number } | null) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fn = () => {
      if (!containerRef.current || !bg) return;
      const pad = 40;
      const cw = containerRef.current.clientWidth - pad;
      const ch = containerRef.current.clientHeight - pad;
      const sx = cw / bg.width;
      const sy = ch / bg.height;
      setScale(Math.min(1, sx, sy));
    };
    fn();
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, [bg?.width, bg?.height, bg]);
  return { containerRef, scale };
}

function arcPath(cx:number, cy:number, r:number, startDeg:number, endDeg:number) {
  const start = startDeg * Math.PI/180;
  const end = endDeg * Math.PI/180;
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  const sweep = endDeg > startDeg ? 1 : 0;
  const x0 = cx + r * Math.cos(start);
  const y0 = cy + r * Math.sin(start);
  const x1 = cx + r * Math.cos(end);
  const y1 = cy + r * Math.sin(end);
  return `M ${x0} ${y0} A ${r} ${r} 0 ${largeArc} ${sweep} ${x1} ${y1}`;
}

export default function CanvasEditor() {
  const bg = useEditorStore((s: { background: any; }) => s.background);
  const layers = useEditorStore((s: { layers: any; }) => s.layers) as L[];
  const selectedIds = useEditorStore((s: { selectedIds: any; }) => s.selectedIds);
  const update = useEditorStore((s: { updateLayer: any; }) => s.updateLayer);
  const selectOnly = useEditorStore((s: { selectOnly: any; }) => s.selectOnly);
  const selectAdd = useEditorStore((s: { selectAdd: any; }) => s.selectAdd);
  const clearSel = useEditorStore((s: { clearSelection: any; }) => s.clearSelection);
  const nudge = useEditorStore((s: { nudgeSelection: any; }) => s.nudgeSelection);
  const { containerRef, scale } = useContainerScale(bg);
  const stageRef = useRef<any>(null);
  const trRef = useRef<any>(null);

  const [bgImg, setBgImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!bg) { setBgImg(null); return; }
    const img = new Image();
    img.onload = () => setBgImg(img);
    img.src = bg.dataUrl;
  }, [bg, bg?.dataUrl]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target && (e.target as HTMLElement).tagName === 'TEXTAREA') return;
      if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        const big = e.shiftKey ? 10 : 1;
        nudge(e.key as any, big);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) useEditorStore.getState().redo();
        else useEditorStore.getState().undo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        useEditorStore.getState().selectAll();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nudge]);

  useEffect(() => {
    if (!trRef.current) return;
    const stage = stageRef.current;
    if (!stage) return;
    const nodes = stage.find((n: any) => selectedIds.includes(n.id()));
    trRef.current.nodes(nodes);
    trRef.current.getLayer()?.batchDraw();
  }, [selectedIds, layers]);

  const [snapX, setSnapX] = useState<number | null>(null);
  const [snapY, setSnapY] = useState<number | null>(null);
  const [edgeGuides, setEdgeGuides] = useState<{x1:number,y1:number,x2:number,y2:number}[]>([]);
  const threshold = 6;

  function edgeSnap(pos:{x:number,y:number}, layer:L) {
    if (!bg) return pos;
    let { x, y } = pos;
    const cx = bg.width/2, cy = bg.height/2;
    const centerX = x + (layer.width || 0)/2;
    const centerY = y + (layer.height || (layer as any).fontSize)/2;
    const guides: any[] = [];

    if (Math.abs(centerX - cx) < threshold) { x = cx - (layer.width||0)/2; setSnapX(cx); guides.push({x1:cx,y1:0,x2:cx,y2:bg.height}); }
    else setSnapX(null);
    if (Math.abs(centerY - cy) < threshold) { y = cy - (layer.height || (layer as any).fontSize)/2; setSnapY(cy); guides.push({x1:0,y1:cy,x2:bg.width,y2:cy}); }
    else setSnapY(null);

    layers.filter(l => l.id !== layer.id).forEach(other => {
      const edgesA = [x, x + (layer.width||0), centerX];
      const edgesB = [other.x, other.x + (other.width||0), other.x + (other.width||0)/2];
      edgesA.forEach((a, ai) => {
        edgesB.forEach((b, bi) => {
          const aVal = ai===2? (x+(layer.width||0)/2) : a;
          const bVal = bi===2? (other.x+(other.width||0)/2) : b;
          if (Math.abs(aVal - bVal) < threshold) {
            const dx = bVal - aVal;
            x += dx;
            guides.push({x1:bVal, y1:0, x2:bVal, y2:bg.height});
          }
        });
      });
      const edgesAY = [y, y + (layer.height||0), centerY];
      const edgesBY = [other.y, other.y + (other.height||0), other.y + (other.height||0)/2];
      edgesAY.forEach((a, ai) => {
        edgesBY.forEach((b, bi) => {
          const aVal = ai===2? (y+(layer.height||0)/2) : a;
          const bVal = bi===2? (other.y+(other.height||0)/2) : b;
          if (Math.abs(aVal - bVal) < threshold) {
            const dy = bVal - aVal;
            y += dy;
            guides.push({x1:0, y1:bVal, x2:bg.width, y2:bVal});
          }
        });
      });
    });

    setEdgeGuides(guides);
    return { x, y };
  }

  const [selecting, setSelecting] = useState(false);
  const [selectRect, setSelectRect] = useState({x:0,y:0,w:0,h:0});
  const dragState = useRef<{dragId:string, origins:Record<string,{x:number,y:number}>}|null>(null);

  function toStagePoint(evt:any) {
    const stage = stageRef.current;
    const pos = stage.getPointerPosition();
    return { x: pos.x / scale, y: pos.y / scale };
  }

  if (!bg) return <div ref={containerRef} className="absolute inset-0" />;

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden grid place-items-center">
      <div className="relative z-10">
        <Stage
          ref={stageRef}
          width={bg.width}
          height={bg.height}
          scaleX={scale}
          scaleY={scale}
          className="border border-slate-800 bg-black/60 rounded-xl"
          onMouseDown={(e:any) => {
            if (e.target === e.target.getStage()) {
              clearSel();
              setSelecting(true);
              const p = toStagePoint(e);
              setSelectRect({x:p.x, y:p.y, w:0, h:0});
            }
          }}
          onMouseMove={(e:any) => {
            if (!selecting) return;
            const p = toStagePoint(e);
            setSelectRect(r => ({ x: r.x, y: r.y, w: p.x - r.x, h: p.y - r.y }));
          }}
          onMouseUp={(e:any) => {
            if (selecting) {
              setSelecting(false);
              const r = {
                x: Math.min(selectRect.x, selectRect.x + selectRect.w),
                y: Math.min(selectRect.y, selectRect.y + selectRect.h),
                w: Math.abs(selectRect.w),
                h: Math.abs(selectRect.h)
              };
              const stage = stageRef.current;
              const nodes = stage.find('.selectable');
              const ids: string[] = [];
              nodes.forEach((n:any) => {
                const box = n.getClientRect({ relativeTo: stage });
                const nx = box.x, ny = box.y, nw = box.width, nh = box.height;
                const intersects = !(nx > r.x + r.w || nx + nw < r.x || ny > r.y + r.h || ny + nh < r.y);
                if (intersects) ids.push(n.id());
              });
              if (ids.length) {
                useEditorStore.getState().clearSelection();
                ids.forEach(id => useEditorStore.getState().selectAdd(id));
              }
            }
          }}
        >
          <KonvaLayer>
            {bgImg && <KImage image={bgImg} x={0} y={0} width={bg.width} height={bg.height} />}
          </KonvaLayer>

          <KonvaLayer>
            {snapX !== null && <Line points={[snapX, 0, snapX, bg.height]} stroke="#22d3ee" dash={[6, 6]} />}
            {snapY !== null && <Line points={[0, snapY, bg.width, snapY]} stroke="#22d3ee" dash={[6, 6]} />}
            {edgeGuides.map((g,i) => <Line key={i} points={[g.x1,g.y1,g.x2,g.y2]} stroke="#22d3ee" dash={[6,6]} />)}
            {selecting && (
              <Rect
                x={Math.min(selectRect.x, selectRect.x+selectRect.w)}
                y={Math.min(selectRect.y, selectRect.y+selectRect.h)}
                width={Math.abs(selectRect.w)}
                height={Math.abs(selectRect.h)}
                stroke="#60a5fa"
                dash={[4,4]}
                fill="rgba(96,165,250,0.15)"
              />
            )}
          </KonvaLayer>

          <KonvaLayer>
            {layers.slice().reverse().map((layer) => {
              const commonProps:any = {
                key: layer.id,
                id: layer.id,
                x: layer.x, y: layer.y,
                opacity: layer.opacity,
                rotation: layer.rotation,
                draggable: !layer.locked,
                name: 'selectable',
                onClick: (e:any) => { if (e.evt.shiftKey) selectAdd(layer.id); else selectOnly(layer.id); },
                onDragStart: (e:any) => {
                  if (useEditorStore.getState().selectedIds.length > 1) {
                    const origins: any = {};
                    layers.forEach(l => {
                      if (useEditorStore.getState().selectedIds.includes(l.id)) origins[l.id] = { x: l.x, y: l.y };
                    });
                    dragState.current = { dragId: layer.id, origins };
                  } else {
                    dragState.current = null;
                  }
                },
                onDragMove: (e:any) => {
                  const pos = edgeSnap({ x: e.target.x(), y: e.target.y() }, layer);
                  e.target.x(pos.x); e.target.y(pos.y);
                  if (dragState.current && dragState.current.origins[layer.id]) {
                    const dx = pos.x - dragState.current.origins[layer.id].x;
                    const dy = pos.y - dragState.current.origins[layer.id].y;
                    const others = useEditorStore.getState().selectedIds.filter((id: string) => id !== layer.id);
                    useEditorStore.getState().updateLayer(others, {});
                    others.forEach((id: string) => {
                      const l = layers.find(ll => ll.id === id)!;
                      l && e.target.getLayer().findOne(`#${id}`)?.position({ x: dragState.current!.origins[id].x + dx, y: dragState.current!.origins[id].y + dy });
                    });
                  }
                },
                onDragEnd: (e:any) => {
                  const pos = { x: e.target.x(), y: e.target.y() };
                  useEditorStore.getState().updateLayer([layer.id], pos);
                  if (dragState.current && dragState.current.origins[layer.id]) {
                    const dx = pos.x - dragState.current.origins[layer.id].x;
                    const dy = pos.y - dragState.current.origins[layer.id].y;
                    const others = useEditorStore.getState().selectedIds.filter((id: string) => id !== layer.id);
                    const patches = others.map((id: string | number) => ({ id, x: dragState.current!.origins[id].x + dx, y: dragState.current!.origins[id].y + dy }));
                    patches.forEach((p: { id: any; x: any; y: any; }) => useEditorStore.getState().updateLayer([p.id], { x: p.x, y: p.y }));
                  }
                  setEdgeGuides([]); setSnapX(null); setSnapY(null);
                  dragState.current = null;
                }
              };

              if (layer.kind === 'text') {
                const t = layer as TextLayer;
                return (
                  <KText
                    key={commonProps.key}
                    {...commonProps}
                    text={t.text}
                    align={t.align}
                    width={t.width}
                    height={t.height}
                    fontSize={t.fontSize}
                    fontFamily={t.fontFamily}
                    fontStyle={t.fontWeight >= 600 ? 'bold' : 'normal'}
                    fill={t.color}
                    lineHeight={t.lineHeight}
                    letterSpacing={t.letterSpacing}
                    shadowEnabled={!!t.shadow}
                    shadowBlur={t.shadowBlur || 0}
                    shadowColor={t.shadowColor || '#000'}
                    onTransformEnd={(e:any) => {
                      const node = e.target as any;
                      const scaleX = node.scaleX();
                      const scaleY = node.scaleY();
                      node.scaleX(1); node.scaleY(1);
                      const newWidth = Math.max(20, (node.width() * scaleX) | 0);
                      const newHeight = Math.max(t.fontSize, (node.height() * scaleY) | 0);
                      useEditorStore.getState().updateLayer([t.id], { x: node.x(), y: node.y(), width: newWidth, height: newHeight, rotation: node.rotation() });
                    }}
                  />
                );
              } else {
                const c = layer as CurvedTextLayer;
                const cx = c.x + c.width/2;
                const cy = c.y + c.height/2;
                const path = arcPath(cx, cy, c.radius, c.startAngle, c.endAngle);
                return (
                  <TextPath
                    key={commonProps.key}
                    {...commonProps}
                    data={path}
                    text={c.text}
                    fill={c.color}
                    fontFamily={c.fontFamily}
                    fontSize={c.fontSize}
                  />
                );
              }
            })}
            <Transformer ref={trRef} rotateEnabled={true} enabledAnchors={['top-left','top-right','bottom-left','bottom-right']} anchorSize={8} borderDash={[4,4]} />
          </KonvaLayer>
        </Stage>
      </div>
    </div>
  );
}
