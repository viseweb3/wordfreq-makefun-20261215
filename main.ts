// SPDX-License-Identifier: MIT
// Fastest top-10 word frequency: one pass over the raw bytes, an
// open-addressing hash table in typed arrays, and no string allocation
// until the final ten words are known. Input is lowercase a-z words
// separated by whitespace; output is '<word> <count>' lines sorted by
// count descending, then word lexicographically ascending.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

// Hash table state. A slot is empty when starts[slot] === -1; the word
// itself is never copied, it stays as (start, length) into the buffer.
let capacity = 1 << 15;
let mask = capacity - 1;
let starts = new Int32Array(capacity).fill(-1);
let lengths = new Int32Array(capacity);
let counts = new Int32Array(capacity);
let hashes = new Uint32Array(capacity);
let distinct = 0;

function grow() {
  const oldStarts = starts, oldLengths = lengths;
  const oldCounts = counts, oldHashes = hashes;
  capacity <<= 1;
  mask = capacity - 1;
  starts = new Int32Array(capacity).fill(-1);
  lengths = new Int32Array(capacity);
  counts = new Int32Array(capacity);
  hashes = new Uint32Array(capacity);
  for (let i = 0; i < oldStarts.length; i++) {
    if (oldStarts[i] === -1) continue;
    let slot = oldHashes[i] & mask;
    while (starts[slot] !== -1) slot = (slot + 1) & mask;
    starts[slot] = oldStarts[i];
    lengths[slot] = oldLengths[i];
    counts[slot] = oldCounts[i];
    hashes[slot] = oldHashes[i];
  }
}

// Count one word occurrence given by its byte range and rolling hash.
function addWord(buf, start, len, hash) {
  let slot = hash & mask;
  for (;;) {
    const s = starts[slot];
    if (s === -1) {
      starts[slot] = start;
      lengths[slot] = len;
      counts[slot] = 1;
      hashes[slot] = hash;
      if (++distinct * 10 > capacity * 7) grow();
      return;
    }
    if (hashes[slot] === hash && lengths[slot] === len) {
      let same = true;
      for (let i = 0; i < len; i++) {
        if (buf[s + i] !== buf[start + i]) { same = false; break; }
      }
      if (same) { counts[slot]++; return; }
    }
    slot = (slot + 1) & mask;
  }
}

// Single scan: whitespace is any byte <= 32 (space, tab, LF, CR, ...);
// every other byte belongs to a word and feeds the rolling hash.
function scan(buf) {
  let start = -1;
  let hash = 0;
  for (let i = 0; i < buf.length; i++) {
    const c = buf[i];
    if (c <= 32) {
      if (start !== -1) {
        addWord(buf, start, i - start, hash >>> 0);
        start = -1;
      }
    } else {
      if (start === -1) { start = i; hash = 2166136261; }
      hash = Math.imul(hash ^ c, 16777619);
    }
  }
  if (start !== -1) addWord(buf, start, buf.length - start, hash >>> 0);
}

// Lexicographic byte comparison of two table slots (a-z, so byte order
// is dictionary order; a strict prefix sorts first).
function compareWords(buf, a, b) {
  const la = lengths[a], lb = lengths[b];
  const n = la < lb ? la : lb;
  const sa = starts[a], sb = starts[b];
  for (let i = 0; i < n; i++) {
    const d = buf[sa + i] - buf[sb + i];
    if (d !== 0) return d;
  }
  return la - lb;
}

// Pick the top 10 slots without sorting every distinct word: find the
// 10th-largest count by quickselect, keep everything above it plus the
// lexicographically smallest ties at the threshold, then sort only
// those candidates.
function topTen(buf) {
  const slots = [];
  for (let i = 0; i < capacity; i++) if (starts[i] !== -1) slots.push(i);
  if (slots.length <= 10) {
    slots.sort((a, b) => counts[b] - counts[a] || compareWords(buf, a, b));
    return slots;
  }
  const cs = new Int32Array(slots.length);
  for (let i = 0; i < slots.length; i++) cs[i] = counts[slots[i]];
  let lo = 0, hi = cs.length - 1;
  const k = 9; // index of the 10th largest in descending order
  while (lo < hi) {
    const pivot = cs[(lo + hi) >> 1];
    let i = lo, j = hi;
    while (i <= j) {
      while (cs[i] > pivot) i++;
      while (cs[j] < pivot) j--;
      if (i <= j) { const t = cs[i]; cs[i] = cs[j]; cs[j] = t; i++; j--; }
    }
    if (k <= j) hi = j;
    else if (k >= i) lo = i;
    else break;
  }
  const threshold = cs[k];
  const above = [], tied = [];
  for (const s of slots) {
    if (counts[s] > threshold) above.push(s);
    else if (counts[s] === threshold) tied.push(s);
  }
  tied.sort((a, b) => compareWords(buf, a, b));
  const picked = above.concat(tied.slice(0, 10 - above.length));
  picked.sort((a, b) => counts[b] - counts[a] || compareWords(buf, a, b));
  return picked;
}

function solve(buf) {
  scan(buf);
  let out = '';
  for (const s of topTen(buf)) {
    out += buf.toString('latin1', starts[s], starts[s] + lengths[s]);
    out += ' ' + counts[s] + '\n';
  }
  return out;
}

// Grading mounts exactly one case: /input/<id>.in -> /output/<id>.out.
const inputName = readdirSync('/input').find((name) => name.endsWith('.in'));
const answer = solve(readFileSync('/input/' + inputName));
mkdirSync('/output', { recursive: true });
writeFileSync('/output/' + inputName.slice(0, -3) + '.out', answer);
