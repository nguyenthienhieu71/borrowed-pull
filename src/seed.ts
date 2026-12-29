/** mulberry32: small, quick, and the same on every machine */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = s + 0x6d2b79f5 >>> 0; let q = Math.imul(s ^ s >>> 15, 1 | s); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
}
