// components/pointTable.ts — collects points of light with a place, a color and a size, and picks
// their colors. What T5's galaxy and the galaxies of T6 are grained with.

import * as THREE from 'three';

const parsed = new Map<string, THREE.Color>();
function linear(color: string): THREE.Color {
  let c = parsed.get(color);
  if (!c) parsed.set(color, (c = new THREE.Color(color)));
  return c;
}

/** Collects points, then becomes a geometry: position, aCol, aSize. */
export class PointTable {
  private readonly at: number[] = [];
  private readonly col: number[] = [];
  private readonly size: number[] = [];
  add(p: { x: number; y: number; z: number }, color: string, bright: number, size: number): void {
    const c = linear(color);
    this.at.push(p.x, p.y, p.z);
    this.col.push(c.r * bright, c.g * bright, c.b * bright);
    this.size.push(size);
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.at), 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(this.size), 1));
    return g;
  }
}

/** Colors with their shares, which add up to 1. */
export type Colors = ReadonlyArray<readonly [share: number, color: string]>;

export const picker = (rand: () => number) => (table: Colors): string => {
  let r = rand();
  for (const [share, color] of table) {
    if (r < share) return color;
    r -= share;
  }
  return table[table.length - 1][1];
};
