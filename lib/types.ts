export type Background = { dataUrl: string; width: number; height: number; };

export type TextAlign = 'left' | 'center' | 'right';

export type LayerBase = {
  id: string;
  kind: 'text' | 'curved';
  x: number; y: number;
  width: number; height: number;
  rotation: number;
  opacity: number;
  locked?: boolean;
};

export type TextStyle = {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  align: TextAlign;
  lineHeight: number;
  letterSpacing: number;
  shadow?: boolean;
  shadowBlur?: number;
  shadowColor?: string;
};

export type TextLayer = LayerBase & TextStyle & {
  kind: 'text';
  text: string;
};

export type CurvedTextLayer = LayerBase & TextStyle & {
  kind: 'curved';
  text: string;
  radius: number;
  startAngle: number;
  endAngle: number;
};

export type Layer = TextLayer | CurvedTextLayer;
