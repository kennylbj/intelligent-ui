import type { CSSProperties, PointerEvent, ReactElement } from 'react';
import type { Props } from '../read.js';

// Without `touchAction`, a finger scrolls the page.
const STYLE: CSSProperties = {
  cursor: 'grab',
  touchAction: 'none',
  userSelect: 'none',
};

const clamp = (value: number, start: number, length: number): number =>
  length > 0 ? Math.min(Math.max(value, start), start + length) : value;

/** Where the pointer is in the picture, in units of its viewBox. */
const toPosition = ({
  currentTarget: group,
  clientX,
  clientY,
}: PointerEvent<SVGGElement>): { x: number; y: number } | undefined => {
  const svg = group.ownerSVGElement;
  const matrix = svg?.getScreenCTM();
  if (!svg || !matrix) return undefined;
  const { x, y } = new DOMPoint(clientX, clientY).matrixTransform(
    matrix.inverse(),
  );
  // What was dragged out of the picture could never be reached again.
  const view = svg.viewBox.baseVal;
  return {
    x: clamp(x, view?.x ?? 0, view?.width ?? 0),
    y: clamp(y, view?.y ?? 0, view?.height ?? 0),
  };
};

export const Drag = ({ onMove, children }: Props<'Drag'>): ReactElement => {
  const move = (event: PointerEvent<SVGGElement>) => {
    const position = toPosition(event);
    if (position) onMove?.(position);
  };
  return (
    <g
      style={STYLE}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        move(event);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event);
      }}
    >
      {children}
    </g>
  );
};
