/* qr.js — dependency-free QR Code encoder (byte mode, versions 1–10, EC levels L/M).
 *
 * Why hand-rolled instead of a library: the Honey Farms tools have to work on a
 * phone in a field with one bar of signal, and every page here is meant to run
 * from a plain static host with no build step and no CDN. This is ~300 lines and
 * covers every URL we need to encode (up to ~200 characters at level M).
 *
 * API:
 *   QR.matrix(text, {ecl:'M', minVersion:1})  -> boolean[][]  (true = dark module)
 *   QR.svg(text, {size, margin, dark, light}) -> SVG string
 *   QR.render(el, text, opts)                 -> injects an SVG into el
 */
(function (global) {
  'use strict';

  // ---- Galois field GF(256), primitive polynomial 0x11D ------------------
  var EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  // Reed–Solomon generator polynomial of the given degree.
  function rsGenerator(degree) {
    var poly = [1];
    for (var d = 0; d < degree; d++) {
      var next = new Array(poly.length + 1).fill(0);
      for (var i = 0; i < poly.length; i++) {
        next[i] ^= poly[i];
        next[i + 1] ^= gfMul(poly[i], EXP[d]);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    var gen = rsGenerator(ecLen);
    var res = new Array(ecLen).fill(0);
    for (var i = 0; i < data.length; i++) {
      var factor = data[i] ^ res[0];
      res.shift();
      res.push(0);
      for (var j = 0; j < ecLen; j++) res[j] ^= gfMul(gen[j + 1], factor);
    }
    return res;
  }

  // ---- Version / block tables (versions 1–10, levels L and M) ------------
  // [totalCodewords, ecCodewordsPerBlock, [ [blockCount, dataCodewords], ... ] ]
  var TABLE = {
    L: [
      [26, 7, [[1, 19]]],
      [44, 10, [[1, 34]]],
      [70, 15, [[1, 55]]],
      [100, 20, [[1, 80]]],
      [134, 26, [[1, 108]]],
      [172, 18, [[2, 68]]],
      [196, 20, [[2, 78]]],
      [242, 24, [[2, 97]]],
      [292, 30, [[2, 116]]],
      [346, 18, [[2, 68], [2, 69]]]
    ],
    M: [
      [26, 10, [[1, 16]]],
      [44, 16, [[1, 28]]],
      [70, 26, [[1, 44]]],
      [100, 18, [[2, 32]]],
      [134, 24, [[2, 43]]],
      [172, 16, [[4, 27]]],
      [196, 18, [[4, 31]]],
      [242, 22, [[2, 38], [2, 39]]],
      [292, 22, [[3, 36], [2, 37]]],
      [346, 26, [[4, 43], [1, 44]]]
    ]
  };

  var ALIGN = [
    [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]
  ];

  var ECL_BITS = { L: 0x01, M: 0x00, Q: 0x03, H: 0x02 };

  function dataCapacity(version, ecl) {
    var row = TABLE[ecl][version - 1];
    var total = 0;
    row[2].forEach(function (g) { total += g[0] * g[1]; });
    return total;
  }

  // ---- Bit buffer -------------------------------------------------------
  function BitBuffer() { this.bits = []; }
  BitBuffer.prototype.put = function (value, length) {
    for (var i = length - 1; i >= 0; i--) this.bits.push((value >>> i) & 1);
  };
  BitBuffer.prototype.toBytes = function () {
    var bytes = [];
    for (var i = 0; i < this.bits.length; i += 8) {
      var b = 0;
      for (var j = 0; j < 8; j++) b = (b << 1) | (this.bits[i + j] || 0);
      bytes.push(b);
    }
    return bytes;
  };

  function utf8Bytes(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var c2 = str.charCodeAt(++i);
        var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f),
                 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return out;
  }

  // ---- Codeword assembly ------------------------------------------------
  function buildCodewords(bytes, version, ecl) {
    var row = TABLE[ecl][version - 1];
    var ecLen = row[1];
    var capacity = dataCapacity(version, ecl);

    var bb = new BitBuffer();
    bb.put(0x4, 4);                                  // byte mode
    bb.put(bytes.length, version < 10 ? 8 : 16);     // char count indicator
    bytes.forEach(function (b) { bb.put(b, 8); });

    // Terminator + pad to byte boundary + alternating pad bytes.
    var capBits = capacity * 8;
    var term = Math.min(4, capBits - bb.bits.length);
    bb.put(0, term);
    while (bb.bits.length % 8 !== 0) bb.bits.push(0);
    var data = bb.toBytes();
    var pads = [0xec, 0x11], p = 0;
    while (data.length < capacity) data.push(pads[p++ % 2]);

    // Split into blocks, compute EC per block.
    var blocks = [], ecBlocks = [], offset = 0;
    row[2].forEach(function (g) {
      for (var i = 0; i < g[0]; i++) {
        var chunk = data.slice(offset, offset + g[1]);
        offset += g[1];
        blocks.push(chunk);
        ecBlocks.push(rsEncode(chunk, ecLen));
      }
    });

    // Interleave.
    var result = [];
    var maxData = Math.max.apply(null, blocks.map(function (b) { return b.length; }));
    for (var i = 0; i < maxData; i++)
      for (var b = 0; b < blocks.length; b++)
        if (i < blocks[b].length) result.push(blocks[b][i]);
    for (var i2 = 0; i2 < ecLen; i2++)
      for (var b2 = 0; b2 < ecBlocks.length; b2++) result.push(ecBlocks[b2][i2]);

    return result;
  }

  // ---- Matrix construction ----------------------------------------------
  function newGrid(size, fill) {
    var g = [];
    for (var i = 0; i < size; i++) g.push(new Array(size).fill(fill));
    return g;
  }

  function placeFinder(m, reserved, size, row, col) {
    for (var r = -1; r <= 7; r++) {
      for (var c = -1; c <= 7; c++) {
        var rr = row + r, cc = col + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        var inRing = (r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
                     (c >= 0 && c <= 6 && (r === 0 || r === 6));
        var inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        m[rr][cc] = inRing || inCore;
        reserved[rr][cc] = true;
      }
    }
  }

  function buildMatrix(codewords, version, ecl, mask) {
    var size = version * 4 + 17;
    var m = newGrid(size, false);
    var reserved = newGrid(size, false);

    placeFinder(m, reserved, size, 0, 0);
    placeFinder(m, reserved, size, 0, size - 7);
    placeFinder(m, reserved, size, size - 7, 0);

    // Timing patterns.
    for (var i = 8; i < size - 8; i++) {
      m[6][i] = m[i][6] = (i % 2 === 0);
      reserved[6][i] = reserved[i][6] = true;
    }

    // Alignment patterns. Every centre-pair is used except the three that would
    // collide with a finder (top-left, top-right, bottom-left). Note that centres
    // sitting *on* the timing row/column are legitimate and must still be drawn —
    // their modules coincide with the timing pattern by design.
    var centers = ALIGN[version - 1];
    var last = centers.length - 1;
    for (var a = 0; a < centers.length; a++) {
      for (var b = 0; b < centers.length; b++) {
        if ((a === 0 && b === 0) || (a === 0 && b === last) ||
            (a === last && b === 0)) continue;
        var cy = centers[a], cx = centers[b];
        for (var dy = -2; dy <= 2; dy++) {
          for (var dx = -2; dx <= 2; dx++) {
            m[cy + dy][cx + dx] =
              Math.max(Math.abs(dy), Math.abs(dx)) !== 1;
            reserved[cy + dy][cx + dx] = true;
          }
        }
      }
    }

    // Dark module + reserve format areas.
    m[size - 8][8] = true;
    reserved[size - 8][8] = true;
    for (var k = 0; k <= 8; k++) {
      if (!reserved[8][k]) reserved[8][k] = true;
      if (!reserved[k][8]) reserved[k][8] = true;
    }
    for (var k2 = 0; k2 < 8; k2++) {
      reserved[8][size - 1 - k2] = true;
      reserved[size - 1 - k2][8] = true;
    }
    // Reserve version info blocks (v7+).
    if (version >= 7) {
      for (var r2 = 0; r2 < 6; r2++) {
        for (var c2 = 0; c2 < 3; c2++) {
          reserved[r2][size - 11 + c2] = true;
          reserved[size - 11 + c2][r2] = true;
        }
      }
    }

    // Place data bits, zig-zag upward in two-column strips, skipping col 6.
    var bitIdx = 0;
    var totalBits = codewords.length * 8;
    function bitAt(n) {
      if (n >= totalBits) return 0;
      return (codewords[n >> 3] >> (7 - (n & 7))) & 1;
    }
    var up = true;
    for (var col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--; // vertical timing pattern column
      for (var rowStep = 0; rowStep < size; rowStep++) {
        var row = up ? size - 1 - rowStep : rowStep;
        for (var cOff = 0; cOff < 2; cOff++) {
          var c3 = col - cOff;
          if (reserved[row][c3]) continue;
          var bit = bitAt(bitIdx++) === 1;
          if (maskFn(mask, row, c3)) bit = !bit;
          m[row][c3] = bit;
        }
      }
      up = !up;
    }

    placeFormat(m, size, ecl, mask);
    if (version >= 7) placeVersion(m, size, version);
    return m;
  }

  function maskFn(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
    return false;
  }

  function bchFormat(data) {
    var d = data << 10;
    for (var i = 14; i >= 10; i--) if ((d >> i) & 1) d ^= 0x537 << (i - 10);
    return ((data << 10) | d) ^ 0x5412;
  }

  function placeFormat(m, size, ecl, mask) {
    var bits = bchFormat((ECL_BITS[ecl] << 3) | mask);
    for (var i = 0; i < 15; i++) {
      var bit = ((bits >> i) & 1) === 1;
      // Copy 1: down column 8 beside the top-left finder, then left along row 8.
      if (i < 6) m[i][8] = bit;
      else if (i < 8) m[i + 1][8] = bit;
      else m[size - 15 + i][8] = bit;
      // Copy 2: left from the top-right finder, then down beside the bottom-left.
      if (i < 8) m[8][size - 1 - i] = bit;
      else if (i === 8) m[8][7] = bit;
      else m[8][14 - i] = bit;
    }
    m[size - 8][8] = true; // dark module
  }

  function placeVersion(m, size, version) {
    var d = version << 12;
    for (var i = 17; i >= 12; i--) if ((d >> i) & 1) d ^= 0x1f25 << (i - 12);
    var bits = (version << 12) | d;
    for (var j = 0; j < 18; j++) {
      var bit = ((bits >> j) & 1) === 1;
      var r = Math.floor(j / 3), c = j % 3;
      m[r][size - 11 + c] = bit;
      m[size - 11 + c][r] = bit;
    }
  }

  // ---- Mask penalty scoring (ISO/IEC 18004 rules 1–4) --------------------
  function penalty(m) {
    var size = m.length, score = 0, i, j, run, dark = 0;

    // Rule 1: runs of 5+ same-colour modules in a row/column.
    for (i = 0; i < size; i++) {
      run = 1;
      for (j = 1; j < size; j++) {
        if (m[i][j] === m[i][j - 1]) { run++; }
        else { if (run >= 5) score += 3 + (run - 5); run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
      run = 1;
      for (j = 1; j < size; j++) {
        if (m[j][i] === m[j - 1][i]) { run++; }
        else { if (run >= 5) score += 3 + (run - 5); run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }

    // Rule 2: 2x2 blocks of the same colour.
    for (i = 0; i < size - 1; i++)
      for (j = 0; j < size - 1; j++)
        if (m[i][j] === m[i][j + 1] && m[i][j] === m[i + 1][j] &&
            m[i][j] === m[i + 1][j + 1]) score += 3;

    // Rule 3: finder-like 1:1:3:1:1 patterns.
    var p1 = [true, false, true, true, true, false, true, false, false, false, false];
    var p2 = [false, false, false, false, true, false, true, true, true, false, true];
    function matches(get, at) {
      for (var k = 0; k < 11; k++) if (get(at + k) !== p1[k]) return false;
      return true;
    }
    function matches2(get, at) {
      for (var k = 0; k < 11; k++) if (get(at + k) !== p2[k]) return false;
      return true;
    }
    for (i = 0; i < size; i++) {
      for (j = 0; j <= size - 11; j++) {
        var rowGet = (function (r) { return function (x) { return m[r][x]; }; })(i);
        var colGet = (function (c) { return function (x) { return m[x][c]; }; })(i);
        if (matches(rowGet, j) || matches2(rowGet, j)) score += 40;
        if (matches(colGet, j) || matches2(colGet, j)) score += 40;
      }
    }

    // Rule 4: deviation from 50% dark.
    for (i = 0; i < size; i++) for (j = 0; j < size; j++) if (m[i][j]) dark++;
    var pct = (dark * 100) / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  // ---- Public API -------------------------------------------------------
  function matrix(text, opts) {
    opts = opts || {};
    var ecl = opts.ecl && TABLE[opts.ecl] ? opts.ecl : 'M';
    var bytes = utf8Bytes(String(text));
    var min = opts.minVersion || 1;

    var version = 0;
    for (var v = min; v <= 10; v++) {
      var headerBits = 4 + (v < 10 ? 8 : 16);
      if (bytes.length * 8 + headerBits <= dataCapacity(v, ecl) * 8) { version = v; break; }
    }
    if (!version) {
      if (ecl === 'M') return matrix(text, Object.assign({}, opts, { ecl: 'L' }));
      throw new Error('QR: payload too long (' + bytes.length + ' bytes). Shorten the URL.');
    }

    var cw = buildCodewords(bytes, version, ecl);
    var best = null, bestScore = Infinity;
    for (var mask = 0; mask < 8; mask++) {
      var cand = buildMatrix(cw, version, ecl, mask);
      var s = penalty(cand);
      if (s < bestScore) { bestScore = s; best = cand; }
    }
    return best;
  }

  function svg(text, opts) {
    opts = opts || {};
    var m = matrix(text, opts);
    var n = m.length;
    var margin = opts.margin == null ? 4 : opts.margin;
    var total = n + margin * 2;
    var dark = opts.dark || '#1b1410';
    var light = opts.light || '#ffffff';
    var px = opts.size || 220;

    // One path for every dark module keeps the SVG small and crisp at any size.
    var d = [];
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (m[r][c]) d.push('M' + (c + margin) + ' ' + (r + margin) + 'h1v1h-1z');
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + px + '" height="' + px +
      '" viewBox="0 0 ' + total + ' ' + total + '" shape-rendering="crispEdges" role="img" ' +
      'aria-label="QR code">' +
      '<rect width="' + total + '" height="' + total + '" fill="' + light + '"/>' +
      '<path d="' + d.join('') + '" fill="' + dark + '"/></svg>';
  }

  function render(el, text, opts) {
    if (typeof el === 'string') el = document.querySelector(el);
    if (!el) return;
    try {
      el.innerHTML = svg(text, opts);
    } catch (e) {
      el.innerHTML = '<span class="qr-error">' + e.message + '</span>';
    }
  }

  var QR = { matrix: matrix, svg: svg, render: render };
  if (typeof module !== 'undefined' && module.exports) module.exports = QR;
  global.QR = QR;
})(typeof window !== 'undefined' ? window : globalThis);
