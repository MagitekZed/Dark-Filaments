// localGroup/smallOnes.ts — the small members of the Local Group. PURE.
//
// From the Local Volume Database (Pace 2025, arXiv 2411.07424).

import type { Host } from './places';

/** Longitude, latitude and distance from the sun (kpc), half-light radius (kpc), how round it is, how many
 *  suns its stars weigh, what kind they are, and to whom it belongs. */
type Row = readonly [name: string, l: number, b: number, d: number, half: number, ratio: number, suns: number, kind: 'old' | 'mixed' | 'young', host: Host];
const ROWS: readonly Row[] = [
  ['Sagittarius Dwarf', 5.66, -14.38, 26.3, 2.63, 0.36, 43000000, 'old', 'ours'],
  ['Fornax Dwarf', 237.25, -65.66, 142.56, 0.825, 0.71, 39000000, 'old', 'ours'],
  ['Leo I', 225.98, 49.11, 258.23, 0.274, 0.7, 9100000, 'old', 'ours'],
  ['Sculptor Dwarf', 287.7, -83.15, 83.95, 0.273, 0.67, 3500000, 'old', 'ours'],
  ['Antlia II', 264.8, 11.25, 124.17, 3.78, 0.4, 1300000, 'old', 'ours'],
  ['Leo II', 220.16, 67.23, 208.93, 0.153, 0.93, 1100000, 'old', 'ours'],
  ['Carina Dwarf', 260.11, -22.22, 103.71, 0.305, 0.64, 980000, 'old', 'ours'],
  ['Ursa Minor Dwarf', 104.98, 44.81, 70.15, 0.373, 0.45, 600000, 'old', 'ours'],
  ['Draco Dwarf', 86.37, 34.71, 81.55, 0.257, 0.73, 600000, 'old', 'ours'],
  ['Canes Venatici I', 74.3, 79.83, 210.86, 0.437, 0.56, 540000, 'old', 'ours'],
  ['Sextans Dwarf', 243.51, 42.27, 85.9, 0.57, 0.73, 520000, 'old', 'ours'],
  ['Crater II', 282.91, 42.03, 116.57, 1.06, 0.85, 320000, 'old', 'ours'],
  ['Eridanus II', 249.78, -51.65, 369.83, 0.249, 0.52, 120000, 'old', 'ours'],
  ['Andromeda I', 121.68, -24.82, 776.25, 0.881, 0.72, 5900000, 'old', 'andromeda'],
  ['Andromeda II', 128.9, -29.15, 666.81, 1.03, 0.84, 8300000, 'old', 'andromeda'],
  ['Andromeda III', 119.36, -26.26, 721.11, 0.42, 0.41, 1100000, 'old', 'andromeda'],
  ['Andromeda V', 126.22, -15.12, 758.58, 0.353, 0.74, 890000, 'old', 'andromeda'],
  ['Andromeda VI (Pegasus Dwarf)', 106.04, -36.33, 831.76, 0.52, 0.59, 5600000, 'old', 'andromeda'],
  ['Andromeda VII (Cassiopeia Dwarf)', 109.47, -9.96, 824.14, 0.832, 0.87, 22000000, 'old', 'andromeda'],
  ['Andromeda IX', 123.21, -19.67, 701.46, 0.408, 1, 490000, 'old', 'andromeda'],
  ['Andromeda XIV', 122.97, -33.18, 772.68, 0.337, 0.83, 490000, 'old', 'andromeda'],
  ['Andromeda XVI', 124.91, -30.46, 517.61, 0.151, 0.71, 170000, 'old', 'andromeda'],
  ['Andromeda XVIII', 113.89, -16.92, 1180.32, 0.316, 0.56, 790000, 'old', 'andromeda'],
  ['Andromeda XIX', 115.59, -27.37, 812.83, 3.36, 0.42, 1800000, 'old', 'andromeda'],
  ['Andromeda XXI', 111.92, -19.19, 772.68, 0.922, 0.64, 650000, 'old', 'andromeda'],
  ['Andromeda XXIII', 130.99, -23.55, 744.73, 1.17, 0.59, 1400000, 'old', 'andromeda'],
  ['Andromeda XXV', 119.15, -15.85, 751.62, 0.59, 0.97, 740000, 'old', 'andromeda'],
  ['Andromeda XXVII', 120.36, -17.41, 827.94, 0.434, 0.6, 250000, 'old', 'andromeda'],
  ['Andromeda XXXVI', 127.33, -15, 776.25, 0.0641, 0.98, 40000, 'old', 'andromeda'],
  ['Cassiopeia II (Andromeda XXX)', 120.46, -13.15, 559.76, 0.244, 0.57, 210000, 'old', 'andromeda'],
  ['Cassiopeia III (Andromeda XXXII)', 120.48, -11.24, 801.68, 1.1, 0.7, 15000000, 'old', 'andromeda'],
  ['Lacerta I (Andromeda XXXI)', 101.1, -16.71, 744.73, 0.678, 0.59, 5200000, 'old', 'andromeda'],
  ['Perseus I (Andromeda XXXIII)', 147.82, -15.52, 704.69, 0.287, 0.91, 600000, 'old', 'andromeda'],
  ['LGS 3 (Pisces Dwarf)', 126.76, -40.89, 605.34, 0.37, 0.8, 1200000, 'mixed', 'andromeda'],
  ['Messier 32', 121.15, -21.98, 772.68, 0.106, 0.75, 590000000, 'old', 'andromeda'],
  ['NGC 205 (Messier 110)', 120.72, -21.14, 835.6, 0.598, 0.57, 690000000, 'old', 'andromeda'],
  ['NGC 147', 119.82, -14.25, 734.51, 1.43, 0.54, 720000000, 'old', 'andromeda'],
  ['NGC 185', 120.79, -14.48, 648.63, 0.555, 0.78, 300000000, 'old', 'andromeda'],
  ['Andromeda XXII', 132.59, -34.1, 755.09, 0.198, 0.39, 62000, 'old', 'triangulum'],
  ['Pisces VII (Triangulum III)', 131.31, -35.99, 928.97, 0.105, 0.52, 47000, 'old', 'triangulum'],
  ['Triangulum IV', 132.26, -31.21, 933.25, 1.76, 0.79, 62000, 'old', 'triangulum'],
  ['IC 1613', 129.74, -60.58, 731.14, 1.61, 0.8, 190000000, 'young', 'alone'],
  ['WLM (Wolf-Lundmark-Melotte)', 75.86, -73.62, 989.46, 1.18, 0.46, 95000000, 'young', 'alone'],
  ['Pegasus Dwarf Irregular', 94.78, -43.55, 887.16, 0.983, 0.44, 12000000, 'mixed', 'alone'],
  ['Leo A', 196.9, 52.42, 797.99, 0.534, 0.58, 12000000, 'young', 'alone'],
  ['Aquarius Dwarf (DDO 210)', 34.05, -31.34, 986.28, 0.468, 0.47, 2600000, 'mixed', 'alone'],
  ['Sagittarius Dwarf Irregular', 21.05, -16.29, 1196.74, 0.393, 0.44, 8900000, 'young', 'alone'],
  ['Cetus Dwarf', 101.45, -72.85, 755.09, 0.703, 0.67, 5100000, 'old', 'alone'],
  ['Tucana Dwarf', 322.91, -47.37, 887.16, 0.284, 0.52, 1100000, 'old', 'alone'],
  ['Phoenix Dwarf', 272.16, -68.95, 409.26, 0.289, 0.7, 1500000, 'mixed', 'alone'],
  ['Leo T', 214.85, 43.66, 413.05, 0.167, 0.88, 270000, 'mixed', 'alone'],
  ['UGC 4879 (VV 124)', 164.67, 42.88, 1218.99, 0.401, 0.57, 13000000, 'mixed', 'edge'],
  ['NGC 3109', 262.1, 23.07, 1300.17, 1.63, 0.18, 150000000, 'young', 'edge'],
  ['Antlia Dwarf', 263.1, 22.31, 1318.26, 0.46, 0.6, 2500000, 'mixed', 'edge'],
  ['Antlia B', 259.41, 21.08, 1348.96, 0.283, 0.7, 1400000, 'mixed', 'edge'],
  ['Sextans A', 246.15, 39.88, 1406.05, 1.01, 0.83, 85000000, 'young', 'edge'],
  ['Sextans B', 233.2, 43.78, 1393.16, 0.43, 0.69, 100000000, 'young', 'edge'],
];
export const SMALL = ROWS.map(([name, l, b, d, half, ratio, suns, kind, host]) => ({ name, from: { l, b, d }, half, ratio, suns, kind, host }));
export type Small = (typeof SMALL)[number];
export const smallOne = (name: string): Small => SMALL.find((s) => s.name === name)!;
