import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const w = new Int32Array(72);
const D = new Int32Array(40 * 72);
const lineVal = new Uint8Array(72);

function solvePuzzle(text: string): string {
  const lines = text.trim().split('\n');
  const [W, H] = lines[0]!.trim().split(/\s+/).map(Number) as [number, number];
  const totalLines = H + W;
  const clues: number[][] = new Array(totalLines);
  for (let i = 0; i < totalLines; i++) {
    const s = lines[i + 1]!.trim();
    clues[i] = s === '0' || s === '' ? [] : s.split(/\s+/).map(Number);
  }

  const N = W * H;
  const m = new Int32Array(N);
  const d = new Int32Array(N);
  const g = new Uint8Array(N);

  for (let iter = 0; iter < 20000; iter++) {
    let mismatches = 0;
    for (let li = 0; li < totalLines; li++) {
      const isCol = li >= H;
      const L = isCol ? H : W;
      const start = isCol ? li - H : li * W;
      const step = isCol ? W : 1;
      const dSign = isCol ? -1 : 1;

      for (let i = 0, z = start; i < L; i++, z += step) {
        w[i] = m[z]! + dSign * d[z]! + 4 * g[z]! - 2;
      }

      const clue = clues[li]!;
      const k = clue.length;
      D.fill(0, 0, L + 1);
      for (let j = 1; j <= k; j++) {
        const len = clue[j - 1]!;
        const rowOff = j * 72;
        const prevOff = (j - 1) * 72;
        D[rowOff] = -1000000000;
        let S = 0;
        for (let p = 0; p < L; p++) {
          S += w[p]! - (p < len ? 0 : w[p - len]!);
          let best = D[rowOff + p]!;
          if (j === 1) {
            if (p + 1 >= len && S > best) best = S;
          } else {
            if (p >= len) {
              const cand = S + D[prevOff + p - len]!;
              if (cand > best) best = cand;
            }
          }
          D[rowOff + p + 1] = best;
        }
      }

      lineVal.fill(0, 0, L);
      let j = k;
      let p = L;
      while (j > 0) {
        const rowOff = j * 72;
        while (D[rowOff + p] === D[rowOff + p - 1]) p--;
        const len = clue[j - 1]!;
        for (let q = p - len; q < p; q++) lineVal[q] = 1;
        p -= len + 1;
        j--;
      }

      if (!isCol) {
        for (let i = 0, z = start; i < L; i++, z += step) {
          g[z] = lineVal[i]!;
        }
      } else {
        for (let i = 0, z = start; i < L; i++, z += step) {
          const nv = lineVal[i]!;
          const gv = g[z]!;
          const u = nv - gv;
          mismatches += u * u;
          m[z] = (((5 * m[z]!) / 8) | 0) + 12 * (nv + gv - 1);
          d[z] = d[z]! + 28 * u;
        }
      }
    }
    if (mismatches === 0) break;
    if ((iter & 4095) === 4095) {
      for (let z = 0; z < N; z++) {
        d[z] = d[z]! + (((z ^ (iter >> 12)) & 1) ? 16 : -16);
      }
    }
  }

  let out = '';
  for (let y = 0; y < H; y++) {
    let row = '';
    const base = y * W;
    for (let x = 0; x < W; x++) {
      row += g[base + x] ? '#' : '.';
    }
    out += row + '\n';
  }
  return out;
}

for (const id of readdirSync(I).sort()) {
  const ans = solvePuzzle(readFileSync(join(I, id, 'puzzle.txt'), 'utf8'));
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), ans);
}
