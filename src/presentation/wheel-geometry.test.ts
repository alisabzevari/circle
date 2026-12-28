import { describe, expect, it } from 'vitest';
import {
  WHEEL,
  annularSectorPath,
  labelPlacement,
  polarToCartesian,
  wedgeAngles,
} from './wheel-geometry';

describe('WHEEL', () => {
  it('keeps the rings nested and inside the viewBox', () => {
    expect(WHEEL.minorInnerRadius).toBeLessThan(WHEEL.minorOuterRadius);
    expect(WHEEL.minorOuterRadius).toBeLessThan(WHEEL.majorInnerRadius);
    expect(WHEEL.majorInnerRadius).toBeLessThan(WHEEL.outerRadius);
    expect(WHEEL.hubRadius).toBeLessThan(WHEEL.minorInnerRadius);
    expect(WHEEL.outerRadius).toBeLessThan(WHEEL.center);
    expect(WHEEL.slots * WHEEL.slotAngle).toBe(360);
  });
});

describe('polarToCartesian', () => {
  it("measures angles clockwise from 12 o'clock", () => {
    expect(polarToCartesian(100, 0)).toEqual({ x: 300, y: 200 });
    expect(polarToCartesian(100, 90)).toEqual({ x: 400, y: 300 });
    expect(polarToCartesian(100, 180)).toEqual({ x: 300, y: 400 });
    expect(polarToCartesian(100, 270)).toEqual({ x: 200, y: 300 });
  });

  it('rounds to two decimals and honours a custom centre', () => {
    expect(polarToCartesian(100, 30)).toEqual({ x: 350, y: 213.4 });
    expect(polarToCartesian(100, -30)).toEqual({ x: 250, y: 213.4 });
    expect(polarToCartesian(5, 0, 10)).toEqual({ x: 10, y: 5 });
  });
});

describe('wedgeAngles', () => {
  it('centres each slot on its 30° step with a pad on both sides', () => {
    expect(wedgeAngles(0)).toEqual({ centerAngle: 0, startAngle: -13.4, endAngle: 13.4 });
    expect(wedgeAngles(3)).toEqual({ centerAngle: 90, startAngle: 76.6, endAngle: 103.4 });
    expect(wedgeAngles(6)).toEqual({ centerAngle: 180, startAngle: 166.6, endAngle: 193.4 });
    expect(wedgeAngles(11)).toEqual({ centerAngle: 330, startAngle: 316.6, endAngle: 343.4 });
  });
});

describe('annularSectorPath', () => {
  it('traces the outer arc clockwise and the inner arc back', () => {
    expect(annularSectorPath(10, 20, 0, 15, 0)).toBe(
      'M 0 -20 A 20 20 0 0 1 5.18 -19.32 L 2.59 -9.66 A 10 10 0 0 0 0 -10 Z',
    );
  });

  it('uses the wheel centre by default', () => {
    const path = annularSectorPath(WHEEL.minorInnerRadius, WHEEL.minorOuterRadius, -13.4, 13.4);
    expect(path.startsWith('M 260.6 134.63 A 170 170 0 0 1 ')).toBe(true);
    expect(path.endsWith('Z')).toBe(true);
    expect(path.match(/[MLAZ]/g)).toEqual(['M', 'A', 'L', 'A', 'Z']);
  });
});

describe('labelPlacement', () => {
  it('places labels on the slot centre line at the given radius', () => {
    expect(labelPlacement(0, 229)).toEqual({ x: 300, y: 71, rotation: 0 });
    expect(labelPlacement(3, 229)).toEqual({ x: 529, y: 300, rotation: 90 });
    expect(labelPlacement(9, 229)).toEqual({ x: 71, y: 300, rotation: 270 });
  });

  it('keeps labels upright around the circle (clockwise tangent, flipped in the bottom half)', () => {
    expect(labelPlacement(2, 229)).toEqual({ x: 498.32, y: 185.5, rotation: 60 });
    expect(labelPlacement(4, 229)).toEqual({ x: 498.32, y: 414.5, rotation: 300 });
    expect(labelPlacement(6, 229)).toEqual({ x: 300, y: 529, rotation: 0 });
    expect(labelPlacement(8, 229)).toEqual({ x: 101.68, y: 414.5, rotation: 60 });
    expect(labelPlacement(11, 229)).toEqual({ x: 185.5, y: 101.68, rotation: 330 });
  });

  it('computes every slot without producing upside-down rotations (90 < rotation < 270)', () => {
    for (let index = 0; index < WHEEL.slots; index += 1) {
      const placement = labelPlacement(index, WHEEL.majorLabelRadius);
      const upsideDown = placement.rotation > 90 && placement.rotation < 270;
      expect(upsideDown).toBe(false);
      expect(placement.rotation).toBeGreaterThanOrEqual(0);
      expect(placement.rotation).toBeLessThan(360);
    }
  });

  it('supports a custom centre and radius', () => {
    expect(labelPlacement(0, 50, 100)).toEqual({ x: 100, y: 50, rotation: 0 });
  });
});
