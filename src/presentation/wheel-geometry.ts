import { mod } from '../domain/pitch';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface LabelPlacement {
  readonly x: number;
  readonly y: number;
  /** Degrees clockwise; labels are flipped in the bottom half so they never read upside down. */
  readonly rotation: number;
}

/** Layout constants for the 600 × 600 wheel viewBox. Angles: 0° = 12 o'clock, clockwise positive. */
export const WHEEL = {
  size: 600,
  center: 300,
  orbitRadius: 288,
  outerRadius: 272,
  majorInnerRadius: 186,
  minorOuterRadius: 170,
  minorInnerRadius: 112,
  hubRadius: 96,
  slots: 12,
  slotAngle: 30,
  /** Half-gap (degrees) between neighbouring wedges. */
  padAngle: 1.6,
  majorLabelRadius: 229,
  minorLabelRadius: 141,
} as const;

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export function polarToCartesian(
  radius: number,
  angleDeg: number,
  center: number = WHEEL.center,
): Point {
  const radians = (angleDeg * Math.PI) / 180;
  return {
    x: round(center + radius * Math.sin(radians)),
    y: round(center - radius * Math.cos(radians)),
  };
}

export interface WedgeAngles {
  readonly centerAngle: number;
  readonly startAngle: number;
  readonly endAngle: number;
}

/** Angular extent of slot `index` (0–11), with a small gap on both sides. */
export function wedgeAngles(index: number): WedgeAngles {
  const centerAngle = index * WHEEL.slotAngle;
  const half = WHEEL.slotAngle / 2 - WHEEL.padAngle;
  return { centerAngle, startAngle: centerAngle - half, endAngle: centerAngle + half };
}

/** SVG path for an annular sector (a wedge with a curved inner edge), drawn clockwise. */
export function annularSectorPath(
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number,
  center: number = WHEEL.center,
): string {
  const outerStart = polarToCartesian(outerRadius, startAngle, center);
  const outerEnd = polarToCartesian(outerRadius, endAngle, center);
  const innerEnd = polarToCartesian(innerRadius, endAngle, center);
  const innerStart = polarToCartesian(innerRadius, startAngle, center);
  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 0 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerRadius} ${innerRadius} 0 0 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ');
}

/** Position and upright rotation for a label centred on slot `index`, at distance `radius`. */
export function labelPlacement(
  index: number,
  radius: number,
  center: number = WHEEL.center,
): LabelPlacement {
  const { centerAngle } = wedgeAngles(index);
  const { x, y } = polarToCartesian(radius, centerAngle, center);
  const flipped = centerAngle > 90 && centerAngle < 270;
  const rotation = mod(flipped ? centerAngle + 180 : centerAngle, 360);
  return { x, y, rotation };
}
