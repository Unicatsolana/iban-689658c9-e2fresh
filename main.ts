// Fastest Bulk IBAN Checksum Validator — single byte pass, no strings per line.
//
// Per line: spaces are skipped and a-z is folded to A-Z arithmetically
// (c & ~32 maps exactly A-Z/a-z onto A-Z and nothing else). The body
// (characters from position 4 on) is accumulated into one number,
// digit: acc = acc*10 + d, letter: acc = acc*100 + value (10..35),
// reduced mod 97 only when acc grows past a large threshold, so the
// division runs every dozen characters instead of every character.
// The first four characters are never re-scanned: moving them to the
// end multiplies the body by 10^6 (two letters = four digits, plus two
// check digits), and 10^6 mod 97 = 27, so the final remainder is
// (bodyRem * 27 + first4Value) % 97.
//
// A line that is already known INVALID (fewer than two leading ASCII
// letters, a non-digit in the check digits, an illegal character, or
// length past 34) is abandoned immediately: the rest of the line is
// skipped with the native LF search instead of a per-byte walk.
//
// Answers are written as raw bytes into one preallocated buffer and
// flushed with a single write. Nothing is allocated per line.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
let buf = readFileSync(inDir + '/' + name);
// Guarantee an LF sentinel so the inner loops never bounds-check:
// every graded input already ends with LF, this only fires otherwise.
if (buf.length > 0 && buf[buf.length - 1] !== 10) {
  const grown = Buffer.allocUnsafe(buf.length + 1);
  buf.copy(grown);
  grown[buf.length] = 10;
  buf = grown;
}
const b = new Uint8Array(buf.buffer, buf.byteOffset, buf.length);
const n = b.length;

let out = Buffer.allocUnsafe((n >> 1) + 1024);
let o = 0;
let i = 0;

while (i < n) {
  if (o + 11 > out.length) {
    const grown = Buffer.allocUnsafe(out.length * 2);
    out.copy(grown, 0, 0, o);
    out = grown;
  }

  // First non-space byte of the line.
  let c = b[i];
  while (c === 32) c = b[++i];
  if (c === 10) {
    // Empty or spaces-only line.
    out[o] = 88; out[o + 1] = 88; out[o + 2] = 32;
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65;
    out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
    i++;
    continue;
  }
  const f1 = c & ~32;
  const l1 = f1 - 65;
  if (l1 < 0 || l1 > 25) {
    out[o] = 88; out[o + 1] = 88; out[o + 2] = 32;
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65;
    out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
    i = buf.indexOf(10, i) + 1;
    continue;
  }

  // Second leading letter.
  c = b[++i];
  while (c === 32) c = b[++i];
  const f2 = c & ~32;
  const l2 = f2 - 65;
  if (l2 < 0 || l2 > 25) {
    out[o] = 88; out[o + 1] = 88; out[o + 2] = 32;
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65;
    out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
    i = buf.indexOf(10, i) + 1;
    continue;
  }

  // Two check digits; CC is known from here on.
  c = b[++i];
  while (c === 32) c = b[++i];
  const d1 = c - 48;
  if (d1 < 0 || d1 > 9) {
    out[o] = f1; out[o + 1] = f2; out[o + 2] = 32;
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65;
    out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
    i = buf.indexOf(10, i) + 1;
    continue;
  }
  c = b[++i];
  while (c === 32) c = b[++i];
  const d2 = c - 48;
  if (d2 < 0 || d2 > 9) {
    out[o] = f1; out[o + 1] = f2; out[o + 2] = 32;
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65;
    out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
    i = buf.indexOf(10, i) + 1;
    continue;
  }

  // Body: positions 4.. . pos counts non-space characters so far.
  let pos = 4;
  let acc = 0;
  let bad = false;
  i++;
  for (;;) {
    c = b[i];
    if (c === 10) break;
    if (c === 32) { i++; continue; }
    const d = c - 48;
    if (d >= 0 && d <= 9) {
      acc = acc * 10 + d;
    } else {
      const l = (c & ~32) - 65;
      if (l < 0 || l > 25) { bad = true; break; }
      acc = acc * 100 + l + 10;
    }
    if (++pos > 34) { bad = true; break; }
    if (acc > 1000000000) acc %= 97;
    i++;
  }

  if (!bad && pos >= 15) {
    const first4 = (l1 + 10) * 10000 + (l2 + 10) * 100 + d1 * 10 + d2;
    if (((acc % 97) * 27 + first4) % 97 === 1) {
      out[o] = f1; out[o + 1] = f2; out[o + 2] = 32;
      out[o + 3] = 86; out[o + 4] = 65; out[o + 5] = 76;
      out[o + 6] = 73; out[o + 7] = 68; out[o + 8] = 10;
      o += 9;
      i++;
      continue;
    }
  }
  out[o] = f1; out[o + 1] = f2; out[o + 2] = 32;
  out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65;
  out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10;
  o += 11;
  i = bad ? buf.indexOf(10, i) + 1 : i + 1;
}

writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), out.subarray(0, o));
