(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.PortageAead = make();
})(this, function () {
  'use strict';
  var block = new Int32Array(16), blockBytes = new Uint8Array(block.buffer);
  var one = new Int32Array(4), oneBytes = new Uint8Array(one.buffer);
  var SCRATCH = 65536 + 64;
  var scratch = new Uint8Array(SCRATCH), scratchWords = new Int32Array(scratch.buffer);

  function keyWords(key) {
    var k = new Int32Array(8), i;
    for (i = 0; i < 8; i++) k[i] = key[i * 4] | key[i * 4 + 1] << 8 | key[i * 4 + 2] << 16 | key[i * 4 + 3] << 24;
    return k;
  }

  function chacha(k, counter, n0, n1, n2, words, at, blocks, xor) {
    var k0 = k[0] | 0, k1 = k[1] | 0, k2 = k[2] | 0, k3 = k[3] | 0, k4 = k[4] | 0, k5 = k[5] | 0, k6 = k[6] | 0, k7 = k[7] | 0;
    var a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0, i = 0, j = 0, l = 0, m = 0, n = 0, o = 0, p = 0, q = 0, r = 0;
    counter = counter | 0; n0 = n0 | 0; n1 = n1 | 0; n2 = n2 | 0; at = at | 0; blocks = blocks | 0;
    for (; (blocks | 0) > 0; blocks = blocks - 1 | 0) {
      a = 0x61707865; b = 0x3320646e; c = 0x79622d32; d = 0x6b206574;
      e = k0; f = k1; g = k2; h = k3; i = k4; j = k5; l = k6; m = k7;
      n = counter; o = n0; p = n1; q = n2;
      for (r = 10; (r | 0) > 0; r = r - 1 | 0) {
        a = a + e | 0; n = n ^ a; n = n << 16 | n >>> 16; i = i + n | 0; e = e ^ i; e = e << 12 | e >>> 20;
        a = a + e | 0; n = n ^ a; n = n << 8 | n >>> 24; i = i + n | 0; e = e ^ i; e = e << 7 | e >>> 25;
        b = b + f | 0; o = o ^ b; o = o << 16 | o >>> 16; j = j + o | 0; f = f ^ j; f = f << 12 | f >>> 20;
        b = b + f | 0; o = o ^ b; o = o << 8 | o >>> 24; j = j + o | 0; f = f ^ j; f = f << 7 | f >>> 25;
        c = c + g | 0; p = p ^ c; p = p << 16 | p >>> 16; l = l + p | 0; g = g ^ l; g = g << 12 | g >>> 20;
        c = c + g | 0; p = p ^ c; p = p << 8 | p >>> 24; l = l + p | 0; g = g ^ l; g = g << 7 | g >>> 25;
        d = d + h | 0; q = q ^ d; q = q << 16 | q >>> 16; m = m + q | 0; h = h ^ m; h = h << 12 | h >>> 20;
        d = d + h | 0; q = q ^ d; q = q << 8 | q >>> 24; m = m + q | 0; h = h ^ m; h = h << 7 | h >>> 25;
        a = a + f | 0; q = q ^ a; q = q << 16 | q >>> 16; l = l + q | 0; f = f ^ l; f = f << 12 | f >>> 20;
        a = a + f | 0; q = q ^ a; q = q << 8 | q >>> 24; l = l + q | 0; f = f ^ l; f = f << 7 | f >>> 25;
        b = b + g | 0; n = n ^ b; n = n << 16 | n >>> 16; m = m + n | 0; g = g ^ m; g = g << 12 | g >>> 20;
        b = b + g | 0; n = n ^ b; n = n << 8 | n >>> 24; m = m + n | 0; g = g ^ m; g = g << 7 | g >>> 25;
        c = c + h | 0; o = o ^ c; o = o << 16 | o >>> 16; i = i + o | 0; h = h ^ i; h = h << 12 | h >>> 20;
        c = c + h | 0; o = o ^ c; o = o << 8 | o >>> 24; i = i + o | 0; h = h ^ i; h = h << 7 | h >>> 25;
        d = d + e | 0; p = p ^ d; p = p << 16 | p >>> 16; j = j + p | 0; e = e ^ j; e = e << 12 | e >>> 20;
        d = d + e | 0; p = p ^ d; p = p << 8 | p >>> 24; j = j + p | 0; e = e ^ j; e = e << 7 | e >>> 25;
      }
      a = a + 0x61707865 | 0; b = b + 0x3320646e | 0; c = c + 0x79622d32 | 0; d = d + 0x6b206574 | 0;
      e = e + k0 | 0; f = f + k1 | 0; g = g + k2 | 0; h = h + k3 | 0; i = i + k4 | 0; j = j + k5 | 0; l = l + k6 | 0; m = m + k7 | 0;
      n = n + counter | 0; o = o + n0 | 0; p = p + n1 | 0; q = q + n2 | 0;
      if (xor) {
        words[at] ^= a; words[at + 1] ^= b; words[at + 2] ^= c; words[at + 3] ^= d;
        words[at + 4] ^= e; words[at + 5] ^= f; words[at + 6] ^= g; words[at + 7] ^= h;
        words[at + 8] ^= i; words[at + 9] ^= j; words[at + 10] ^= l; words[at + 11] ^= m;
        words[at + 12] ^= n; words[at + 13] ^= o; words[at + 14] ^= p; words[at + 15] ^= q;
      } else {
        words[at] = a; words[at + 1] = b; words[at + 2] = c; words[at + 3] = d;
        words[at + 4] = e; words[at + 5] = f; words[at + 6] = g; words[at + 7] = h;
        words[at + 8] = i; words[at + 9] = j; words[at + 10] = l; words[at + 11] = m;
        words[at + 12] = n; words[at + 13] = o; words[at + 14] = p; words[at + 15] = q;
      }
      counter = counter + 1 | 0; at = at + 16 | 0;
    }
  }

  function crypt(k, n0, n1, n2, bytes, words, at, length) {
    var whole = length >>> 6, rest = length & 63, i, from;
    if (whole) chacha(k, 1, n0, n1, n2, words, at >> 2, whole, true);
    if (!rest) return;
    chacha(k, 1 + whole, n0, n1, n2, block, 0, 1, false);
    from = at + (whole << 6);
    for (i = 0; i < rest; i++) bytes[from + i] ^= blockBytes[i];
  }

  var pr = new Float64Array(12), ph = new Float64Array(6), pad = new Int32Array(4), tag = new Int32Array(4);

  function limbs(into, at, w0, w1, w2, w3) {
    into[at] = w0 & 0x3fffff;
    into[at + 1] = (w0 >>> 22 | w1 << 10) & 0x3fffff;
    into[at + 2] = (w1 >>> 12 | w2 << 20) & 0x3fffff;
    into[at + 3] = w2 >>> 2 & 0x3fffff;
    into[at + 4] = (w2 >>> 24 | w3 << 8) & 0x3fffff;
    into[at + 5] = w3 >>> 14;
  }

  function polyStart(words) {
    var i;
    limbs(pr, 0, words[0] & 0x0fffffff, words[1] & 0x0ffffffc, words[2] & 0x0ffffffc, words[3] & 0x0ffffffc);
    for (i = 0; i < 4; i++) pad[i] = words[4 + i];
    for (i = 0; i < 6; i++) ph[i] = 0;
    square();
  }

  function square() {
    var r0 = pr[0], r1 = pr[1], r2 = pr[2], r3 = pr[3], r4 = pr[4], r5 = pr[5], c;
    var d0 = r0 * r0 + 20 * (r1 * r5 + r2 * r4 + r3 * r3 + r4 * r2 + r5 * r1);
    var d1 = r0 * r1 + r1 * r0 + 20 * (r2 * r5 + r3 * r4 + r4 * r3 + r5 * r2);
    var d2 = r0 * r2 + r1 * r1 + r2 * r0 + 20 * (r3 * r5 + r4 * r4 + r5 * r3);
    var d3 = r0 * r3 + r1 * r2 + r2 * r1 + r3 * r0 + 20 * (r4 * r5 + r5 * r4);
    var d4 = r0 * r4 + r1 * r3 + r2 * r2 + r3 * r1 + r4 * r0 + 20 * (r5 * r5);
    var d5 = r0 * r5 + r1 * r4 + r2 * r3 + r3 * r2 + r4 * r1 + r5 * r0;
    c = d0 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; d0 -= c * 4194304; d1 += c;
    c = d1 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; d1 -= c * 4194304; d2 += c;
    c = d2 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; d2 -= c * 4194304; d3 += c;
    c = d3 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; d3 -= c * 4194304; d4 += c;
    c = d4 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; d4 -= c * 4194304; d5 += c;
    c = d5 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; d5 -= c * 4194304; d0 += c * 20;
    c = d0 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; d0 -= c * 4194304; d1 += c;
    pr[6] = d0; pr[7] = d1; pr[8] = d2; pr[9] = d3; pr[10] = d4; pr[11] = d5;
  }

  function polyBlocks(words, at, blocks) {
    var r0 = pr[0], r1 = pr[1], r2 = pr[2], r3 = pr[3], r4 = pr[4], r5 = pr[5];
    var q0 = pr[6], q1 = pr[7], q2 = pr[8], q3 = pr[9], q4 = pr[10], q5 = pr[11];
    var s1 = r1 * 20, s2 = r2 * 20, s3 = r3 * 20, s4 = r4 * 20, s5 = r5 * 20;
    var t1 = q1 * 20, t2 = q2 * 20, t3 = q3 * 20, t4 = q4 * 20, t5 = q5 * 20;
    var h0 = ph[0], h1 = ph[1], h2 = ph[2], h3 = ph[3], h4 = ph[4], h5 = ph[5];
    var d0 = 0.5, d1 = 0.5, d2 = 0.5, d3 = 0.5, d4 = 0.5, d5 = 0.5, c = 0.5, e = 0.5;
    var m0 = 0, m1 = 0, m2 = 0, m3 = 0, m4 = 0, m5 = 0, w0 = 0, w1 = 0, w2 = 0, w3 = 0;
    at = at | 0; blocks = blocks | 0;
    for (; (blocks | 0) > 1; blocks = blocks - 2 | 0) {
      w0 = words[at] | 0; w1 = words[at + 1] | 0; w2 = words[at + 2] | 0; w3 = words[at + 3] | 0;
      h0 += w0 & 0x3fffff; h1 += (w0 >>> 22 | w1 << 10) & 0x3fffff; h2 += (w1 >>> 12 | w2 << 20) & 0x3fffff;
      h3 += w2 >>> 2 & 0x3fffff; h4 += (w2 >>> 24 | w3 << 8) & 0x3fffff; h5 += w3 >>> 14 | 0x40000;
      w0 = words[at + 4] | 0; w1 = words[at + 5] | 0; w2 = words[at + 6] | 0; w3 = words[at + 7] | 0;
      m0 = w0 & 0x3fffff; m1 = (w0 >>> 22 | w1 << 10) & 0x3fffff; m2 = (w1 >>> 12 | w2 << 20) & 0x3fffff;
      m3 = w2 >>> 2 & 0x3fffff; m4 = (w2 >>> 24 | w3 << 8) & 0x3fffff; m5 = w3 >>> 14 | 0x40000;
      d0 = h0 * q0 + h1 * t5 + h2 * t4 + h3 * t3 + h4 * t2 + h5 * t1 + m0 * r0 + m1 * s5 + m2 * s4 + m3 * s3 + m4 * s2 + m5 * s1;
      d1 = h0 * q1 + h1 * q0 + h2 * t5 + h3 * t4 + h4 * t3 + h5 * t2 + m0 * r1 + m1 * r0 + m2 * s5 + m3 * s4 + m4 * s3 + m5 * s2;
      d2 = h0 * q2 + h1 * q1 + h2 * q0 + h3 * t5 + h4 * t4 + h5 * t3 + m0 * r2 + m1 * r1 + m2 * r0 + m3 * s5 + m4 * s4 + m5 * s3;
      d3 = h0 * q3 + h1 * q2 + h2 * q1 + h3 * q0 + h4 * t5 + h5 * t4 + m0 * r3 + m1 * r2 + m2 * r1 + m3 * r0 + m4 * s5 + m5 * s4;
      d4 = h0 * q4 + h1 * q3 + h2 * q2 + h3 * q1 + h4 * q0 + h5 * t5 + m0 * r4 + m1 * r3 + m2 * r2 + m3 * r1 + m4 * r0 + m5 * s5;
      d5 = h0 * q5 + h1 * q4 + h2 * q3 + h3 * q2 + h4 * q1 + h5 * q0 + m0 * r5 + m1 * r4 + m2 * r3 + m3 * r2 + m4 * r1 + m5 * r0;
      c = d0 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; h0 = d0 - c * 4194304; d1 += c; e = d3 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; h3 = d3 - e * 4194304; d4 += e;
      c = d1 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; h1 = d1 - c * 4194304; d2 += c; e = d4 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; h4 = d4 - e * 4194304; d5 += e;
      c = d2 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; h2 = d2 - c * 4194304; h3 += c; e = d5 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; h5 = d5 - e * 4194304; h0 += e * 20;
      c = h3 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; h3 -= c * 4194304; h4 += c; e = h0 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; h0 -= e * 4194304; h1 += e;
      at = at + 8 | 0;
    }
    if (blocks) {
      w0 = words[at] | 0; w1 = words[at + 1] | 0; w2 = words[at + 2] | 0; w3 = words[at + 3] | 0;
      h0 += w0 & 0x3fffff; h1 += (w0 >>> 22 | w1 << 10) & 0x3fffff; h2 += (w1 >>> 12 | w2 << 20) & 0x3fffff;
      h3 += w2 >>> 2 & 0x3fffff; h4 += (w2 >>> 24 | w3 << 8) & 0x3fffff; h5 += w3 >>> 14 | 0x40000;
      d0 = h0 * r0 + h1 * s5 + h2 * s4 + h3 * s3 + h4 * s2 + h5 * s1;
      d1 = h0 * r1 + h1 * r0 + h2 * s5 + h3 * s4 + h4 * s3 + h5 * s2;
      d2 = h0 * r2 + h1 * r1 + h2 * r0 + h3 * s5 + h4 * s4 + h5 * s3;
      d3 = h0 * r3 + h1 * r2 + h2 * r1 + h3 * r0 + h4 * s5 + h5 * s4;
      d4 = h0 * r4 + h1 * r3 + h2 * r2 + h3 * r1 + h4 * r0 + h5 * s5;
      d5 = h0 * r5 + h1 * r4 + h2 * r3 + h3 * r2 + h4 * r1 + h5 * r0;
      c = d0 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; h0 = d0 - c * 4194304; d1 += c; e = d3 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; h3 = d3 - e * 4194304; d4 += e;
      c = d1 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; h1 = d1 - c * 4194304; d2 += c; e = d4 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; h4 = d4 - e * 4194304; d5 += e;
      c = d2 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; h2 = d2 - c * 4194304; h3 += c; e = d5 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; h5 = d5 - e * 4194304; h0 += e * 20;
      c = h3 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; h3 -= c * 4194304; h4 += c; e = h0 * 2.384185791015625e-7 + 6755399441055744 - 6755399441055744; h0 -= e * 4194304; h1 += e;
    }
    ph[0] = h0; ph[1] = h1; ph[2] = h2; ph[3] = h3; ph[4] = h4; ph[5] = h5;
  }

  function polyPadded(bytes, words, at, length) {
    var whole = length >>> 4, rest = length & 15, i;
    if (whole) polyBlocks(words, at >> 2, whole);
    if (!rest) return;
    one[0] = one[1] = one[2] = one[3] = 0;
    for (i = 0; i < rest; i++) oneBytes[i] = bytes[at + (whole << 4) + i];
    polyBlocks(one, 0, 1);
  }

  function polyFinish() {
    var h0 = ph[0] | 0, h1 = ph[1] | 0, h2 = ph[2] | 0, h3 = ph[3] | 0, h4 = ph[4] | 0, h5 = ph[5] | 0, i = 0, c = 0, low = 0, high = 0;
    for (i = 0; i < 3; i++) {
      h1 = h1 + (h0 >> 22) | 0; h0 &= 0x3fffff; h2 = h2 + (h1 >> 22) | 0; h1 &= 0x3fffff; h3 = h3 + (h2 >> 22) | 0; h2 &= 0x3fffff;
      h4 = h4 + (h3 >> 22) | 0; h3 &= 0x3fffff; h5 = h5 + (h4 >> 22) | 0; h4 &= 0x3fffff; h0 = h0 + (h5 >> 20) * 5 | 0; h5 &= 0xfffff;
    }
    c = h0 + 5 >> 22; c = h1 + c >> 22; c = h2 + c >> 22; c = h3 + c >> 22; c = h4 + c >> 22; c = h5 + c >> 20;
    h0 = h0 + c * 5 | 0; h1 = h1 + (h0 >> 22) | 0; h0 &= 0x3fffff; h2 = h2 + (h1 >> 22) | 0; h1 &= 0x3fffff; h3 = h3 + (h2 >> 22) | 0; h2 &= 0x3fffff;
    h4 = h4 + (h3 >> 22) | 0; h3 &= 0x3fffff; h5 = h5 + (h4 >> 22) | 0; h4 &= 0x3fffff;
    tag[0] = h0 | h1 << 22; tag[1] = h1 >> 10 | h2 << 12; tag[2] = h2 >> 20 | h3 << 2 | h4 << 24; tag[3] = h4 >> 8 | h5 << 14;
    for (i = 0, c = 0; i < 4; i++) {
      low = (tag[i] & 0xffff) + (pad[i] & 0xffff) + c | 0; high = (tag[i] >>> 16) + (pad[i] >>> 16) + (low >> 16) | 0;
      tag[i] = high << 16 | low & 0xffff; c = high >> 16;
    }
  }

  function mac(k, n0, n1, n2, bytes, words, at, length, aad) {
    var i, padded;
    chacha(k, 0, n0, n1, n2, block, 0, 1, false);
    polyStart(block);
    if (aad && aad.length) {
      padded = new Uint8Array(aad.length + 15 & -16);
      for (i = 0; i < aad.length; i++) padded[i] = aad[i];
      polyBlocks(new Int32Array(padded.buffer), 0, padded.length >> 4);
    }
    polyPadded(bytes, words, at, length);
    one[0] = aad ? aad.length : 0; one[1] = 0; one[2] = length; one[3] = 0;
    polyBlocks(one, 0, 1);
    polyFinish();
  }

  function sealInPlace(k, n0, n1, n2, bytes, words, at, length, aad) {
    var end = at + length, i, w;
    crypt(k, n0, n1, n2, bytes, words, at, length);
    mac(k, n0, n1, n2, bytes, words, at, length, aad);
    for (i = 0; i < 4; i++) {
      w = tag[i];
      bytes[end + i * 4] = w; bytes[end + i * 4 + 1] = w >>> 8; bytes[end + i * 4 + 2] = w >>> 16; bytes[end + i * 4 + 3] = w >>> 24;
    }
  }

  function openInPlace(k, n0, n1, n2, bytes, words, at, length, aad) {
    var end = at + length, i, o, bad = 0;
    mac(k, n0, n1, n2, bytes, words, at, length, aad);
    for (i = 0; i < 4; i++) {
      o = end + i * 4;
      bad |= tag[i] ^ (bytes[o] | bytes[o + 1] << 8 | bytes[o + 2] << 16 | bytes[o + 3] << 24);
    }
    if (bad) return false;
    crypt(k, n0, n1, n2, bytes, words, at, length);
    return true;
  }

  function fit(length) {
    if (length + 64 <= SCRATCH) return;
    SCRATCH = length + 1024 & -64;
    scratch = new Uint8Array(SCRATCH); scratchWords = new Int32Array(scratch.buffer);
  }
  function copyOut(length) { var out = new Uint8Array(length); out.set(scratch.subarray(0, length)); return out; }

  function seal(key, n0, n1, n2, plain, aad) {
    var k = key instanceof Int32Array ? key : keyWords(key);
    fit(plain.length + 16); scratch.set(plain, 0);
    sealInPlace(k, n0, n1, n2, scratch, scratchWords, 0, plain.length, aad);
    return copyOut(plain.length + 16);
  }
  function open(key, n0, n1, n2, sealed, aad) {
    var k = key instanceof Int32Array ? key : keyWords(key), length = sealed.length - 16;
    if (length < 0) return null;
    fit(sealed.length); scratch.set(sealed, 0);
    return openInPlace(k, n0, n1, n2, scratch, scratchWords, 0, length, aad) ? copyOut(length) : null;
  }
  function poly1305(key, message) {
    var out = new Uint8Array(16), i, whole = message.length >>> 4, rest = message.length & 15, k = keyWords(key), last, limb;
    fit(message.length); scratch.set(message, 0);
    polyStart(k);
    if (whole) polyBlocks(scratchWords, 0, whole);
    if (rest) {
      last = new Uint8Array(16);
      for (i = 0; i < rest; i++) last[i] = message[(whole << 4) + i];
      last[rest] = 1;
      limb = new Int32Array(last.buffer);
      ph[5] -= 262144;
      polyBlocks(limb, 0, 1);
    }
    polyFinish();
    for (i = 0; i < 16; i++) out[i] = tag[i >> 2] >>> (i & 3) * 8;
    return out;
  }

  return { keyWords: keyWords, chacha: chacha, seal: seal, open: open, sealInPlace: sealInPlace, openInPlace: openInPlace, poly1305: poly1305 };
});
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.PortageHash = make();
})(this, function () {
  'use strict';
  var IV = new Int32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  var S = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 14, 10, 4, 8, 9, 15, 13, 6, 1, 12, 0, 2, 11, 7, 5, 3,
    11, 8, 12, 0, 5, 2, 15, 13, 10, 14, 3, 6, 7, 1, 9, 4, 7, 9, 3, 1, 13, 12, 11, 14, 2, 6, 5, 10, 4, 0, 15, 8,
    9, 0, 5, 7, 2, 4, 10, 15, 14, 1, 11, 12, 6, 8, 3, 13, 2, 12, 6, 10, 0, 11, 8, 3, 4, 13, 7, 5, 15, 14, 1, 9,
    12, 5, 1, 15, 14, 13, 4, 10, 0, 7, 6, 3, 9, 2, 8, 11, 13, 11, 7, 14, 12, 1, 3, 9, 5, 0, 15, 4, 8, 6, 2, 10,
    6, 15, 14, 9, 11, 3, 0, 8, 12, 2, 13, 7, 1, 4, 10, 5, 10, 2, 8, 4, 7, 6, 1, 5, 15, 11, 9, 14, 3, 12, 13, 0];
  var v = new Int32Array(16), m = new Int32Array(16);

  function g(a, b, c, d, x, y) {
    var t;
    v[a] = v[a] + v[b] + x; t = v[d] ^ v[a]; v[d] = t << 16 | t >>> 16;
    v[c] = v[c] + v[d]; t = v[b] ^ v[c]; v[b] = t << 20 | t >>> 12;
    v[a] = v[a] + v[b] + y; t = v[d] ^ v[a]; v[d] = t << 24 | t >>> 8;
    v[c] = v[c] + v[d]; t = v[b] ^ v[c]; v[b] = t << 25 | t >>> 7;
  }
  function compress(h, block, at, count, last) {
    var i, s;
    for (i = 0; i < 16; i++, at += 4) m[i] = block[at] | block[at + 1] << 8 | block[at + 2] << 16 | block[at + 3] << 24;
    for (i = 0; i < 8; i++) { v[i] = h[i]; v[i + 8] = IV[i]; }
    v[12] ^= count; v[13] ^= Math.floor(count / 4294967296);
    if (last) v[14] = ~v[14];
    for (i = 0; i < 160; i += 16) {
      s = i;
      g(0, 4, 8, 12, m[S[s]], m[S[s + 1]]); g(1, 5, 9, 13, m[S[s + 2]], m[S[s + 3]]);
      g(2, 6, 10, 14, m[S[s + 4]], m[S[s + 5]]); g(3, 7, 11, 15, m[S[s + 6]], m[S[s + 7]]);
      g(0, 5, 10, 15, m[S[s + 8]], m[S[s + 9]]); g(1, 6, 11, 12, m[S[s + 10]], m[S[s + 11]]);
      g(2, 7, 8, 13, m[S[s + 12]], m[S[s + 13]]); g(3, 4, 9, 14, m[S[s + 14]], m[S[s + 15]]);
    }
    for (i = 0; i < 8; i++) h[i] ^= v[i] ^ v[i + 8];
  }

  function join() {
    var i, total = 0, out, at = 0;
    for (i = 0; i < arguments.length; i++) total += arguments[i].length;
    out = new Uint8Array(total);
    for (i = 0; i < arguments.length; i++) { out.set(arguments[i], at); at += arguments[i].length; }
    return out;
  }
  function blake2s(message, key, size) {
    var h = new Int32Array(IV), out, i, at = 0, first;
    size = size || 32;
    h[0] ^= 0x01010000 ^ (key ? key.length : 0) << 8 ^ size;
    if (key && key.length) { first = new Uint8Array(64); first.set(key, 0); message = join(first, message); }
    for (; message.length - at > 64; at += 64) compress(h, message, at, at + 64, false);
    first = new Uint8Array(64); first.set(message.subarray(at), 0);
    compress(h, first, 0, message.length, true);
    out = new Uint8Array(size);
    for (i = 0; i < size; i++) out[i] = h[i >> 2] >>> (i & 3) * 8;
    return out;
  }
  function hmac(key, message) {
    var inner = new Uint8Array(64), outer = new Uint8Array(64), i;
    if (key.length > 64) key = blake2s(key);
    for (i = 0; i < 64; i++) { inner[i] = (key[i] | 0) ^ 0x36; outer[i] = (key[i] | 0) ^ 0x5c; }
    return blake2s(join(outer, blake2s(join(inner, message))));
  }
  function kdf(chain, input, count) {
    var secret = hmac(chain, input), out = [], last = new Uint8Array(0), i;
    for (i = 1; i <= count; i++) { last = hmac(secret, join(last, new Uint8Array([i]))); out.push(last); }
    return out;
  }
  function ascii(text) {
    var out = new Uint8Array(text.length), i;
    for (i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
    return out;
  }
  return { blake2s: blake2s, hmac: hmac, kdf: kdf, join: join, ascii: ascii };
});
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./aead'));
  else root.PortageCurve = make(root.PortageAead);
})(this, function (aead) {
  'use strict';
  var W = 19 / Math.pow(2, 255), BITS = [0, 22, 43, 64, 85, 107, 128, 149, 170, 192, 213, 234, 255], ROUND = new Float64Array(12), base = new Uint8Array(32), n;
  for (n = 0; n < 12; n++) ROUND[n] = 3 * Math.pow(2, 51 + BITS[n + 1]);
  base[0] = 9;

  function field(first) { var f = new Float64Array(12); f[0] = first || 0; return f; }
  function add(o, a, b) { for (var i = 0; i < 12; i++) o[i] = a[i] + b[i]; }
  function sub(o, a, b) { for (var i = 0; i < 12; i++) o[i] = a[i] - b[i]; }
  function swap(p, q, bit) { var i, t; for (i = 0; i < 12; i++) { t = bit * (p[i] - q[i]); p[i] -= t; q[i] += t; } }
  function mul(o, a, b) {
    var a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3], a4 = a[4], a5 = a[5], a6 = a[6], a7 = a[7], a8 = a[8], a9 = a[9], a10 = a[10], a11 = a[11];
    var b0 = b[0], b1 = b[1], b2 = b[2], b3 = b[3], b4 = b[4], b5 = b[5], b6 = b[6], b7 = b[7], b8 = b[8], b9 = b[9], b10 = b[10], b11 = b[11];
    var w1 = b1 * W, w2 = b2 * W, w3 = b3 * W, w4 = b4 * W, w5 = b5 * W, w6 = b6 * W, w7 = b7 * W, w8 = b8 * W, w9 = b9 * W, w10 = b10 * W, w11 = b11 * W, c = 0.5;
    var h0 = a0 * b0 + a1 * w11 + a2 * w10 + a3 * w9 + a4 * w8 + a5 * w7 + a6 * w6 + a7 * w5 + a8 * w4 + a9 * w3 + a10 * w2 + a11 * w1;
    var h1 = a0 * b1 + a1 * b0 + a2 * w11 + a3 * w10 + a4 * w9 + a5 * w8 + a6 * w7 + a7 * w6 + a8 * w5 + a9 * w4 + a10 * w3 + a11 * w2;
    var h2 = a0 * b2 + a1 * b1 + a2 * b0 + a3 * w11 + a4 * w10 + a5 * w9 + a6 * w8 + a7 * w7 + a8 * w6 + a9 * w5 + a10 * w4 + a11 * w3;
    var h3 = a0 * b3 + a1 * b2 + a2 * b1 + a3 * b0 + a4 * w11 + a5 * w10 + a6 * w9 + a7 * w8 + a8 * w7 + a9 * w6 + a10 * w5 + a11 * w4;
    var h4 = a0 * b4 + a1 * b3 + a2 * b2 + a3 * b1 + a4 * b0 + a5 * w11 + a6 * w10 + a7 * w9 + a8 * w8 + a9 * w7 + a10 * w6 + a11 * w5;
    var h5 = a0 * b5 + a1 * b4 + a2 * b3 + a3 * b2 + a4 * b1 + a5 * b0 + a6 * w11 + a7 * w10 + a8 * w9 + a9 * w8 + a10 * w7 + a11 * w6;
    var h6 = a0 * b6 + a1 * b5 + a2 * b4 + a3 * b3 + a4 * b2 + a5 * b1 + a6 * b0 + a7 * w11 + a8 * w10 + a9 * w9 + a10 * w8 + a11 * w7;
    var h7 = a0 * b7 + a1 * b6 + a2 * b5 + a3 * b4 + a4 * b3 + a5 * b2 + a6 * b1 + a7 * b0 + a8 * w11 + a9 * w10 + a10 * w9 + a11 * w8;
    var h8 = a0 * b8 + a1 * b7 + a2 * b6 + a3 * b5 + a4 * b4 + a5 * b3 + a6 * b2 + a7 * b1 + a8 * b0 + a9 * w11 + a10 * w10 + a11 * w9;
    var h9 = a0 * b9 + a1 * b8 + a2 * b7 + a3 * b6 + a4 * b5 + a5 * b4 + a6 * b3 + a7 * b2 + a8 * b1 + a9 * b0 + a10 * w11 + a11 * w10;
    var h10 = a0 * b10 + a1 * b9 + a2 * b8 + a3 * b7 + a4 * b6 + a5 * b5 + a6 * b4 + a7 * b3 + a8 * b2 + a9 * b1 + a10 * b0 + a11 * w11;
    var h11 = a0 * b11 + a1 * b10 + a2 * b9 + a3 * b8 + a4 * b7 + a5 * b6 + a6 * b5 + a7 * b4 + a8 * b3 + a9 * b2 + a10 * b1 + a11 * b0;
    c = h0 + 2.833419889721787e+22 - 2.833419889721787e+22; h0 -= c; h1 += c; c = h6 + 4.820814132776971e+60 - 4.820814132776971e+60; h6 -= c; h7 += c;
    c = h1 + 5.942112188569825e+28 - 5.942112188569825e+28; h1 -= c; h2 += c; c = h7 + 1.010998000018149e+67 - 1.010998000018149e+67; h7 -= c; h8 += c;
    c = h2 + 1.2461512460483586e+35 - 1.2461512460483586e+35; h2 -= c; h3 += c; c = h8 + 4.2404329554681224e+73 - 4.2404329554681224e+73; h8 -= c; h9 += c;
    c = h3 + 2.6133685779528074e+41 - 2.6133685779528074e+41; h3 -= c; h4 += c; c = h9 + 8.892832453425884e+79 - 8.892832453425884e+79; h9 -= c; h10 += c;
    c = h4 + 1.0961262279981772e+48 - 1.0961262279981772e+48; h4 -= c; h5 += c; c = h10 + 1.8649621365367e+86 - 1.8649621365367e+86; h10 -= c; h11 += c;
    c = h5 + 2.2987433112988333e+54 - 2.2987433112988333e+54; h5 -= c; h6 += c; c = h11 + 3.911109074562213e+92 - 3.911109074562213e+92; h11 -= c; h0 += c * W;
    c = h6 + 4.820814132776971e+60 - 4.820814132776971e+60; h6 -= c; h7 += c; c = h0 + 2.833419889721787e+22 - 2.833419889721787e+22; h0 -= c; h1 += c;
    o[0] = h0; o[1] = h1; o[2] = h2; o[3] = h3; o[4] = h4; o[5] = h5;
    o[6] = h6; o[7] = h7; o[8] = h8; o[9] = h9; o[10] = h10; o[11] = h11;
  }
  function square(o, a) {
    var a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3], a4 = a[4], a5 = a[5], a6 = a[6], a7 = a[7], a8 = a[8], a9 = a[9], a10 = a[10], a11 = a[11];
    var d0 = a0 + a0, d1 = a1 + a1, d2 = a2 + a2, d3 = a3 + a3, d4 = a4 + a4, d5 = a5 + a5, d6 = a6 + a6, d7 = a7 + a7, d8 = a8 + a8, d9 = a9 + a9, d10 = a10 + a10;
    var w6 = a6 * W, w7 = a7 * W, w8 = a8 * W, w9 = a9 * W, w10 = a10 * W, w11 = a11 * W, c = 0.5;
    var h0 = a0 * a0 + d1 * w11 + d2 * w10 + d3 * w9 + d4 * w8 + d5 * w7 + a6 * w6;
    var h1 = d0 * a1 + d2 * w11 + d3 * w10 + d4 * w9 + d5 * w8 + d6 * w7;
    var h2 = d0 * a2 + a1 * a1 + d3 * w11 + d4 * w10 + d5 * w9 + d6 * w8 + a7 * w7;
    var h3 = d0 * a3 + d1 * a2 + d4 * w11 + d5 * w10 + d6 * w9 + d7 * w8;
    var h4 = d0 * a4 + d1 * a3 + a2 * a2 + d5 * w11 + d6 * w10 + d7 * w9 + a8 * w8;
    var h5 = d0 * a5 + d1 * a4 + d2 * a3 + d6 * w11 + d7 * w10 + d8 * w9;
    var h6 = d0 * a6 + d1 * a5 + d2 * a4 + a3 * a3 + d7 * w11 + d8 * w10 + a9 * w9;
    var h7 = d0 * a7 + d1 * a6 + d2 * a5 + d3 * a4 + d8 * w11 + d9 * w10;
    var h8 = d0 * a8 + d1 * a7 + d2 * a6 + d3 * a5 + a4 * a4 + d9 * w11 + a10 * w10;
    var h9 = d0 * a9 + d1 * a8 + d2 * a7 + d3 * a6 + d4 * a5 + d10 * w11;
    var h10 = d0 * a10 + d1 * a9 + d2 * a8 + d3 * a7 + d4 * a6 + a5 * a5 + a11 * w11;
    var h11 = d0 * a11 + d1 * a10 + d2 * a9 + d3 * a8 + d4 * a7 + d5 * a6;
    c = h0 + 2.833419889721787e+22 - 2.833419889721787e+22; h0 -= c; h1 += c; c = h6 + 4.820814132776971e+60 - 4.820814132776971e+60; h6 -= c; h7 += c;
    c = h1 + 5.942112188569825e+28 - 5.942112188569825e+28; h1 -= c; h2 += c; c = h7 + 1.010998000018149e+67 - 1.010998000018149e+67; h7 -= c; h8 += c;
    c = h2 + 1.2461512460483586e+35 - 1.2461512460483586e+35; h2 -= c; h3 += c; c = h8 + 4.2404329554681224e+73 - 4.2404329554681224e+73; h8 -= c; h9 += c;
    c = h3 + 2.6133685779528074e+41 - 2.6133685779528074e+41; h3 -= c; h4 += c; c = h9 + 8.892832453425884e+79 - 8.892832453425884e+79; h9 -= c; h10 += c;
    c = h4 + 1.0961262279981772e+48 - 1.0961262279981772e+48; h4 -= c; h5 += c; c = h10 + 1.8649621365367e+86 - 1.8649621365367e+86; h10 -= c; h11 += c;
    c = h5 + 2.2987433112988333e+54 - 2.2987433112988333e+54; h5 -= c; h6 += c; c = h11 + 3.911109074562213e+92 - 3.911109074562213e+92; h11 -= c; h0 += c * W;
    c = h6 + 4.820814132776971e+60 - 4.820814132776971e+60; h6 -= c; h7 += c; c = h0 + 2.833419889721787e+22 - 2.833419889721787e+22; h0 -= c; h1 += c;
    o[0] = h0; o[1] = h1; o[2] = h2; o[3] = h3; o[4] = h4; o[5] = h5;
    o[6] = h6; o[7] = h7; o[8] = h8; o[9] = h9; o[10] = h10; o[11] = h11;
  }
  function scale(o, a) {
    var i, x, r, c = 0;
    for (i = 0; i < 12; i++) { x = a[i] * 121665 + c; r = ROUND[i]; c = x + r - r; o[i] = x - c; }
    x = o[0] + c * W; r = ROUND[0]; c = x + r - r; o[0] = x - c; o[1] += c;
  }
  function squares(o, a, count) { square(o, a); while (--count) square(o, o); }
  function invert(o, z) {
    var a = field(), b = field(), c = field(), t = field();
    square(a, z); squares(t, a, 2); mul(b, t, z); mul(a, b, a); square(t, a); mul(b, t, b);
    squares(t, b, 5); mul(b, t, b); squares(t, b, 10); mul(c, t, b); squares(t, c, 20); mul(t, t, c);
    squares(t, t, 10); mul(b, t, b); squares(t, b, 50); mul(c, t, b); squares(t, c, 100); mul(t, t, c);
    squares(t, t, 50); mul(t, t, b); squares(t, t, 5); mul(o, t, a);
  }
  function unpack(bytes) {
    var f = field(), i, limb = 0;
    for (i = 0; i < 255; i++) {
      if (i === BITS[limb + 1]) limb++;
      if (bytes[i >> 3] >> (i & 7) & 1) f[limb] += Math.pow(2, i);
    }
    mul(f, f, field(1));
    return f;
  }
  function settle(v) {
    var i, c = 0, width;
    for (i = 0; i < 12; i++) { width = BITS[i + 1] - BITS[i]; v[i] += c; c = v[i] >> width; v[i] &= (1 << width) - 1; }
    return c;
  }
  function pack(f) {
    var v = new Int32Array(12), t, out = new Uint8Array(32), i, mask;
    for (i = 0; i < 12; i++) v[i] = f[i] / Math.pow(2, BITS[i]);
    for (i = 0; i < 3; i++) { mask = settle(v); v[0] += 19 * mask; }
    t = new Int32Array(v); t[0] += 19; mask = -settle(t);
    for (i = 0; i < 12; i++) v[i] ^= mask & (v[i] ^ t[i]);
    for (i = 0; i < 12; i++) { t = BITS[i]; mask = v[i] << (t & 7); t >>= 3; out[t] |= mask; out[t + 1] |= mask >> 8; out[t + 2] |= mask >> 16; if (t < 29) out[t + 3] |= mask >> 24; }
    return out;
  }
  function x25519(secret, point) {
    var z = new Uint8Array(secret), x = unpack(point || base), a = field(1), b = field(), c = field(), d = field(1), e = field(), f = field(), i, bit, last = 0;
    z[0] &= 248; z[31] = z[31] & 127 | 64;
    for (i = 0; i < 12; i++) b[i] = x[i];
    for (i = 254; i >= 0; i--) {
      bit = z[i >>> 3] >>> (i & 7) & 1;
      swap(a, b, bit ^ last); swap(c, d, bit ^ last); last = bit;
      add(e, a, c); sub(a, a, c); add(c, b, d); sub(b, b, d);
      mul(c, c, a); mul(b, b, e); square(d, e); square(f, a);
      add(e, c, b); sub(b, c, b); square(b, b); square(e, e);
      mul(a, d, f); sub(f, d, f); scale(c, f); add(c, c, d); mul(c, f, c);
      mul(d, b, x); for (bit = 0; bit < 12; bit++) b[bit] = e[bit];
    }
    swap(a, b, last); swap(c, d, last);
    invert(c, c); mul(a, a, c);
    return pack(a);
  }

  function words(bytes, at, count) {
    var out = new Int32Array(count), i;
    for (i = 0; i < count; i++) out[i] = bytes[at + i * 4] | bytes[at + i * 4 + 1] << 8 | bytes[at + i * 4 + 2] << 16 | bytes[at + i * 4 + 3] << 24;
    return out;
  }
  var ORDER = [4, 0, 12, 7, 8, 4, 0, 9, 12, 8, 4, 13, 0, 12, 8, 18, 9, 5, 1, 7, 13, 9, 5, 9, 1, 13, 9, 13, 5, 1, 13, 18,
    14, 10, 6, 7, 2, 14, 10, 9, 6, 2, 14, 13, 10, 6, 2, 18, 3, 15, 11, 7, 7, 3, 15, 9, 11, 7, 3, 13, 15, 11, 7, 18,
    1, 0, 3, 7, 2, 1, 0, 9, 3, 2, 1, 13, 0, 3, 2, 18, 6, 5, 4, 7, 7, 6, 5, 9, 4, 7, 6, 13, 5, 4, 7, 18,
    11, 10, 9, 7, 8, 11, 10, 9, 9, 8, 11, 13, 10, 9, 8, 18, 12, 15, 14, 7, 13, 12, 15, 9, 14, 13, 12, 13, 15, 14, 13, 18];
  function salsa(k, n, core) {
    var s = new Int32Array([0x61707865, k[0], k[1], k[2], k[3], 0x3320646e, n[0], n[1], n[2], n[3], 0x79622d32, k[4], k[5], k[6], k[7], 0x6b206574]);
    var x = new Int32Array(s), r, i, t;
    for (r = 0; r < 10; r++) {
      for (i = 0; i < 128; i += 4) {
        t = x[ORDER[i + 1]] + x[ORDER[i + 2]] | 0;
        x[ORDER[i]] ^= t << ORDER[i + 3] | t >>> 32 - ORDER[i + 3];
      }
    }
    if (core) return new Int32Array([x[0], x[5], x[10], x[15], x[6], x[7], x[8], x[9]]);
    for (i = 0; i < 16; i++) x[i] += s[i];
    return x;
  }
  function hchacha(key, nonce) {
    var k = words(key, 0, 8), n = words(nonce, 0, 4), out = new Int32Array(new ArrayBuffer(64)), bytes = new Uint8Array(32), i, v;
    aead.chacha(k, n[0], n[1], n[2], n[3], out, 0, 1, false);
    v = [out[0] - 0x61707865, out[1] - 0x3320646e, out[2] - 0x79622d32, out[3] - 0x6b206574, out[12] - n[0], out[13] - n[1], out[14] - n[2], out[15] - n[3]];
    for (i = 0; i < 32; i++) bytes[i] = v[i >> 2] >>> (i & 3) * 8;
    return bytes;
  }
  function boxKey(theirs, mine) { return salsa(words(x25519(mine, theirs), 0, 8), new Int32Array(4), true); }
  function xsalsa(shared, nonce, bytes) {
    var k = salsa(shared, words(nonce, 0, 4), true), n = new Int32Array(4), out = new Uint8Array(bytes.length + 32), i, j, b;
    n[0] = words(nonce, 16, 1)[0]; n[1] = words(nonce, 20, 1)[0];
    out.set(bytes, 32);
    for (i = 0; i < out.length; i += 64) {
      b = new Uint8Array(salsa(k, n, false).buffer);
      for (j = 0; j < 64 && i + j < out.length; j++) out[i + j] ^= b[j];
      n[2]++;
    }
    return out;
  }
  function boxSeal(shared, nonce, plain) {
    var stream = xsalsa(shared, nonce, plain), out = new Uint8Array(plain.length + 16);
    out.set(stream.subarray(32), 16);
    out.set(aead.poly1305(stream.subarray(0, 32), stream.subarray(32)), 0);
    return out;
  }
  function boxOpen(shared, nonce, sealed) {
    var stream, tag, i, bad = 0;
    if (sealed.length < 16) return null;
    stream = xsalsa(shared, nonce, sealed.subarray(16));
    tag = aead.poly1305(stream.subarray(0, 32), sealed.subarray(16));
    for (i = 0; i < 16; i++) bad |= tag[i] ^ sealed[i];
    return bad ? null : new Uint8Array(stream.subarray(32));
  }
  function random(length) {
    var out = new Uint8Array(length), i, bytes;
    if (typeof require === 'function' && typeof module === 'object') {
      bytes = require('crypto').randomBytes(length);
      for (i = 0; i < length; i++) out[i] = bytes[i];
    } else crypto.getRandomValues(out);
    return out;
  }
  return { x25519: x25519, boxKey: boxKey, boxSeal: boxSeal, boxOpen: boxOpen, random: random, hchacha: hchacha };
});
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./aead'), require('./hash'), require('./curve'));
  else root.PortageWireGuard = make(root.PortageAead, root.PortageHash, root.PortageCurve);
})(this, function (aead, hash, curve) {
  'use strict';
  var NAME = hash.ascii('Noise_IKpsk2_25519_ChaChaPoly_BLAKE2s');
  var CHAIN = hash.blake2s(NAME), START = hash.blake2s(hash.join(CHAIN, hash.ascii('WireGuard v1 zx2c4 Jason@zx2c4.com')));
  var MAC1 = hash.ascii('mac1----'), COOKIE = hash.ascii('cookie--');
  var REKEY_AFTER = 120000, REJECT_AFTER = 180000, RETRY = [300, 600, 1200, 2400, 5000], KEEPALIVE = 10000, WINDOW = 8192;
  var GIVE_UP = 90000, SILENCE = 15000, REKEY_COUNT = Math.pow(2, 48), REJECT_COUNT = Math.pow(2, 52), FLOOD = 20, KEPT = 4;
  var EMPTY = new Uint8Array(0), ZERO = new Uint8Array(32), RING = 512, HEADER = 16, stamped = 0;

  function hex(bytes) { var s = '', i; for (i = 0; i < bytes.length; i++) s += (bytes[i] < 16 ? '0' : '') + bytes[i].toString(16); return s; }
  function same(a, b) { var i, d = a.length ^ b.length; for (i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; }
  function put32(b, at, v) { b[at] = v; b[at + 1] = v >>> 8; b[at + 2] = v >>> 16; b[at + 3] = v >>> 24; }
  function get32(b, at) { return (b[at] | b[at + 1] << 8 | b[at + 2] << 16 | b[at + 3] << 24) >>> 0; }

  function agree(secret, key) {
    var out = curve.x25519(secret, key), i, d = 0;
    for (i = 0; i < 32; i++) d |= out[i];
    return d ? out : null;
  }

  function timestamp() {
    var out = new Uint8Array(12), now = stamped = Math.max(Date.now(), stamped + 1), s = Math.floor(now / 1000) + 10, ns = now % 1000 * 1000000, i;
    out[0] = 0x40;
    for (i = 7; i > 1; i--) { out[i] = s & 255; s = Math.floor(s / 256); }
    out[8] = ns >>> 24; out[9] = ns >>> 16; out[10] = ns >>> 8; out[11] = ns;
    return out;
  }

  function Session(peer, index, remote, sendKey, receiveKey, initiator) {
    this.peer = peer; this.index = index; this.remote = remote; this.initiator = initiator;
    this.sendKey = aead.keyWords(sendKey); this.receiveKey = aead.keyWords(receiveKey);
    this.born = Date.now(); this.counter = 0; this.highest = -1; this.seen = new Int32Array(WINDOW >> 5);
  }
  Session.prototype.fresh = function (n) {
    var word, i, from, to;
    if (n >= REJECT_COUNT) return false;
    if (n > this.highest) {
      from = Math.floor(this.highest / 32); to = Math.floor(n / 32);
      if (to - from >= this.seen.length) for (i = 0; i < this.seen.length; i++) this.seen[i] = 0;
      else for (i = from + 1; i <= to; i++) this.seen[i & this.seen.length - 1] = 0;
      this.highest = n;
    } else if (this.highest - n >= WINDOW - 32) return false;
    word = Math.floor(n / 32) & this.seen.length - 1;
    if (this.seen[word] & 1 << (n & 31)) return false;
    this.seen[word] |= 1 << (n & 31);
    return true;
  };

  function Peer(device, key, options) {
    this.device = device; this.key = key; this.send = options.send; this.preshared = options.preshared || ZERO;
    this.persistent = options.keepalive || 0; this.onReady = options.onReady; this.tag = options.tag;
    this.shared = agree(device.secret, key);
    this.mac1Key = hash.blake2s(hash.join(MAC1, key));
    this.cookieKey = hash.blake2s(hash.join(COOKIE, key));
    this.current = null; this.previous = null; this.next = null; this.pending = null; this.earlier = []; this.since = 0; this.unanswered = 0; this.asked = 0;
    this.waiting = []; this.lastSent = 0; this.lastReceived = 0; this.owed = false; this.lastStamp = ''; this.tried = 0;
  }
  Peer.prototype.usable = function () {
    var s = this.current;
    return s && Date.now() - s.born < REJECT_AFTER && s.counter < REJECT_COUNT ? s : null;
  };
  Peer.prototype.pause = function () { return RETRY[Math.min(this.tried, RETRY.length - 1)]; };
  Peer.prototype.quit = function () {
    clearTimeout(this.retry);
    while (this.earlier.length) this.device.forget(this.earlier.pop().index);
    if (this.pending) this.device.forget(this.pending.index);
    this.pending = null; this.tried = 0; this.since = 0;
  };
  Peer.prototype.reset = function () {
    var d = this.device;
    this.quit(); this.waiting = []; this.owed = false; this.unanswered = 0;
    [this.current, this.previous, this.next].forEach(function (s) { if (s) d.forget(s.index); });
    this.current = this.previous = this.next = null;
  };
  Peer.prototype.initiate = function () {
    var self = this, now = Date.now(), d = this.device, m, c, h, e, k, t;
    if (!this.shared || this.removed || this.pending && now - this.pending.at < this.pause()) return;
    if (this.pending && this.pending.late) this.quit();
    if (this.pending && now - this.since > GIVE_UP) { this.quit(); this.waiting = []; return; }
    if (this.pending) {
      this.earlier.push(this.pending); this.tried++;
      if (this.earlier.length > KEPT) d.forget(this.earlier.shift().index);
    } else this.since = now;
    m = new Uint8Array(148); e = curve.random(32);
    this.pending = { at: now, index: d.claim(this), ephemeral: e };
    m[0] = 1; put32(m, 4, this.pending.index);
    m.set(curve.x25519(e), 8);
    h = hash.blake2s(hash.join(START, this.key));
    c = hash.kdf(CHAIN, m.subarray(8, 40), 1)[0]; h = hash.blake2s(hash.join(h, m.subarray(8, 40)));
    k = hash.kdf(c, agree(e, this.key), 2); c = k[0];
    m.set(aead.seal(k[1], 0, 0, 0, d.publicKey, h), 40); h = hash.blake2s(hash.join(h, m.subarray(40, 88)));
    k = hash.kdf(c, this.shared, 2); c = k[0]; t = timestamp();
    m.set(aead.seal(k[1], 0, 0, 0, t, h), 88); h = hash.blake2s(hash.join(h, m.subarray(88, 116)));
    this.pending.chain = c; this.pending.hash = h;
    this.stamp(m, 116);
    this.pending.mac1 = m.subarray(116, 132);
    this.lastSent = now;
    this.send(m, true);
    clearTimeout(this.retry); this.retry = setTimeout(function () { if (self.pending) self.initiate(); }, this.pause());
  };
  Peer.prototype.stamp = function (m, at) {
    m.set(hash.blake2s(m.subarray(0, at), this.mac1Key, 16), at);
    if (this.cookie && Date.now() - this.cookieAt < 120000) m.set(hash.blake2s(m.subarray(0, at + 16), this.cookie, 16), at + 16);
  };
  Peer.prototype.finish = function (m) {
    var index = get32(m, 8), list = this.earlier.concat(this.pending || []), at, p, h, c, k, session, first, second;
    for (at = 0; at < list.length && list[at].index !== index; at++);
    p = list[at];
    if (!p) return false;
    first = agree(p.ephemeral, m.subarray(12, 44)); second = agree(this.device.secret, m.subarray(12, 44));
    if (!first || !second) return false;
    h = hash.blake2s(hash.join(p.hash, m.subarray(12, 44)));
    c = hash.kdf(p.chain, m.subarray(12, 44), 1)[0];
    c = hash.kdf(c, first, 1)[0];
    c = hash.kdf(c, second, 1)[0];
    k = hash.kdf(c, this.preshared, 3);
    h = hash.blake2s(hash.join(h, k[1]));
    if (!aead.open(k[2], 0, 0, 0, m.subarray(44, 60), h)) return false;
    k = hash.kdf(k[0], EMPTY, 2);
    session = new Session(this, p.index, get32(m, 4), k[0], k[1], true);
    for (c = 0; c < at; c++) this.device.forget(list[c].index);
    this.device.table[p.index] = session;
    if (p === this.pending) { this.pending = null; this.earlier = []; this.quit(); }
    else { this.earlier = list.slice(at + 1, -1); this.pending.late = true; clearTimeout(this.retry); }
    this.adopt(session);
    if (!this.flush()) this.keepalive();
    return true;
  };
  Peer.prototype.adopt = function (session) {
    var d = this.device;
    if (this.previous) d.forget(this.previous.index);
    if (this.next && this.next !== session) { if (this.current) d.forget(this.current.index); this.previous = this.next; }
    else this.previous = this.current;
    this.current = session; this.next = null; this.unanswered = 0;
    if (this.onReady) this.onReady(this);
  };
  Peer.prototype.answer = function (m, ephemeral, chain, h) {
    var d = this.device, r = new Uint8Array(92), e = curve.random(32), index, k, c, first = agree(e, ephemeral), second = agree(e, this.key);
    if (!first || !second) return;
    index = d.claim(this);
    r[0] = 2; put32(r, 4, index); put32(r, 8, get32(m, 4)); r.set(curve.x25519(e), 12);
    h = hash.blake2s(hash.join(h, r.subarray(12, 44)));
    c = hash.kdf(chain, r.subarray(12, 44), 1)[0];
    c = hash.kdf(c, first, 1)[0];
    c = hash.kdf(c, second, 1)[0];
    k = hash.kdf(c, this.preshared, 3); h = hash.blake2s(hash.join(h, k[1]));
    r.set(aead.seal(k[2], 0, 0, 0, EMPTY, h), 44);
    k = hash.kdf(k[0], EMPTY, 2);
    if (this.next) d.forget(this.next.index);
    this.next = new Session(this, index, get32(m, 4), k[1], k[0], false);
    d.table[index] = this.next;
    this.stamp(r, 60);
    this.send(r, true);
  };
  Peer.prototype.slot = function () { return this.device.slot(); };
  Peer.prototype.post = function (slot, length) {
    var s = this.usable(), padded, i, n, now, bytes = slot.bytes;
    if (!s) {
      if (length && this.waiting.length < 64) this.waiting.push(new Uint8Array(bytes.subarray(HEADER, HEADER + length)));
      this.initiate();
      return false;
    }
    now = Date.now();
    if (s.initiator && now - s.born > REKEY_AFTER || s.counter > REKEY_COUNT) this.initiate();
    padded = length + 15 & -16;
    for (i = length; i < padded; i++) bytes[HEADER + i] = 0;
    n = s.counter++;
    slot.words[0] = 4; slot.words[1] = s.remote; slot.words[2] = n; slot.words[3] = n / 4294967296;
    aead.sealInPlace(s.sendKey, 0, slot.words[2], slot.words[3], bytes, slot.words, HEADER, padded, null);
    this.lastSent = now; this.owed = false;
    if (length && !this.unanswered) this.unanswered = now;
    this.send(bytes, false, HEADER + padded + 16, slot);
    return true;
  };
  Peer.prototype.keepalive = function () { this.post(this.slot(), 0); };
  Peer.prototype.flush = function () {
    var list = this.waiting, i, slot;
    this.waiting = [];
    for (i = 0; i < list.length; i++) { slot = this.slot(); slot.bytes.set(list[i], HEADER); this.post(slot, list[i].length); }
    return list.length;
  };
  Peer.prototype.tick = function (now) {
    if (this.pending && now - this.pending.at >= this.pause()) { if (this.pending.late) this.quit(); else this.initiate(); }
    if (this.unanswered && now - this.unanswered > SILENCE) { this.unanswered = now; this.initiate(); }
    if (this.current && now - this.current.born > 3 * REJECT_AFTER) this.reset();
    if (this.owed && now - this.lastSent > KEEPALIVE) this.keepalive();
    else if (this.persistent && now - this.lastSent > this.persistent * 1000) this.keepalive();
  };

  function Device(options) {
    this.secret = options.secret; this.publicKey = curve.x25519(options.secret);
    this.onPacket = options.onPacket; this.peers = {}; this.table = {};
    this.mac1Key = hash.blake2s(hash.join(MAC1, this.publicKey));
    this.slots = []; this.at = 0; this.ticked = 0; this.greeted = 0; this.greetings = 0;
    this.rx = new Uint8Array(65536); this.rxWords = new Int32Array(this.rx.buffer);
    this.stats = { opened: 0, dropped: 0 };
  }
  Device.prototype.slot = function () {
    var slot = this.slots[this.at];
    if (!slot) { slot = { bytes: new Uint8Array(2048) }; slot.words = new Int32Array(slot.bytes.buffer); this.slots[this.at] = slot; }
    this.at = (this.at + 1) % RING;
    return slot;
  };
  Device.prototype.claim = function (peer) {
    var n;
    do { n = get32(curve.random(4), 0); } while (this.table[n]);
    this.table[n] = { peer: peer };
    return n;
  };
  Device.prototype.forget = function (index) { delete this.table[index]; };
  Device.prototype.addPeer = function (key, options) {
    var peer = new Peer(this, key, options);
    this.peers[hex(key)] = peer;
    return peer;
  };
  Device.prototype.removePeer = function (peer) {
    peer.reset(); peer.removed = true;
    if (this.peers[hex(peer.key)] === peer) delete this.peers[hex(peer.key)];
  };
  Device.prototype.tick = function () {
    var now = Date.now(), k;
    if (now < this.ticked - 1000) for (k in this.peers) this.peers[k].reset();
    this.ticked = now;
    for (k in this.peers) if (this.peers.hasOwnProperty(k)) this.peers[k].tick(now);
  };
  Device.prototype.receive = function (datagram, length, via) {
    var type = datagram[0], entry;
    if (length < 32 || length > this.rx.length || datagram[1] | datagram[2] | datagram[3]) { this.stats.dropped++; return null; }
    if (type === 4) return this.data(datagram, length, via);
    datagram = new Uint8Array(datagram.subarray ? datagram.subarray(0, length) : datagram);
    if (type === 1 && length === 148) return this.initiated(datagram, via);
    if (type === 2 && length === 92) {
      entry = this.table[get32(datagram, 8)];
      if (entry && !entry.receiveKey && same(hash.blake2s(datagram.subarray(0, 60), this.mac1Key, 16), datagram.subarray(60, 76)) && entry.peer.finish(datagram)) return entry.peer;
    }
    if (type === 3 && length === 64) return this.cookied(datagram);
    return null;
  };
  Device.prototype.cookied = function (m) {
    var entry = this.table[get32(m, 4)], peer = entry && entry.peer, k, cookie, n = m.subarray(8, 32), w;
    if (!peer || !peer.pending || peer.pending.index !== get32(m, 4)) return null;
    k = curve.hchacha(peer.cookieKey, n);
    w = aead.keyWords(new Uint8Array(hash.join(n.subarray(16, 24), new Uint8Array(24))));
    cookie = aead.open(k, 0, w[0], w[1], m.subarray(32, 64), peer.pending.mac1);
    if (!cookie) return null;
    peer.cookie = cookie; peer.cookieAt = Date.now();
    return peer;
  };
  Device.prototype.initiated = function (m, via) {
    var h, c, k, key, stamp, peer, now = Date.now(), e = m.subarray(8, 40);
    if (!same(hash.blake2s(m.subarray(0, 116), this.mac1Key, 16), m.subarray(116, 132))) return null;
    if (Math.abs(now - this.greeted) > 1000) { this.greeted = now; this.greetings = 0; }
    if (++this.greetings > 50) return null;
    k = agree(this.secret, e);
    if (!k) return null;
    h = hash.blake2s(hash.join(hash.blake2s(hash.join(START, this.publicKey)), e));
    c = hash.kdf(CHAIN, e, 1)[0];
    k = hash.kdf(c, k, 2);
    key = aead.open(k[1], 0, 0, 0, m.subarray(40, 88), h);
    if (!key) return null;
    peer = this.peers[hex(key)] || (this.lookup && this.lookup(hex(key)));
    if (!peer || !peer.shared || peer.removed) return null;
    h = hash.blake2s(hash.join(h, m.subarray(40, 88)));
    k = hash.kdf(k[0], peer.shared, 2);
    stamp = aead.open(k[1], 0, 0, 0, m.subarray(88, 116), h);
    if (!stamp || hex(stamp) <= peer.lastStamp) return null;
    peer.lastStamp = hex(stamp);
    if (Math.abs(now - peer.asked) < FLOOD) return null;
    peer.asked = now;
    if (via && peer.heard) peer.heard(via);
    peer.answer(m, e, k[0], hash.blake2s(hash.join(h, m.subarray(88, 116))));
    return peer;
  };
  Device.prototype.data = function (datagram, length, via) {
    var rx = this.rx, words = this.rxWords, s, peer, low, high, now, size = length - 32;
    if (datagram.length === length) rx.set(datagram, 0); else rx.set(datagram.subarray(0, length), 0);
    s = this.table[words[1] >>> 0];
    if (!s || !s.receiveKey || size & 15) { this.stats.dropped++; return null; }
    low = words[2]; high = words[3]; peer = s.peer; now = Date.now();
    if (now - s.born >= REJECT_AFTER) { this.stats.dropped++; return null; }
    if (!aead.openInPlace(s.receiveKey, 0, low, high, rx, words, HEADER, size, null) || !s.fresh((high >>> 0) * 4294967296 + (low >>> 0))) { this.stats.dropped++; return null; }
    if (s === peer.next) { peer.adopt(s); peer.flush(); }
    peer.lastReceived = now; peer.unanswered = 0;
    if (s === peer.current && s.initiator && now - s.born > REJECT_AFTER - SILENCE) peer.initiate();
    if (via && peer.heard) peer.heard(via);
    if (size) { peer.owed = true; this.stats.opened += size; this.onPacket(peer, rx, HEADER, size); }
    return peer;
  };
  Device.prototype.close = function () { var k; for (k in this.peers) this.peers[k].reset(); };
  return { Device: Device, hex: hex, agree: agree, HEADER: HEADER };
});
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.PortageTCP = make();
})(this, function () {
  'use strict';
  var FIN = 1, SYN = 2, RST = 4, ACK = 16, PSH = 8, CHUNK = 65536, SCALE = 7, GATHER = 2, QUIET = 10000, PROBES = 4, OVERHEAD = 128, PROMPT = 64, HURRY = 100, TRIES = 10;
  var later = typeof setImmediate === 'function' ? setImmediate : (function () {
    var list = [], channel = typeof MessageChannel === 'function' ? new MessageChannel() : null;
    function run() { var now = list, i; list = []; for (i = 0; i < now.length; i++) now[i](); }
    if (channel) channel.port1.onmessage = run;
    return function (f) { if (list.push(f) === 1) { if (channel) channel.port2.postMessage(0); else setTimeout(run, 0); } };
  })();
  function behind(a, b) { return (a - b | 0) < 0; }

  function Stack(options) {
    this.address = options.address; this.mtu = options.mtu || 1420; this.route = options.route;
    this.window = options.window || 4194304; this.connections = {}; this.trips = {}; this.port = 32768 + Math.floor(Math.random() * 20000); this.ident = 0; this.strayed = 0; this.clock = null;
  }
  Stack.prototype.input = function (bytes, at, size) {
    var total = bytes[at + 2] << 8 | bytes[at + 3], head = (bytes[at] & 15) << 2, t = at + head, c, from, local, port, options, me = this.address;
    if (size < 40 || bytes[at] >> 4 !== 4 || bytes[at + 9] !== 6 || total > size || head < 20 || total < head + 20 || bytes[at + 6] & 0x3f || bytes[at + 7]) return;
    if ((bytes[at + 16] << 24 | bytes[at + 17] << 16 | bytes[at + 18] << 8 | bytes[at + 19]) !== (me | 0)) return;
    options = bytes[t + 12] >> 4 << 2;
    if (options < 20 || head + options > total) return;
    from = bytes[at + 12] << 24 | bytes[at + 13] << 16 | bytes[at + 14] << 8 | bytes[at + 15];
    local = bytes[t + 2] << 8 | bytes[t + 3]; port = bytes[t] << 8 | bytes[t + 1];
    c = this.connections[local];
    if (c && c.remote === from && c.remotePort === port) c.segment(bytes, t, options, total - head - options);
    else this.stray(from, port, local, bytes, t);
  };
  Stack.prototype.claim = function () {
    do { this.port = this.port >= 60000 ? 32768 : this.port + 1; } while (this.connections[this.port]);
    return this.port;
  };
  Stack.prototype.stray = function (from, port, local, b, t) {
    var now = Date.now(), c;
    if (b[t + 13] & RST || !(b[t + 13] & ACK) || Math.abs(now - this.strayed) < 100) return;
    this.strayed = now;
    c = new Connection(this, from, port, local, {});
    c.emit(RST, b[t + 8] << 24 | b[t + 9] << 16 | b[t + 10] << 8 | b[t + 11], null, 0, 0);
  };
  Stack.prototype.watch = function () {
    var self = this;
    if (!this.clock) this.clock = setInterval(function () {
      var now = Date.now(), k, any = false;
      for (k in self.connections) { any = true; self.connections[k].check(now); }
      if (!any) { clearInterval(self.clock); self.clock = null; }
    }, 5000);
  };
  Stack.prototype.close = function (reason, remote) {
    var k, c;
    for (k in this.connections) { c = this.connections[k]; if (remote === undefined || remote(c.remote)) c.fail(reason); }
  };
  Stack.prototype.connect = function (remote, port, handlers) {
    var c = new Connection(this, remote | 0, port, this.claim(), handlers);
    this.connections[c.local] = c;
    this.watch();
    if (this.trips[remote]) c.timeout = Math.max(HURRY, Math.min(1000, 4 * this.trips[remote]));
    c.emit(SYN, 0, null, 0, 0);
    c.arm();
    return c;
  };

  function Connection(stack, remote, port, local, handlers) {
    this.stack = stack; this.remote = remote; this.remotePort = port; this.local = local; this.on = handlers;
    this.state = 'opening'; this.begun = Date.now(); this.sent = this.acked = Math.floor(Math.random() * 4294967296) | 0; this.next = 0;
    this.mss = 536; this.shift = 0; this.theirWindow = 65535; this.queue = []; this.queued = 0; this.base = 0; this.scale = 0; this.sack = false; this.most = this.sent; this.ending = false; this.finished = false;
    this.chunk = null; this.start = this.used = 0; this.held = 0; this.kept = 0; this.holes = 0; this.twice = null; this.latest = 0; this.slow = false; this.quick = PROMPT; this.early = []; this.unacked = 0; this.scheduled = false; this.announced = 0;
    this.congestion = 14600; this.repeats = 0; this.recover = null; this.timeout = 1000; this.trip = 0; this.wobble = 0; this.timing = 0; this.settled = 0; this.heard = Date.now(); this.probes = 0; this.timer = null; this.tries = 0;
    this.lateData = 0;
    var self = this; this.settle = function () { self.scheduled = false; self.settled = Date.now(); self.deliver(); };
  }
  var P = Connection.prototype;
  P.emit = function (flags, sequence, data, from, length) {
    var stack = this.stack, slot = stack.route(this.remote), b, i, s, t = 36, h = 20, blocks = 0, w, sum, total, me = stack.address, to = this.remote, free, self = this, twice = 0;
    if (!slot) { if (this.stack.connections[this.local] === this) later(function () { self.fail('no way to the server'); }); return; }
    b = slot.bytes;
    if (flags & SYN) h = 32;
    else if (this.sack && (this.early.length || this.twice) && !length) { twice = this.twice ? 1 : 0; blocks = Math.min(3, this.early.length + twice); h = 24 + blocks * 8; }
    total = 20 + h + length;
    stack.ident = stack.ident + 1 & 65535;
    b[16] = 0x45; b[17] = 0; b[18] = total >> 8; b[19] = total; b[20] = stack.ident >> 8; b[21] = stack.ident; b[22] = 0x40; b[23] = 0;
    b[24] = 64; b[25] = 6; b[26] = 0; b[27] = 0;
    b[28] = me >> 24; b[29] = me >> 16; b[30] = me >> 8; b[31] = me; b[32] = to >> 24; b[33] = to >> 16; b[34] = to >> 8; b[35] = to;
    sum = 0; for (i = 16; i < 36; i += 2) sum += b[i] << 8 | b[i + 1];
    sum = (sum & 65535) + (sum >> 16); sum = ~(sum + (sum >> 16)) & 65535; b[26] = sum >> 8; b[27] = sum;
    s = flags & SYN ? this.acked : sequence;
    free = Math.max(0, Math.min(65535 << this.scale, stack.window - this.held - this.used + this.start));
    w = flags & SYN ? 65535 : free >> this.scale;
    this.announced = this.next + free | 0;
    b[t] = this.local >> 8; b[t + 1] = this.local; b[t + 2] = this.remotePort >> 8; b[t + 3] = this.remotePort;
    b[t + 4] = s >> 24; b[t + 5] = s >> 16; b[t + 6] = s >> 8; b[t + 7] = s;
    b[t + 8] = this.next >> 24; b[t + 9] = this.next >> 16; b[t + 10] = this.next >> 8; b[t + 11] = this.next;
    b[t + 12] = h << 2; b[t + 13] = flags; b[t + 14] = w >> 8; b[t + 15] = w; b[t + 16] = b[t + 17] = b[t + 18] = b[t + 19] = 0;
    if (flags & SYN) {
      i = stack.mtu - 40;
      b[t + 20] = 2; b[t + 21] = 4; b[t + 22] = i >> 8; b[t + 23] = i; b[t + 24] = 1; b[t + 25] = 3; b[t + 26] = 3; b[t + 27] = SCALE;
      b[t + 28] = 1; b[t + 29] = 1; b[t + 30] = 4; b[t + 31] = 2;
    } else if (blocks) {
      b[t + 20] = 1; b[t + 21] = 1; b[t + 22] = 5; b[t + 23] = 2 + blocks * 8;
      for (i = 0; i < blocks; i++) this.edge(b, t + 24 + i * 8, i < twice ? this.twice : this.early[(this.latest + i - twice) % this.early.length]);
      this.twice = null;
    }
    if (length) b.set(data.subarray(from, from + length), t + h);
    sum = (me >>> 16) + (me & 65535) + (to >>> 16) + (to & 65535) + 6 + h + length;
    for (i = 0; i < h + length - 1; i += 2) sum += b[t + i] << 8 | b[t + i + 1];
    if (length & 1) sum += b[t + h + length - 1] << 8;
    sum = (sum & 65535) + (sum >>> 16); sum = ~(sum + (sum >>> 16)) & 65535; b[t + 16] = sum >> 8; b[t + 17] = sum;
    this.unacked = 0;
    slot.peer.post(slot, total);
  };
  P.edge = function (b, at, e) {
    var a = e.sequence, z = e.end;
    b[at] = a >> 24; b[at + 1] = a >> 16; b[at + 2] = a >> 8; b[at + 3] = a; b[at + 4] = z >> 24; b[at + 5] = z >> 16; b[at + 6] = z >> 8; b[at + 7] = z;
  };
  P.edge = function (b, at, e) {
    var a = e.sequence, z = e.end;
    b[at] = a >> 24; b[at + 1] = a >> 16; b[at + 2] = a >> 8; b[at + 3] = a; b[at + 4] = z >> 24; b[at + 5] = z >> 16; b[at + 6] = z >> 8; b[at + 7] = z;
  };
  P.segment = function (b, t, head, size) {
    var flags = b[t + 13], sequence = b[t + 4] << 24 | b[t + 5] << 16 | b[t + 6] << 8 | b[t + 7];
    var ack = b[t + 8] << 24 | b[t + 9] << 16 | b[t + 10] << 8 | b[t + 11], window = b[t + 14] << 8 | b[t + 15], data = t + head, skip;
    if (this.state === 'opening') return this.opened(b, t, data, flags, sequence, ack, window);
    skip = this.next - sequence | 0;
    if (flags & RST) {
      if (skip === 0) this.fail('reset');
      else if (skip < 0 && !behind(this.announced, sequence)) this.emit(ACK, this.sent, null, 0, 0);
      return;
    }
    if (flags & SYN) { this.emit(ACK, this.sent, null, 0, 0); return; }
    this.heard = Date.now(); this.probes = 0;
    if (flags & ACK) this.confirm(ack, window << this.shift, size, skip);
    if (this.state === 'closed') return;
    if (size > 0) {
      if (this.finished || this.held + this.used - this.start + size > this.stack.window + CHUNK) { this.emit(ACK, this.sent, null, 0, 0); return; }
      if (skip < 0) { this.keep(b, data, sequence, size); this.hint(); }
      else if (skip < size) {
        this.take(b, data + skip, size - skip);
        this.unacked++; if (this.quick) this.quick--;
        if (this.early.length) { this.release(); this.hint(); }
        else if (this.unacked >= (this.slow ? 8 : 32)) this.emit(ACK, this.sent, null, 0, 0);
      } else { this.twice = { sequence: sequence, end: sequence + size | 0 }; this.emit(ACK, this.sent, null, 0, 0); }
      if (this.state === 'closed') return;
      this.schedule();
    } else if (skip > 0) this.emit(ACK, this.sent, null, 0, 0);
    if (flags & FIN && this.finAt === undefined) this.finAt = sequence + size | 0;
    if (this.finAt !== undefined && this.finAt === this.next && !this.finished) {
      this.finished = true; this.next = this.next + 1 | 0;
      this.deliver();
      this.emit(ACK, this.sent, null, 0, 0);
      if (this.on.end) this.on.end(this);
      this.retire();
    }
  };
  P.opened = function (b, t, data, flags, sequence, ack, window) {
    var i, kind, size, scaled = false;
    if (!(flags & ACK) || ack !== (this.acked + 1 | 0)) return;
    if (flags & RST) return this.fail('refused');
    if (!(flags & SYN)) return this.renew(ack);
    for (i = t + 20; i < data;) {
      kind = b[i];
      if (kind === 0) break;
      if (kind === 1) { i++; continue; }
      size = b[i + 1];
      if (size < 2 || i + size > data) break;
      if (kind === 2 && size === 4) this.mss = Math.max(64, Math.min(b[i + 2] << 8 | b[i + 3], this.stack.mtu - 40));
      if (kind === 3 && size === 3) { this.shift = Math.min(14, b[i + 2]); scaled = true; }
      if (kind === 4 && size === 2) this.sack = true;
      i += size;
    }
    if (scaled) this.scale = SCALE;
    if (!this.tries) this.measure(Date.now() - this.begun);
    this.next = sequence + 1 | 0; this.acked = this.sent = this.most = this.base = ack; this.theirWindow = window; this.state = 'open'; this.tries = 0;
    this.heard = Date.now();
    this.disarm();
    this.emit(ACK, this.sent, null, 0, 0);
    if (this.on.open) this.on.open(this);
    this.push();
  };
  P.renew = function (ack) {
    if (!this.tries) return;
    this.emit(RST, ack, null, 0, 0);
    delete this.stack.connections[this.local];
    this.local = this.stack.claim(); this.stack.connections[this.local] = this;
    this.sent = this.acked = this.most = Math.floor(Math.random() * 4294967296) | 0;
    this.emit(SYN, 0, null, 0, 0);
  };
  P.hint = function () {
    if (!this.early.length) this.holes = 0;
    else if (++this.holes > 32 && ++this.unacked < 4) return;
    this.emit(ACK, this.sent, null, 0, 0);
  };
  P.check = function (now) {
    if (this.state !== 'open' || this.finished || Math.abs(now - this.heard) < QUIET) return;
    if (++this.probes > PROBES) return this.fail('the server stopped answering');
    this.emit(ACK, this.acked - 1 | 0, null, 0, 0);
  };
  P.take = function (b, at, size) {
    var room;
    this.next = this.next + size | 0;
    while (size && this.state !== 'closed') {
      if (!this.chunk) { this.chunk = new Uint8Array(CHUNK); this.start = this.used = 0; }
      room = Math.min(size, CHUNK - this.used);
      this.chunk.set(b.subarray(at, at + room), this.used);
      this.used += room; at += room; size -= room;
      if (this.used === CHUNK) this.flush();
    }
  };
  P.flush = function () {
    var data = this.chunk, from = this.start, size = this.used - from;
    if (!size || this.state === 'closed') return;
    if (this.used === CHUNK) { this.chunk = null; this.start = this.used = 0; } else this.start = this.used;
    this.held += size;
    this.on.data(size === CHUNK ? data : data.subarray(from, from + size), this);
  };
  P.schedule = function () {
    if (this.scheduled) return;
    this.scheduled = true;
    this.slow = !this.early.length && !this.quick && Math.abs(Date.now() - this.settled) <= GATHER;
    if (this.slow) setTimeout(this.settle, GATHER); else later(this.settle);
  };
  P.deliver = function () {
    if (this.state === 'closed') return;
    this.flush();
    if (this.unacked && this.state !== 'closed') this.emit(ACK, this.sent, null, 0, 0);
  };
  P.consumed = function (size) {
    var before = this.announced - this.next | 0;
    this.held = Math.max(0, this.held - size);
    if (this.state !== 'closed' && !this.finished && before < this.stack.window >> 1 && this.stack.window - this.held - this.used + this.start - before >= this.stack.window >> 2) this.emit(ACK, this.sent, null, 0, 0);
  };
  P.keep = function (b, at, sequence, size) {
    var list = this.early, i, end = sequence + size | 0, near, part;
    this.lateData++;
    for (i = list.length - 1; i >= 0 && behind(sequence, list[i].sequence); i--);
    if (i >= 0 && !behind(list[i].end, end)) { this.latest = i; this.twice = { sequence: sequence, end: end }; return; }
    if (this.kept + size + OVERHEAD > 2 * this.stack.window) return;
    this.kept += size + OVERHEAD;
    part = { sequence: sequence, data: new Uint8Array(b.subarray(at, at + size)) };
    if (i >= 0 && !behind(list[i].end, sequence)) { list[i].end = end; list[i].parts.push(part); }
    else list.splice(++i, 0, { sequence: sequence, end: end, parts: [part] });
    while (list[i + 1] && !behind(list[i].end, list[i + 1].sequence)) {
      near = list.splice(i + 1, 1)[0];
      if (near.parts.length > list[i].parts.length) { near.parts.unshift.apply(near.parts, list[i].parts.splice(0)); list[i].parts = near.parts; }
      else list[i].parts.push.apply(list[i].parts, near.parts);
      if (behind(list[i].end, near.end)) list[i].end = near.end;
    }
    this.latest = i;
  };
  P.release = function () {
    var entry, i, part, skip;
    while (this.early.length && !behind(this.next, this.early[0].sequence)) {
      entry = this.early.shift();
      for (i = 0; i < entry.parts.length; i++) {
        part = entry.parts[i]; skip = this.next - part.sequence | 0; this.kept -= part.data.length + OVERHEAD;
        if (skip >= 0 && skip < part.data.length) this.take(part.data, skip, part.data.length - skip);
      }
    }
    this.latest = 0; this.quick = PROMPT;
  };
  P.measure = function (took) {
    took = Math.max(1, took);
    if (!this.trip) { this.trip = took; this.wobble = took / 2; }
    else { this.wobble += (Math.abs(took - this.trip) - this.wobble) / 4; this.trip += (took - this.trip) / 8; }
    this.stack.trips[this.remote] = this.trip; this.timeout = this.patience();
  };
  P.patience = function () { return this.trip ? Math.max(2 * HURRY, Math.min(15000, this.trip + 4 * this.wobble)) : 1000; };
  P.confirm = function (ack, window, size, skip) {
    var gone = ack - this.acked | 0;
    if (gone < 0 || (this.most - ack | 0) < 0) return;
    if (gone > 0) {
      if (this.timing && !behind(ack, this.timed)) { this.measure(Date.now() - this.timing); this.timing = 0; }
      this.acked = ack; this.repeats = 0; this.tries = 0; this.timeout = this.patience();
      if (behind(this.sent, ack)) this.sent = ack;
      if (this.ending && (ack - this.base | 0) > this.queued) this.closing = true;
      while (this.queue.length && (ack - this.base | 0) >= this.queue[0].length) { this.queued -= this.queue[0].length; this.base = this.base + this.queue.shift().length | 0; }
      this.disarm();
      if (this.recover !== null && behind(ack, this.recover)) this.resend();
      else { this.recover = null; this.congestion = Math.min(4194304, this.congestion + Math.min(gone, this.mss)); }
      if (this.acked !== this.sent) this.arm();
      if (this.on.drain && !this.queue.length) this.on.drain(this);
    } else if (!size && skip === 0 && this.acked !== this.sent && window === this.theirWindow && ++this.repeats === 3 && this.recover === null) {
      this.congestion = Math.max(this.congestion / 2, 2 * this.mss); this.recover = this.sent; this.timing = 0;
      this.resend();
    } else if (this.acked === this.sent) this.tries = 0;
    this.theirWindow = window;
    if (this.state === 'closed') return;
    this.push();
    this.retire();
  };
  P.resend = function () {
    var i = 0, offset = this.acked - this.base | 0;
    while (i < this.queue.length && offset >= this.queue[i].length) offset -= this.queue[i++].length;
    if (i < this.queue.length) this.emit(ACK | PSH, this.acked, this.queue[i], offset, Math.min(this.mss, this.queue[i].length - offset, this.sent - this.acked | 0));
    else if (this.closing) this.emit(FIN | ACK, this.acked, null, 0, 0);
  };
  P.write = function (data) { if (this.state === 'closed' || this.ending) return; if (data.length) { this.queue.push(data); this.queued += data.length; } this.push(); };
  P.push = function () {
    var i = 0, at, piece, size, offset;
    if (this.state !== 'open') return;
    offset = this.sent - this.base | 0;
    for (;;) {
      while (i < this.queue.length && offset >= this.queue[i].length) { offset -= this.queue[i].length; i++; }
      if (i >= this.queue.length) break;
      at = this.sent - this.acked | 0; piece = this.queue[i];
      size = Math.min(this.mss, piece.length - offset, Math.min(this.congestion, this.theirWindow) - at);
      if (size <= 0) break;
      this.emit(ACK | PSH, this.sent, piece, offset, size);
      if (!behind(this.sent, this.most) && !this.timing) { this.timing = Date.now(); this.timed = this.sent + size | 0; }
      this.sent = this.sent + size | 0; offset += size; this.advance();
    }
    if (this.ending && !this.closing && (this.sent - this.base | 0) === this.queued) { this.closing = true; this.emit(FIN | ACK, this.sent, null, 0, 0); this.sent = this.sent + 1 | 0; this.advance(); }
    if ((this.acked !== this.sent || i < this.queue.length) && !this.timer) this.arm();
  };
  P.advance = function () { if (behind(this.most, this.sent)) this.most = this.sent; };
  P.arm = function () { var self = this; this.disarm(); this.timer = setTimeout(function () { self.timer = null; self.again(); }, this.timeout); };
  P.disarm = function () { if (this.timer) clearTimeout(this.timer); this.timer = null; };
  P.again = function () {
    if (++this.tries > TRIES) return this.fail('timed out');
    this.timeout = Math.min(this.timeout * 2, 15000);
    if (this.state === 'opening') { this.emit(SYN, 0, null, 0, 0); this.arm(); return; }
    this.timing = 0; this.recover = null; this.repeats = 0;
    if (this.acked === this.sent) {
      this.sent = this.sent + 1 | 0; this.advance(); this.resend(); this.sent = this.acked; this.arm();
      return;
    }
    this.congestion = this.mss; this.sent = this.acked; this.closing = false;
    this.push();
  };
  P.end = function () { this.ending = true; this.push(); };
  P.destroy = function () {
    if (this.state === 'closed') return;
    if (this.state === 'open') this.emit(RST | ACK, this.sent, null, 0, 0);
    this.drop();
  };
  P.retire = function () { if (this.finished && this.closing && this.acked === this.sent) this.drop(); };
  P.drop = function () { this.disarm(); this.state = 'closed'; this.chunk = null; this.start = this.used = 0; this.early = []; this.queue = []; delete this.stack.connections[this.local]; };
  P.fail = function (reason) { if (this.state === 'closed') return; this.drop(); if (this.on.error) this.on.error(reason, this); };
  return { Stack: Stack };
});
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./aead'), require('./hash'), require('./curve'), require('./wireguard'));
  else root.PortageControl = make(root.PortageAead, root.PortageHash, root.PortageCurve, root.PortageWireGuard);
})(this, function (aead, hash, curve, wireguard) {
  'use strict';
  var NAME = hash.blake2s(hash.ascii('Noise_IK_25519_ChaChaPoly_BLAKE2s')), VERSION = 113, EMPTY = new Uint8Array(0), RECORD = 4077, FRAME = 1048576, LARGEST = 67108864, SILENT = 120000, OPENING = 30000;
  var ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

  function base64(b) {
    var s = '', i, n;
    for (i = 0; i < b.length; i += 3) {
      n = b[i] << 16 | b[i + 1] << 8 | b[i + 2];
      s += ALPHABET[n >> 18 & 63] + ALPHABET[n >> 12 & 63] + (i + 1 < b.length ? ALPHABET[n >> 6 & 63] : '=') + (i + 2 < b.length ? ALPHABET[n & 63] : '=');
    }
    return s;
  }
  function unhex(text) {
    var s = text.slice(text.indexOf(':') + 1), out = new Uint8Array(s.length >> 1), i;
    for (i = 0; i < out.length; i++) out[i] = parseInt(s.substr(i * 2, 2), 16);
    return out;
  }
  function utf8(text) { return hash.ascii(unescape(encodeURIComponent(text))); }
  function text(b) {
    var s = '', i;
    for (i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
    return decodeURIComponent(escape(s));
  }
  function big32(b, at) { return (b[at] << 24 | b[at + 1] << 16 | b[at + 2] << 8 | b[at + 3]) >>> 0; }
  function bytes32(n) { return new Uint8Array([n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255]); }

  function Reader() { this.set(EMPTY); }
  Reader.prototype.set = function (b) { this.held = b; this.store = null; this.end = 0; };
  Reader.prototype.add = function (b) {
    var size = this.held.length, store;
    if (!size) return this.set(b);
    if (!this.store || this.end + b.length > this.store.length) {
      store = new Uint8Array(Math.max(4096, 2 * (size + b.length)));
      store.set(this.held, 0); this.store = store; this.end = size;
    }
    this.store.set(b, this.end); this.end += b.length;
    this.held = this.store.subarray(this.end - size - b.length, this.end);
  };
  Reader.prototype.take = function (n) { var out; if (this.held.length < n) return null; out = this.held.subarray(0, n); this.held = this.held.subarray(n); return out; };

  function Noise(machineSecret, controlKey, send, received, failed) {
    var ephemeral = curve.random(32), h = NAME, ck = NAME, k, box, sending, receiving, sent = 0, got = 0, reader = new Reader(), self = this, broken = false;
    function mix(b) { h = hash.blake2s(hash.join(h, b)); }
    function dh(secret, key) { var shared = wireguard.agree(secret, key), out; if (!shared) broken = true; out = hash.kdf(ck, shared || EMPTY, 2); ck = out[0]; return out[1]; }
    function stop(reason) { broken = true; failed(reason); }
    function swap(n) { return n << 24 | (n & 0xff00) << 8 | n >>> 8 & 0xff00 | n >>> 24; }
    mix(hash.ascii('Tailscale Control Protocol v' + VERSION)); mix(controlKey);
    box = curve.x25519(ephemeral); mix(box);
    this.start = new Uint8Array(101); this.start.set([VERSION >> 8, VERSION & 255, 1, 0, 96], 0); this.start.set(box, 5);
    box = aead.seal(dh(ephemeral, controlKey), 0, 0, 0, curve.x25519(machineSecret), h); mix(box); this.start.set(box, 37);
    box = aead.seal(dh(machineSecret, controlKey), 0, 0, 0, EMPTY, h); mix(box); this.start.set(box, 85);
    this.write = function (b) {
      var i, part, head, out;
      for (i = 0; i < b.length; i += RECORD) {
        part = aead.seal(sending, 0, 0, swap(sent++), b.subarray(i, i + RECORD), null);
        head = new Uint8Array([4, part.length >> 8, part.length & 255]);
        out = hash.join(head, part);
        send(out);
      }
    };
    this.input = function (b) {
      var held, size, part;
      reader.add(b);
      for (;;) {
        held = reader.held;
        if (broken) return stop('sign-in server could not be verified');
        if (held.length < 3) return;
        size = held[1] << 8 | held[2];
        if (held.length < 3 + size) return;
        part = reader.take(3 + size);
        if (part[0] === 3) return stop('sign-in refused: ' + text(part.subarray(3)));
        if (part[0] === 2) {
          if (receiving || size !== 48) return stop('sign-in server could not be verified');
          k = part.subarray(3, 35); mix(k); dh(ephemeral, k); k = dh(machineSecret, k);
          if (broken || !aead.open(k, 0, 0, 0, part.subarray(35), h)) return stop('sign-in server could not be verified');
          k = hash.kdf(ck, EMPTY, 2); sending = aead.keyWords(k[0]); receiving = aead.keyWords(k[1]);
          if (self.onReady) self.onReady();
        } else if (part[0] === 4 && receiving) {
          part = aead.open(receiving, 0, 0, swap(got++), part.subarray(3), null);
          if (!part) return stop('sign-in connection was damaged');
          received(part);
        } else return stop('sign-in connection was damaged');
      }
    };
  }

  function Requests(write, failed) { this.write = write; this.failed = failed; this.reader = new Reader(); this.streams = {}; this.id = 1; this.started = false; this.credit = 65535; this.initial = 65535; }
  var R = Requests.prototype;
  R.frame = function (type, flags, stream, body) { this.write(hash.join(new Uint8Array([body.length >> 16, body.length >> 8 & 255, body.length & 255, type, flags]), bytes32(stream), body)); };
  R.begin = function () {
    this.write(hash.ascii('PRI * HTTP/2.0\r\n\r\nSM\r\n\r\n'));
    this.frame(4, 0, 0, new Uint8Array([0, 1, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 4, 0, 255, 255, 255]));
    this.frame(8, 0, 0, bytes32(16777215 - 65535));
  };
  R.post = function (host, path, body, handlers) {
    var id = this.id, head;
    this.id += 2;
    head = hash.join(new Uint8Array([0x83, 0x87, 4, path.length]), hash.ascii(path), new Uint8Array([1, host.length]), hash.ascii(host));
    this.streams[id] = { on: handlers, status: 0, credit: this.initial, body: body, at: 0, unread: 0 };
    this.frame(1, 4, id, head);
    this.pump(id);
    return id;
  };
  R.pump = function (id) {
    var s = this.streams[id], n;
    while (s && s.body) {
      n = Math.min(16384, s.body.length - s.at, s.credit, this.credit);
      if (n <= 0 && s.at < s.body.length) return;
      this.frame(0, s.at + n === s.body.length ? 1 : 0, id, s.body.subarray(s.at, s.at + n));
      s.at += n; s.credit -= n; this.credit -= n;
      if (s.at === s.body.length) s.body = null;
    }
  };
  R.cancel = function (id) { if (this.streams[id]) { delete this.streams[id]; this.frame(3, 0, id, bytes32(8)); } };
  R.input = function (b) {
    var h, size;
    this.reader.add(b);
    if (!this.started) {
      h = this.reader.held;
      if (h.length < 9) return;
      this.started = true;
      if (h[0] === 255 && h[3] === 84 && h[4] === 83) this.skip = 9 + big32(h, 5);
    }
    if (this.skip) { if (!this.reader.take(this.skip)) return; this.skip = 0; }
    for (;;) {
      h = this.reader.held;
      if (h.length < 9) return;
      size = h[0] << 16 | h[1] << 8 | h[2];
      if (size > FRAME) return this.failed('sign-in connection was damaged');
      if (h.length < 9 + size) return;
      h = this.reader.take(9 + size);
      this.handle(h[3], h[4], big32(h, 5) & 0x7fffffff, h.subarray(9));
    }
  };
  R.handle = function (type, flags, id, body) {
    var s = this.streams[id], i, k;
    if (type === 0) {
      if (body.length) this.frame(8, 0, 0, bytes32(body.length));
      if (!s) return;
      if (body.length && !(flags & 1)) this.frame(8, 0, id, bytes32(body.length));
      if (flags & 8) body = body.subarray(1, Math.max(1, body.length - body[0]));
      if (body.length) s.on.data(body, s.status);
    } else if (type === 1) {
      i = (flags & 8 ? 1 : 0) + (flags & 32 ? 5 : 0);
      while ((body[i] & 0xe0) === 0x20) i++;
      if (s) s.status = ({ 0x88: 200, 0x89: 204, 0x8a: 206, 0x8b: 304, 0x8c: 400, 0x8d: 404, 0x8e: 500 })[body[i]] || 599;
    } else if (type === 3 && s) { delete this.streams[id]; if (s.on.end) s.on.end(0); return; }
    else if (type === 4 && !(flags & 1)) {
      for (i = 0; i < body.length; i += 6) if (body[i + 1] === 4) {
        k = big32(body, i + 2) - this.initial; this.initial += k;
        for (id in this.streams) this.streams[id].credit += k;
      }
      this.frame(4, 1, 0, EMPTY);
      for (id in this.streams) this.pump(id);
    } else if (type === 6 && !(flags & 1)) this.frame(6, 1, 0, body);
    else if (type === 7) return this.failed('sign-in server closed the connection');
    else if (type === 8) {
      k = big32(body, 0) & 0x7fffffff;
      if (id) { if (s) s.credit += k; } else this.credit += k;
      for (id in this.streams) this.pump(id);
    }
    if ((type === 0 || type === 1) && flags & 1 && s) { delete this.streams[id]; if (s.on.end) s.on.end(s.status); }
  };

  function Control(options) {
    var self = this, url = options.url.replace(/\/$/, '');
    this.options = options; this.host = url.replace(/^\w+:\/\//, ''); this.closed = false; this.heard = Date.now(); this.ready = false;
    function fail(reason) { if (self.closed) return; self.closed = true; if (self.socket) self.socket.close(); options.onClose(reason); }
    this.fail = fail;
    options.getJSON(url + '/key?v=' + VERSION, function (error, keys) {
      var socket, noise, requests;
      if (self.closed) return;
      if (error || !keys || !/^mkey:[0-9a-f]{64}$/.test(keys.publicKey)) return fail('sign-in server not reachable: ' + (error || 'no key'));
      requests = self.requests = new Requests(function (b) { noise.write(b); }, fail);
      noise = new Noise(options.machineSecret, unhex(keys.publicKey), function (b) { socket.send(b); }, function (b) { requests.input(b); }, fail);
      socket = self.socket = new options.WebSocket(url.replace(/^http/, 'ws') + '/ts2021?X-Tailscale-Handshake=' + encodeURIComponent(base64(noise.start)), ['tailscale-control-protocol']);
      socket.binaryType = 'arraybuffer';
      noise.onReady = function () { self.ready = true; requests.begin(); options.onOpen(self); };
      socket.onmessage = function (e) { if (self.closed) return; self.heard = Date.now(); noise.input(new Uint8Array(e.data)); };
      socket.onclose = socket.onerror = function () { fail('sign-in connection closed'); };
    });
  }
  Control.prototype.post = function (path, value, done) {
    var parts = [];
    return this.requests.post(this.host, path, utf8(JSON.stringify(value)), {
      data: function (b) { parts.push(b); },
      end: function (status) { var all = hash.join.apply(null, parts); if (status === 200) done(null, all); else done('server answered ' + status + ' ' + text(all.subarray(0, 200)), null, status); }
    });
  };
  Control.prototype.map = function (value, each, ended) {
    var reader = new Reader(), size = -1, self = this;
    return this.requests.post(this.host, '/machine/map', utf8(JSON.stringify(value)), {
      data: function (b, status) {
        var part;
        if (status !== 200) return;
        reader.add(b);
        for (;;) {
          if (size < 0) { part = reader.take(4); if (!part) return; size = part[0] | part[1] << 8 | part[2] << 16 | part[3] << 24; if (size < 0 || size > LARGEST) return self.fail('device list was damaged'); }
          part = reader.take(size); if (!part) return;
          size = -1;
          try { part = JSON.parse(text(part)); } catch (e) { return self.fail('device list was damaged'); }
          each(part);
          if (self.closed) return;
        }
      },
      end: ended || function () {}
    });
  };
  Control.prototype.check = function (now) {
    if (this.closed) return;
    if (now < this.heard) this.heard = now;
    if (now - this.heard > (this.ready ? SILENT : OPENING)) this.fail('sign-in server went quiet');
  };
  Control.prototype.close = function () { this.closed = true; if (this.socket) this.socket.close(); };
  return { Control: Control, Reader: Reader, VERSION: VERSION, unhex: unhex, utf8: utf8, text: text, bytes32: bytes32, big32: big32 };
});
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./hash'), require('./curve'), require('./wireguard'), require('./tcp'), require('./control'));
  else root.PortageTailscale = make(root.PortageHash, root.PortageCurve, root.PortageWireGuard, root.PortageTCP, root.PortageControl);
})(this, function (hash, curve, wireguard, tcp, control) {
  'use strict';
  var hex = wireguard.hex, MAGIC = new Uint8Array([0x54, 0x53, 0xf0, 0x9f, 0x92, 0xac]), HELLO = new Uint8Array([0x44, 0x45, 0x52, 0x50, 0xf0, 0x9f, 0x94, 0x91]);
  var COOKIE = new Uint8Array([0x21, 0x12, 0xa4, 0x42]), TRUST = 6500, HEARTBEAT = 3000, ACTIVE = 45000, MTU = 1280, ASK = 5000, UPGRADE = 60000, REFRESH = 25000, NEAR = 5, QUIET = 120000, OPENING = 10000, IDLE = 60000, FRAME = 1048576, PATHS = 32;

  function address(text) {
    var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/\d+)?$/.exec(text);
    return m && m[1] < 256 && m[2] < 256 && m[3] < 256 && m[4] < 256 ? m[1] << 24 | m[2] << 16 | m[3] << 8 | m[4] : null;
  }
  function dotted(n) { return (n >>> 24) + '.' + (n >>> 16 & 255) + '.' + (n >>> 8 & 255) + '.' + (n & 255); }
  function isDisco(b) { var i; for (i = 0; i < 6; i++) if (b[i] !== MAGIC[i]) return false; return true; }

  function serving(region) { return (region && region.Nodes || []).filter(function (n) { return !n.STUNOnly; })[0]; }

  function Relay(net, id) {
    var self = this, node = serving(net.regions[id]), reader = new control.Reader();
    this.net = net; this.id = id; this.begun = this.heard = this.used = Date.now(); this.waiting = []; this.ready = false; this.header = new Uint8Array(37); this.header[0] = 4;
    this.socket = new net.options.WebSocket(net.options.relayURL ? net.options.relayURL(node) : 'wss://' + node.HostName + (node.DERPPort > 0 ? ':' + node.DERPPort : '') + '/derp', ['derp']);
    this.socket.binaryType = 'arraybuffer';
    this.socket.onmessage = function (e) {
      var b, size;
      if (self.dead) return;
      self.heard = Date.now();
      reader.add(new Uint8Array(e.data));
      while ((b = reader.held).length >= 5) {
        size = control.big32(b, 1);
        if (size > FRAME) return self.gone();
        if (!(b = reader.take(5 + size))) return;
        self.frame(b[0], b.subarray(5));
        if (self.dead) return;
      }
    };
    this.socket.onclose = this.socket.onerror = function () { self.gone(); };
  }
  Relay.prototype.gone = function () {
    var net = this.net, late;
    if (this.dead) return;
    late = net.late[this.id] || 500;
    net.late[this.id] = this.ready ? 500 : Math.min(30000, late * 2);
    net.until[this.id] = Date.now() + (this.ready ? 250 : late);
    this.ready = false; this.dead = true; this.waiting = [];
    if (net.relays[this.id] === this) delete net.relays[this.id];
    this.socket.close();
  };
  Relay.prototype.check = function (now) {
    if (now < this.heard || now < this.begun) this.heard = this.begun = this.used = now;
    if (this.ready ? now - this.heard > QUIET : now - this.begun > OPENING) this.gone();
    else if (this.id !== this.net.home && now - this.used > IDLE) this.gone();
  };
  Relay.prototype.put = function (type, body) { this.socket.send(hash.join(new Uint8Array([type]), control.bytes32(body.length), body)); };
  Relay.prototype.send = function (to, bytes, length) {
    var out;
    this.used = Date.now();
    if (!this.ready) { if (this.waiting.length < 128) this.waiting.push([to, new Uint8Array(bytes.subarray(0, length))]); return; }
    out = new Uint8Array(37 + length); out[0] = 4; out[1] = 0; out[2] = 0; out[3] = 32 + length >> 8; out[4] = 32 + length;
    out.set(to, 5); out.set(length === bytes.length ? bytes : bytes.subarray(0, length), 37);
    this.socket.send(out);
  };
  Relay.prototype.frame = function (type, body) {
    var net = this.net, nonce, i, list;
    if (type === 5) return body.length > 32 && net.packet(body.subarray(32), body.length - 32, null, body);
    if (type === 1) {
      if (this.ready || body.length < 40) return this.gone();
      for (i = 0; i < 8; i++) if (body[i] !== HELLO[i]) return this.gone();
      nonce = curve.random(24);
      this.put(2, hash.join(net.publicKey, nonce, curve.boxSeal(curve.boxKey(body.subarray(8, 40), net.secret), nonce, hash.ascii('{"version":2,"CanAckPings":true}'))));
      this.ready = true; delete net.late[this.id]; this.put(7, new Uint8Array([1]));
      list = this.waiting; this.waiting = [];
      for (i = 0; i < list.length; i++) this.send(list[i][0], list[i][1], list[i][1].length);
    } else if (type === 0x12 && body.length === 8) this.put(0x13, body);
  };

  function Net(options) {
    var keys = options.keys || {}, self = this;
    this.options = options; this.udp = options.udp || null;
    this.machineSecret = keys.machine || curve.random(32); this.secret = keys.node || curve.random(32); this.discoSecret = curve.random(32);
    this.publicKey = curve.x25519(this.secret); this.disco = curve.x25519(this.discoSecret);
    this.keys = { machine: this.machineSecret, node: this.secret };
    this.nodes = {}; this.byKey = {}; this.byDisco = {}; this.routes = []; this.relays = {}; this.regions = {}; this.home = 0; this.endpoints = []; this.pings = {}; this.stuns = {};
    this.late = {}; this.until = {}; this.ways = {}; this.skew = 0; this.wait = 1000; this.old = new Uint8Array(32);
    this.stats = { direct: 0, relayed: 0 };
    this.arrange();
    if (this.udp) this.udp.onMessage = function (b, length, host, port) { self.datagram(b, length, host, port); };
    this.clock = setInterval(function () { self.tick(); }, 1000);
    this.join();
  }
  var N = Net.prototype;
  N.arrange = function () {
    var self = this;
    this.device = new wireguard.Device({ secret: this.secret, onPacket: function (peer, b, at, size) { if (self.stack && peer.node && self.allowed(peer.node, b, at)) self.stack.input(b, at, size); } });
    this.device.lookup = function (key) { var node = self.byKey[key]; return node ? self.peer(node) : null; };
  };
  N.info = function () {
    return { OS: this.options.os || 'linux', Hostname: this.options.hostname || 'portage-tv', BackendLogID: '', NetInfo: { PreferredDERP: this.home, WorkingUDP: !!this.udp, DERPLatency: {} } };
  };
  N.join = function () {
    var self = this;
    this.control = new control.Control({
      url: this.options.url, machineSecret: this.machineSecret, WebSocket: this.options.WebSocket, getJSON: this.options.getJSON,
      onOpen: function () { self.register(''); },
      onClose: function (reason) {
        if (self.closed) return;
        if (self.options.onProblem) self.options.onProblem(reason);
        clearTimeout(self.again); self.again = setTimeout(function () { self.join(); }, self.wait * (0.5 + Math.random() / 2)); self.wait = Math.min(30000, self.wait * 2);
      }
    });
  };
  N.renew = function () {
    var r, id;
    this.old = this.publicKey; this.secret = curve.random(32); this.publicKey = curve.x25519(this.secret); this.keys = { machine: this.machineSecret, node: this.secret };
    this.device.close(); this.arrange();
    for (id in this.nodes) this.nodes[id].wg = null;
    for (r in this.relays) this.relays[r].gone();
    this.until = {};
    if (this.options.onKeys) this.options.onKeys(this.keys);
  };
  N.register = function (followup) {
    var self = this, link = this.control;
    link.post('/machine/register', {
      Version: control.VERSION, NodeKey: 'nodekey:' + hex(this.publicKey), OldNodeKey: 'nodekey:' + hex(this.old), NLKey: 'nlpub:' + hex(new Uint8Array(32)),
      Auth: this.options.authKey ? { AuthKey: this.options.authKey } : undefined, Expiry: '0001-01-01T00:00:00Z', Followup: followup, Hostinfo: this.info(), Ephemeral: !!this.options.ephemeral
    }, function (error, body) {
      var answer;
      if (self.closed || link.closed) return;
      if (error) return link.fail(error);
      try { answer = JSON.parse(control.text(body)); } catch (e) { return link.fail('sign-in answer was damaged'); }
      if (answer.Error) { if (self.options.onProblem) self.options.onProblem(answer.Error); return; }
      if (answer.NodeKeyExpired && !self.renewed) { self.renewed = true; self.renew(); return self.register(''); }
      if (answer.AuthURL) { if (answer.AuthURL !== followup) self.options.onSignIn(answer.AuthURL); return self.register(answer.AuthURL); }
      if (answer.NodeKeyExpired) return link.fail('this device could not sign in again');
      self.old = new Uint8Array(32); self.follow();
    });
  };
  N.request = function (stream) {
    return { Version: control.VERSION, KeepAlive: stream, NodeKey: 'nodekey:' + hex(this.publicKey), DiscoKey: 'discokey:' + hex(this.disco), Stream: stream, Hostinfo: this.info(), Endpoints: this.endpoints, OmitPeers: !stream };
  };
  N.follow = function () {
    var self = this, link = this.control;
    this.announced = false;
    link.map(this.request(true), function (m) { if (!self.closed) self.update(m); }, function () { link.fail('device list ended'); });
  };
  N.publish = function () { if (this.home && this.control.ready && !this.control.closed) this.control.map(this.request(false), function () {}); };
  N.forget = function (node) { if (node.wg) this.device.removePeer(node.wg); node.wg = null; node.best = null; };
  N.usable = function (node) {
    var ends = node.expiry ? Date.parse(node.expiry) : 0;
    return !node.expired && !node.unsigned && !(ends > 0 && ends < Date.now() + this.skew);
  };
  N.update = function (m) {
    var self = this, node, id, known, mine, at, listed = m.Peers || m.PeersChanged || m.PeersRemoved || m.PeersChangedPatch;
    if (m.KeepAlive) return;
    at = m.ControlTime ? Date.parse(m.ControlTime) : 0;
    if (at > 0) this.skew = at - Date.now();
    if (m.DERPMap && m.DERPMap.Regions) {
      for (id in m.DERPMap.Regions) if (serving(m.DERPMap.Regions[id])) this.regions[id] = m.DERPMap.Regions[id];
      for (id in this.regions) if (!serving(m.DERPMap.Regions[id])) delete this.regions[id];
      if (!this.regions[this.home]) this.pickHome();
    }
    if (m.Node) {
      if (m.Node.Expired || m.Node.KeyExpiry && Date.parse(m.Node.KeyExpiry) > 0 && Date.parse(m.Node.KeyExpiry) < Date.now() + this.skew) { if (!this.renewed) this.renew(); this.renewed = true; return this.control.fail('this device has to sign in again'); }
      this.renewed = false; this.wait = 1000;
      mine = (m.Node.Addresses || []).map(address).filter(function (a) { return a !== null; })[0];
      if (mine !== undefined && !this.stack) this.stack = new tcp.Stack({ address: mine, mtu: MTU, window: this.options.window, route: function (to) { return self.route(to); } });
      if (mine !== undefined && mine !== this.stack.address) { this.stack.close('this device got a new address'); this.stack.address = mine; }
      if (mine !== undefined) this.address = mine;
    }
    if (m.Peers) {
      known = this.nodes; this.nodes = {};
      m.Peers.forEach(function (n) { if (known[n.ID]) self.nodes[n.ID] = known[n.ID]; self.place(n); });
      for (id in known) if (!this.nodes[id]) this.forget(known[id]);
    }
    (m.PeersChanged || []).forEach(function (n) { self.place(n); });
    (m.PeersRemoved || []).forEach(function (id) { if (self.nodes[id]) self.forget(self.nodes[id]); delete self.nodes[id]; });
    (m.PeersChangedPatch || []).forEach(function (p) {
      node = self.nodes[p.NodeID];
      if (!node) return;
      if (p.DERPRegion) node.region = p.DERPRegion;
      if (p.Endpoints) node.endpoints = p.Endpoints;
      if (p.Online !== undefined && p.Online !== null) node.online = p.Online;
      if (p.Key) self.rekey(node, p.Key);
      if (p.KeyExpiry) node.expiry = p.KeyExpiry;
      if (p.DiscoKey) self.meet(node, p.DiscoKey);
    });
    for (id in m.OnlineChange || {}) if (this.nodes[id]) this.nodes[id].online = m.OnlineChange[id];
    if (listed || at) this.index();
    if (this.stack && this.home && !this.announced) { this.announced = true; this.publish(); if (this.options.onReady && !this.told) { this.told = true; this.options.onReady(this); } }
    if (this.options.onUpdate) this.options.onUpdate(this);
  };
  N.pickHome = function () {
    var self = this, ids = Object.keys(this.regions);
    this.home = +ids[0] || 0; this.homeTook = undefined;
    if (!this.home) return;
    this.relay(this.home);
    if (this.udp) ids.forEach(function (id) { self.stun(+id, false); });
    else if (this.options.probe && !this.options.relayURL) ids.forEach(function (id) { self.time(+id); });
    if (this.udp && this.udp.local) this.endpoints = this.udp.local();
  };
  N.time = function (id) {
    var self = this, node = serving(this.regions[id]), url = 'https://' + node.HostName + (node.DERPPort > 0 && node.DERPPort !== 443 ? ':' + node.DERPPort : '') + '/derp/probe';
    this.options.probe(url, function (error) {
      var began = Date.now();
      if (error || self.closed) return;
      self.options.probe(url, function (failed) {
        if (failed || self.closed || !self.regions[id] || !self.nearer(id, Date.now() - began)) return;
        if (self.announced) self.publish();
      });
    });
  };
  N.nearer = function (id, took) {
    if (this.homeTook !== undefined && took >= this.homeTook) return false;
    this.homeTook = took; this.home = id; this.relay(id);
    return true;
  };
  N.stun = function (id, again) {
    var node = this.regions[id] && this.regions[id].Nodes[0], k = curve.random(12);
    if (!node) return;
    this.stuns[hex(k)] = { region: id, at: Date.now(), again: again }; this.stunned = Date.now();
    this.udp.send(hash.join(new Uint8Array([0, 1, 0, 0]), COOKIE, k), 20, node.STUNTestIP || node.IPv4 || node.HostName, node.STUNPort || 3478);
  };
  N.rekey = function (node, key) { if (node.keyText !== key) { if (node.keyText) this.forget(node); node.keyText = key; node.key = control.unhex(key); } };
  N.place = function (n) {
    var node = this.nodes[n.ID] || { id: n.ID };
    node.name = n.Name || ''; node.region = n.HomeDERP || (n.DERP ? +n.DERP.split(':')[1] : 0); node.endpoints = n.Endpoints || []; node.online = n.Online;
    node.addresses = n.Addresses || []; node.expired = !!n.Expired; node.unsigned = !!n.UnsignedPeerAPIOnly; node.expiry = n.KeyExpiry;
    node.allowed = (n.AllowedIPs || node.addresses).filter(function (r) { return address(r) !== null; }).map(function (r) {
      var bits = r.indexOf('/') < 0 ? 32 : Math.min(32, +r.split('/')[1]);
      return { network: address(r), mask: bits ? -1 << 32 - bits : 0, bits: bits };
    });
    this.rekey(node, n.Key);
    this.meet(node, n.DiscoKey);
    this.nodes[n.ID] = node;
  };
  N.meet = function (node, key) { if (key && node.discoText !== key) { node.discoText = key; node.discoKey = control.unhex(key); node.discoShared = null; node.best = null; } };
  N.index = function () {
    var id, node, self = this;
    this.byKey = {}; this.byDisco = {}; this.routes = []; this.ways = {};
    for (id in this.nodes) {
      node = this.nodes[id]; node.usable = this.usable(node);
      if (!node.usable) { this.forget(node); continue; }
      this.byKey[hex(node.key)] = node;
      if (node.discoKey) this.byDisco[hex(node.discoKey)] = node;
      node.allowed.forEach(function (r) { if (r.bits) self.routes.push({ network: r.network, mask: r.mask, bits: r.bits, node: node }); });
    }
    this.routes.sort(function (a, b) { return b.bits - a.bits || a.node.id - b.node.id; });
    if (this.stack) this.stack.close('the device is gone', function (to) { return !self.find(to); });
  };
  N.allowed = function (node, b, at) {
    return b[at] >> 4 === 4 && this.find(b[at + 12] << 24 | b[at + 13] << 16 | b[at + 14] << 8 | b[at + 15]) === node;
  };
  N.find = function (to) {
    var i, r, found = this.ways[to];
    if (found) return found;
    for (i = 0; i < this.routes.length; i++) { r = this.routes[i]; if (((to ^ r.network) & r.mask) === 0) return this.ways[to] = r.node; }
    return null;
  };
  N.route = function (to) {
    var node = this.find(to), slot, peer;
    if (!node) return null;
    peer = this.peer(node); slot = peer.slot(); slot.peer = peer;
    return slot;
  };
  N.peer = function (node) {
    var self = this;
    if (!node.wg) { node.wg = this.device.addPeer(node.key, { send: function (bytes, control, length) { self.carry(node, bytes, length || bytes.length); } }); node.wg.node = node; }
    return node.wg;
  };
  N.carry = function (node, bytes, length) {
    var now = Date.now(), best = node.best;
    node.used = now;
    if (best) { this.stats.direct++; this.udp.send(bytes, length, best.host, best.port); if (best.until > now) return; }
    this.stats.relayed++;
    this.relayTo(node, bytes, length);
    if (this.udp && node.discoKey && now - (node.asked || 0) > ASK) this.reach(node);
  };
  N.relayTo = function (node, bytes, length) { var r = this.relay(node.region || this.home); if (r) r.send(node.key, bytes, length); };
  N.relay = function (id) {
    if (!this.relays[id] && serving(this.regions[id]) && !(this.until[id] > Date.now())) this.relays[id] = new Relay(this, +id);
    return this.relays[id];
  };
  N.packet = function (b, length, from, relayed) {
    if (length > 62 && isDisco(b)) return this.discovered(b.subarray(0, length), from, relayed);
    this.device.receive(b, length, null);
  };
  N.datagram = function (b, length, host, port) {
    var key, s;
    if (length >= 20 && b[0] === 1 && b[1] === 1 && b[4] === 0x21 && b[5] === 0x12) {
      key = hex(b.subarray(8, 20)); s = this.stuns[key];
      if (s) { delete this.stuns[key]; this.seen(b.subarray(0, length), s); }
      return;
    }
    this.packet(b, length, { host: host, port: port }, null);
  };
  N.seen = function (b, s) {
    var at = 20, type, size, mine, i, took = Date.now() - s.at;
    while (at + 4 <= b.length) {
      type = b[at] << 8 | b[at + 1]; size = b[at + 2] << 8 | b[at + 3];
      if (type === 0x20 && size >= 8 && at + 12 <= b.length && b[at + 5] === 1) mine = dotted(control.big32(b, at + 8) ^ 0x2112a442) + ':' + ((b[at + 6] << 8 | b[at + 7]) ^ 0x2112);
      at += 4 + size + (4 - size % 4) % 4;
    }
    if (s.again && (!mine || mine === this.mine)) return;
    if (mine && mine !== this.mine) { i = this.endpoints.indexOf(this.mine); if (i >= 0) this.endpoints.splice(i, 1); if (this.endpoints.indexOf(mine) < 0) this.endpoints.push(mine); this.mine = mine; }
    this.nearer(s.region, took);
    if (this.announced) this.publish();
  };
  N.share = function (node) { if (!node.discoShared) node.discoShared = curve.boxKey(node.discoKey, this.discoSecret); };
  N.seal = function (node, body) {
    var nonce = curve.random(24);
    this.share(node);
    return hash.join(MAGIC, this.disco, nonce, curve.boxSeal(node.discoShared, nonce, body));
  };
  N.ping = function (node, host, port) {
    var id = curve.random(12), m = this.seal(node, hash.join(new Uint8Array([1, 0]), id, this.publicKey));
    this.pings[hex(id)] = { node: node, host: host, port: port, at: Date.now() };
    this.udp.send(m, m.length, host, port);
  };
  N.reach = function (node) {
    var self = this, parts = [new Uint8Array([3, 0])], m;
    node.asked = Date.now();
    node.endpoints.slice(0, PATHS).forEach(function (e) { var p = /^(\d+\.\d+\.\d+\.\d+):(\d+)$/.exec(e); if (p) self.ping(node, p[1], +p[2]); });
    this.endpoints.forEach(function (e) { var p = e.split(':'), a = address(e); parts.push(new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 255, 255, a >>> 24, a >>> 16 & 255, a >>> 8 & 255, a & 255, p[1] >> 8, p[1] & 255])); });
    if (parts.length > 1) { m = this.seal(node, hash.join.apply(null, parts)); this.relayTo(node, m, m.length); }
  };
  N.discovered = function (b, from, relayed) {
    var node = this.byDisco[hex(b.subarray(6, 38))], m, i, a, p, took, now = Date.now(), body;
    if (!node || relayed && hex(relayed.subarray(0, 32)) !== hex(node.key)) return;
    this.share(node);
    m = curve.boxOpen(node.discoShared, b.subarray(38, 62), b.subarray(62));
    if (!m || m.length < 2 || m[1] !== 0) return;
    if (m[0] === 1 && m.length >= 14) {
      a = from ? address(from.host) : 0x7f030328; p = from ? from.port : node.region;
      body = this.seal(node, hash.join(new Uint8Array([2, 0]), m.subarray(2, 14), new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 255, 255, a >>> 24, a >>> 16 & 255, a >>> 8 & 255, a & 255, p >> 8, p & 255])));
      if (from) { this.udp.send(body, body.length, from.host, from.port); if (!node.best && now - (node.back || 0) > 1000) { node.back = now; this.ping(node, from.host, from.port); } }
      else this.relayTo(node, body, body.length);
    } else if (m[0] === 2 && from && m.length >= 14) {
      a = this.pings[hex(m.subarray(2, 14))];
      if (!a || a.node !== node) return;
      delete this.pings[hex(m.subarray(2, 14))]; took = now - a.at;
      if (!node.best || node.best.until < now || took < node.best.took * 0.7 || node.best.host === a.host && node.best.port === a.port) node.best = { host: a.host, port: a.port, took: took, until: now + TRUST };
      if (this.options.onUpdate) this.options.onUpdate(this);
    } else if (m[0] === 3 && relayed && this.udp) {
      for (i = 2; i + 18 <= Math.min(m.length, 2 + 18 * PATHS); i += 18) if (m[i + 10] === 255 && m[i + 11] === 255) this.ping(node, dotted(control.big32(m, i + 12)), m[i + 16] << 8 | m[i + 17]);
    }
  };
  N.tick = function () {
    var now = Date.now(), id, node, k, back = now < this.ticked - 1000, stale = false, active = false;
    this.ticked = now;
    this.device.tick(); this.control.check(now);
    for (k in this.relays) this.relays[k].check(now);
    if (this.home) this.relay(this.home);
    for (id in this.nodes) {
      node = this.nodes[id];
      if (node.usable && !this.usable(node)) stale = true;
      if (back) { node.best = null; node.used = node.beat = node.asked = node.back = 0; }
    }
    if (stale) this.index();
    if (!this.udp) return;
    for (k in this.pings) if (back || now - this.pings[k].at > 2 * ASK) delete this.pings[k];
    for (k in this.stuns) if (back || now - this.stuns[k].at > 2 * ASK) delete this.stuns[k];
    for (id in this.nodes) {
      node = this.nodes[id];
      if (!node.used || now - node.used > ACTIVE) continue;
      active = true;
      if (!node.best) continue;
      if (now - (node.beat || 0) >= HEARTBEAT - 500) { node.beat = now; this.ping(node, node.best.host, node.best.port); }
      if (node.best.until < now - ACTIVE) node.best = null;
      else if (node.best.took > NEAR && now - (node.asked || 0) > UPGRADE) this.reach(node);
    }
    if (active && this.home && now - this.stunned > REFRESH) this.stun(this.home, true);
  };
  N.connect = function (host, port, handlers) {
    var id, to = address(host), name = host.toLowerCase();
    if (to === null) for (id in this.nodes) if (this.nodes[id].name.toLowerCase().replace(/\.$/, '') === name || this.nodes[id].name.toLowerCase().split('.')[0] === name) to = this.nodes[id].addresses.map(address).filter(function (a) { return a !== null; })[0];
    if (to === null || to === undefined || !this.stack || !this.find(to)) { handlers.error('no device called ' + host); return null; }
    return this.stack.connect(to, port, handlers);
  };
  N.path = function (host) { var to = address(host), node = to === null ? null : this.find(to); return node && node.best && node.best.until > Date.now() ? 'direct' : 'relay'; };
  N.close = function () {
    var r;
    this.closed = true; if (this.stack) this.stack.close('closed'); clearInterval(this.clock); this.device.close(); clearTimeout(this.again); this.control.close();
    for (r in this.relays) this.relays[r].gone();
    if (this.udp) this.udp.close();
  };
  return { Net: Net, address: address };
});
(() => {
'use strict';
const IDLE = 45000, LONGEST_HEAD = 65536;

function headerText(request, host) {
  const lines = [`${request.method || 'GET'} ${request.path} HTTP/1.1`, `Host: ${host}`];
  for (const [name, value] of Object.entries(request.headers || {})) lines.push(`${name}: ${String(value).replace(/[\r\n]/g, ' ')}`);
  if (request.body) lines.push(`Content-Length: ${request.body.length}`);
  else if (request.method && request.method !== 'GET') lines.push('Content-Length: 0');
  return new TextEncoder().encode(lines.join('\r\n') + '\r\n\r\n');
}

function readHead(text) {
  const lines = text.split('\r\n'), status = /^HTTP\/1\.(\d) (\d{3})/.exec(lines[0]), headers = {};
  if (!status) return null;
  for (const line of lines.slice(1)) { const m = /^([^:]+):\s*(.*?)\s*$/.exec(line); if (m) headers[m[1].toLowerCase()] = m[2]; }
  return { status: +status[2], headers, lasting: status[1] === '1' && !/close/i.test(headers.connection || '') };
}

class Line {
  constructor(http, host, port) {
    this.http = http; this.key = `${host}:${port}`; this.exchange = null; this.open = false; this.over = false; this.worn = false;
    this.connection = http.connect(host, port, {
      open: () => { this.open = true; if (this.exchange) this.exchange.write(); },
      data: (bytes, connection) => { if (this.exchange) this.exchange.input(bytes); else { connection.consumed(bytes.length); this.close(); } },
      end: () => this.lost('the server hung up'),
      error: reason => this.lost(String(reason))
    });
  }
  lost(reason) {
    if (this.over) return;
    const exchange = this.exchange;
    this.close();
    if (exchange) exchange.lost(reason);
  }
  close() {
    this.over = true; this.exchange = null; this.http.idle.delete(this);
    if (this.connection) this.connection.destroy();
  }
}

class Exchange {
  constructor(http, request, on) {
    this.http = http; this.request = request; this.on = on; this.over = false;
    this.start(http.spare(request));
  }
  start(line) {
    this.head = ''; this.answered = false; this.mode = ''; this.left = 0; this.text = ''; this.gap = false; this.trailer = false;
    this.line = line || new Line(this.http, this.request.host, this.request.port);
    if (this.line.over) { const reason = 'no way to the server'; queueMicrotask(() => this.lost(reason)); return; }
    this.line.exchange = this;
    if (this.line.open) this.write();
  }
  write() {
    const { connection } = this.line, { request } = this;
    connection.write(headerText(request, request.port === 80 ? request.host : `${request.host}:${request.port}`));
    if (request.body) connection.write(request.body);
  }
  input(bytes) {
    if (this.answered) return this.body(bytes);
    const before = this.head.length;
    for (let i = 0; i < bytes.length; i++) this.head += String.fromCharCode(bytes[i]);
    const at = this.head.indexOf('\r\n\r\n');
    if (at < 0) { this.consumed(bytes.length); if (this.head.length > LONGEST_HEAD) this.line.lost('the answer was damaged'); return; }
    const answer = readHead(this.head.slice(0, at)), from = at + 4 - before;
    if (!answer) { this.consumed(bytes.length); return this.line.lost('the answer was damaged'); }
    this.consumed(from);
    if (answer.status === 100) { this.head = ''; if (from < bytes.length) this.input(bytes.subarray(from)); return; }
    this.answered = true; this.lasting = answer.lasting;
    const { headers, status } = answer;
    if (this.request.method === 'HEAD' || status === 204 || status === 304) this.mode = 'none';
    else if (/chunked/i.test(headers['transfer-encoding'] || '')) this.mode = 'chunked';
    else if (headers['content-length'] !== undefined) { this.mode = 'length'; this.left = +headers['content-length']; }
    else this.mode = 'close';
    this.on.head(answer);
    if (this.over) return;
    if (this.mode === 'none' || this.mode === 'length' && !this.left) return this.finish();
    if (from < bytes.length) this.body(bytes.subarray(from));
  }
  body(bytes) {
    if (this.mode === 'close') return this.on.data(bytes);
    if (this.mode === 'chunked') return this.chunks(bytes);
    const part = bytes.length > this.left ? bytes.subarray(0, this.left) : bytes;
    this.left -= part.length;
    this.on.data(part);
    if (!this.left && !this.over) this.finish();
  }
  chunks(bytes) {
    let at = 0;
    while (at < bytes.length && !this.over) {
      if (this.left) {
        const size = Math.min(this.left, bytes.length - at);
        this.left -= size; this.on.data(bytes.subarray(at, at + size)); at += size;
        continue;
      }
      const c = bytes[at++];
      this.consumed(1);
      if (c !== 10) { this.text += String.fromCharCode(c); continue; }
      const text = this.text.trim();
      this.text = '';
      if (this.gap) { this.gap = false; continue; }
      if (this.trailer) { if (!text) this.finish(); continue; }
      const size = parseInt(text, 16);
      if (!(size >= 0)) return this.line.lost('the answer was damaged');
      if (size) { this.left = size; this.gap = true; } else this.trailer = true;
    }
  }
  consumed(size) { if (this.line && this.line.connection && size) this.line.connection.consumed(size); }
  finish() {
    const { line } = this;
    this.over = true; line.exchange = null;
    if (this.lasting && this.mode !== 'close') this.http.keep(line); else line.close();
    this.on.end();
  }
  lost(reason) {
    if (this.over) return;
    if (this.line.worn && !this.answered && !this.head && (this.request.method || 'GET') === 'GET') return this.start(null);
    this.over = true;
    if (this.answered && this.mode === 'close') this.on.end(); else this.on.fail(reason);
  }
  abort() {
    if (this.over) return;
    this.over = true; this.line.exchange = null; this.line.close();
  }
}

class Http {
  constructor(connect) { this.connect = connect; this.idle = new Set(); }
  request(request, on) { return new Exchange(this, request, on); }
  spare({ host, port, method }) {
    if (method && method !== 'GET') return null;
    const now = Date.now();
    for (const line of this.idle) {
      if (now - line.since > IDLE || now < line.since) { line.close(); continue; }
      if (line.key === `${host}:${port}`) { this.idle.delete(line); return line; }
    }
    return null;
  }
  keep(line) { line.worn = true; line.since = Date.now(); this.idle.add(line); }
  clear() { for (const line of [...this.idle]) line.close(); }
}
const AHEAD = 4194304, NEAR = 1572864, HELD = 41943040, BEHIND = 6291456, PIECE = 1048576, SOURCES = 3, GRACE = 4000, REFUSALS = 5;

class Film {
  constructor(http, request, type, on) {
    this.http = http; this.request = request; this.type = type; this.on = on;
    this.runs = []; this.readers = new Set(); this.size = null; this.ranges = true; this.met = false; this.over = false;
    this.ensure(0);
  }
  ensure(offset) {
    const near = this.runs.find(run => run.source && run.end <= offset && offset - run.end < NEAR);
    if (near) return this.pace(near);
    let run = this.runs.find(r => !r.source && r.end === offset);
    if (!run) { run = { start: offset, end: offset, chunks: [], source: null, used: Date.now() }; this.runs.push(run); }
    run.used = Date.now();
    this.limit(run);
    run.source = { run, tries: 0, owed: 0, exchange: null, timer: 0, open: false, skip: 0 };
    this.fetch(run.source);
  }
  wanted(run) {
    if (!this.met && run.start === 0) return true;
    for (const { offset, waiting } of this.readers) if (waiting && offset >= run.end && offset - run.end < NEAR) return true;
    return false;
  }
  limit(keep) {
    const live = this.runs.filter(run => run.source && run !== keep).sort((a, b) => this.wanted(a) - this.wanted(b) || a.used - b.used);
    while (live.length >= SOURCES) this.release(live.shift());
  }
  release(run) {
    const { source } = run;
    run.source = null;
    if (!source) return;
    clearTimeout(source.timer);
    if (source.exchange) source.exchange.abort();
  }
  fetch(source) {
    const { run } = source, from = run.end;
    source.open = false; source.owed = 0; source.skip = 0; source.timer = 0;
    source.exchange = this.http.request({ ...this.request, headers: { ...this.request.headers, Range: `bytes=${from}-` } }, {
      head: answer => this.answered(source, from, answer),
      data: bytes => this.add(source, bytes),
      end: () => { if (run.source !== source) return; run.source = null; if (this.size === null) this.size = run.end; this.serve(); },
      fail: () => this.lost(source)
    });
  }
  answered(source, from, { status, headers }) {
    const range = /^bytes (\d+)-\d+\/(\d+)$/.exec(headers['content-range'] || '');
    if (status === 206 && range && +range[1] === from) this.size = +range[2];
    else if (status === 200) {
      source.skip = from; this.ranges = false;
      if (headers['content-length'] !== undefined) this.size = +headers['content-length'];
    } else return this.refused(source, status);
    source.open = true;
    if (this.met) return;
    this.met = true;
    this.on.met({ size: this.size, ranges: this.ranges });
    for (const reader of [...this.readers]) reader.begin();
  }
  refused(source, status) {
    source.exchange.abort();
    if (status < 500 && status !== 429 || source.tries >= REFUSALS) return this.fail(status);
    this.later(source);
  }
  lost(source) {
    const { run } = source;
    if (this.over || run.source !== source) return;
    if (!this.wanted(run)) { run.source = null; return; }
    this.later(source);
  }
  later(source) {
    source.open = false; source.tries++;
    clearTimeout(source.timer);
    source.timer = setTimeout(() => this.fetch(source), Math.min(5000, 200 * 2 ** source.tries));
  }
  add(source, bytes) {
    const { run } = source, size = bytes.length;
    if (run.source !== source) return;
    source.owed += size; source.tries = 0;
    if (source.skip) {
      const skip = Math.min(source.skip, size);
      source.skip -= skip;
      if (skip === size) return this.pace(run);
      bytes = bytes.subarray(skip);
    }
    run.chunks.push({ at: run.end, bytes });
    run.end += bytes.length;
    this.trim();
    this.serve();
    this.pace(run);
  }
  pace(run) {
    const { source } = run;
    if (!source || !source.owed) return;
    let furthest = run.start;
    for (const { offset } of this.readers) if (offset >= run.start && offset - run.end < NEAR) furthest = Math.max(furthest, offset);
    if (run.end - furthest >= AHEAD && !source.skip) return;
    const { owed } = source;
    source.owed = 0; source.exchange.consumed(owed);
  }
  trim() {
    let held = this.runs.reduce((sum, run) => sum + run.end - run.start, 0);
    if (held < HELD) return;
    const reading = run => [...this.readers].filter(({ offset }) => offset >= run.start && offset - run.end < NEAR).map(({ offset }) => offset);
    for (const run of [...this.runs].sort((a, b) => a.used - b.used)) {
      if (held < HELD) return;
      const offsets = reading(run);
      if (!offsets.length && !run.source) { this.runs.splice(this.runs.indexOf(run), 1); held -= run.end - run.start; continue; }
      const keep = (offsets.length ? Math.min(...offsets) : run.end) - BEHIND;
      while (run.chunks.length && run.chunks[0].at + run.chunks[0].bytes.length <= keep) { const { bytes } = run.chunks.shift(); run.start += bytes.length; held -= bytes.length; }
    }
  }
  serve() { for (const reader of [...this.readers]) if (reader.waiting) this.give(reader); }
  give(reader) {
    if (!reader.begun) return;
    if (reader.offset > reader.last) return reader.finish();
    const run = this.runs.find(r => r.start <= reader.offset && reader.offset < r.end);
    if (!run) return this.ensure(reader.offset);
    const out = new Uint8Array(Math.min(PIECE, run.end - reader.offset, reader.last + 1 - reader.offset));
    let low = 0, high = run.chunks.length - 1, at = 0;
    while (low < high) { const middle = low + high + 1 >> 1; if (run.chunks[middle].at <= reader.offset) low = middle; else high = middle - 1; }
    while (at < out.length) {
      const { at: start, bytes } = run.chunks[low++], from = reader.offset + at - start, part = bytes.subarray(from, from + out.length - at);
      out.set(part, at); at += part.length;
    }
    reader.offset += at; reader.waiting = false; run.used = Date.now();
    reader.send(out);
    this.pace(run);
  }
  read(port, range, method) { new Reader(this, port, range, method); }
  nudge() {
    for (const run of this.runs) {
      const { source, end } = run;
      if (!source) continue;
      if (source.timer) { clearTimeout(source.timer); source.tries = 0; this.fetch(source); continue; }
      if (source.open) setTimeout(() => {
        if (this.over || run.source !== source || run.end !== end || !source.open) return;
        source.exchange.abort();
        if (this.wanted(run)) this.fetch(source); else run.source = null;
      }, GRACE);
    }
  }
  fail(status) {
    if (this.over) return;
    this.close();
    this.on.refused(status);
  }
  close() {
    this.over = true;
    for (const run of this.runs) this.release(run);
    this.runs = [];
    for (const reader of [...this.readers]) reader.fail('the film was closed');
  }
}

class Reader {
  constructor(film, port, range, method) {
    this.film = film; this.port = port; this.range = range; this.method = method; this.waiting = false; this.begun = false;
    this.offset = +(/^bytes=(\d+)-/.exec(range || '') || [0, 0])[1]; this.last = Infinity;
    if (film.over) return this.fail('the film was closed');
    film.readers.add(this);
    port.onmessage = ({ data }) => { if (data === 'pull') { this.waiting = true; film.give(this); } else this.stop(); };
    if (film.met) this.begin();
  }
  begin() {
    const { film } = this, { size } = film, m = /^bytes=(\d*)-(\d*)$/.exec(this.range || '');
    let status = 200;
    this.offset = 0; this.last = size === null ? Infinity : size - 1;
    if (m && size !== null && (m[1] || m[2])) {
      status = 206;
      if (m[1]) { this.offset = +m[1]; if (m[2]) this.last = Math.min(this.last, +m[2]); } else this.offset = Math.max(0, size - m[2]);
      if (this.offset > this.last) { this.port.postMessage({ status: 416, headers: { 'content-range': `bytes */${size}` } }); this.port.postMessage({ end: true }); return this.stop(); }
    }
    const headers = { 'content-type': film.type, 'cache-control': 'no-store' };
    if (size !== null) { headers['content-length'] = String(this.last - this.offset + 1); headers['accept-ranges'] = 'bytes'; }
    if (status === 206) headers['content-range'] = `bytes ${this.offset}-${this.last}/${size}`;
    this.port.postMessage({ status, headers });
    if (this.method === 'HEAD') return this.stop();
    this.begun = true;
    if (this.waiting) film.give(this);
  }
  send(bytes) { this.port.postMessage(bytes, [bytes.buffer]); }
  finish() { this.port.postMessage({ end: true }); this.stop(); }
  fail(reason) { this.port.postMessage({ error: reason }); this.stop(); }
  stop() { this.film.readers.delete(this); this.port.onmessage = null; }
}
const PING = new Uint8Array([0x12, 0, 0, 0, 8, 1, 2, 3, 4, 5, 6, 7, 8]), PONG = 1500, PICTURES = 6, RATE = 2000, QUIET = 8000;
const sockets = new Set(), films = new Map(), calls = new Map(), pictures = [], heard = [];
let net = null, home = null, watching = false, linked = null, loading = 0, http = null;

function tell(type, fields, transfer) { self.postMessage({ type, ...fields }, transfer || []); }

class Socket extends WebSocket {
  constructor(url, protocols) {
    super(url, protocols);
    this.relays = protocols[0] === 'derp'; this.last = this.proved = performance.now();
    this.addEventListener('message', () => { this.last = performance.now(); });
    this.addEventListener('close', () => sockets.delete(this));
    sockets.add(this);
  }
  cut() {
    const closed = this.onclose;
    this.onclose = this.onerror = this.onmessage = null;
    sockets.delete(this);
    this.close();
    if (closed) closed.call(this);
  }
  prove() {
    if (this.readyState !== WebSocket.OPEN) return this.readyState === WebSocket.CONNECTING ? undefined : this.cut();
    if (!this.relays) return;
    const asked = performance.now();
    this.send(PING);
    setTimeout(() => { if (sockets.has(this) && this.last < asked) { this.cut(); nudge(); } }, PONG);
  }
}

function getJSON(url, done) {
  fetch(url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' })
    .then(r => r.ok ? r.json() : Promise.reject(new Error(`answered ${r.status}`)))
    .then(value => done(null, value), () => done('no answer'));
}

function probe(url, done) {
  fetch(`${url}?${Math.random()}`, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' })
    .then(r => done(r.status === 200 ? null : `answered ${r.status}`), () => done('no answer'));
}

function devices() {
  return Object.values(net.nodes).filter(node => node.usable !== false && node.addresses.length).map(node => ({
    name: node.name.split('.')[0], address: node.addresses[0].split('/')[0], online: node.online !== false
  }));
}
function join({ control, relay, keys }) {
  leave();
  let ready = false;
  net = new PortageTailscale.Net({
    url: control, relayURL: relay ? () => relay : null, WebSocket: Socket, getJSON, probe, keys, hostname: 'portage-web', window: 6291456,
    onSignIn: url => { ready = false; if (net) net.told = false; tell('signIn', { url }); },
    onKeys: fresh => tell('keys', { keys: fresh }),
    onProblem: () => { if (!ready) tell('problem'); },
    onReady: () => { ready = true; tell('ready', { devices: devices() }); nudge(); },
    onUpdate: () => { if (ready) tell('devices', { devices: devices() }); }
  });
  http = new Http((host, port, on) => net.connect(host, port, { ...on, data: (bytes, connection) => { heard.push([performance.now(), bytes.length]); on.data(bytes, connection); } }));
  tell('keys', { keys: net.keys });
}
function leave() {
  for (const film of films.values()) film.close();
  films.clear(); calls.clear(); pictures.length = 0; loading = 0;
  if (net) net.close();
  for (const socket of [...sockets]) { socket.onclose = null; socket.close(); }
  sockets.clear(); net = null; http = null;
}
function signOut() {
  const hex = bytes => [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
  const done = () => { leave(); tell('signedOut'); };
  if (!net || !net.control || !net.control.ready) return done();
  const patience = setTimeout(done, 3000);
  net.control.post('/machine/register', {
    Version: PortageControl.VERSION, NodeKey: 'nodekey:' + hex(net.publicKey), OldNodeKey: 'nodekey:' + '0'.repeat(64), NLKey: 'nlpub:' + '0'.repeat(64),
    Expiry: '1970-01-01T00:02:03Z', Hostinfo: net.info()
  }, () => { clearTimeout(patience); done(); });
}

async function unpack(parts, encoding) {
  const blob = new Blob(parts);
  return encoding === 'gzip' ? new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : blob.arrayBuffer();
}
class Call {
  constructor(message) { this.message = message; this.tries = 0; calls.set(message.id, this); this.start(); }
  start() {
    const { message } = this, { method = 'GET', path, headers = {}, body, stream } = message, server = message.server || home, parts = [];
    let answer = null;
    this.moved = false; this.exchange = null; this.timer = 0;
    if (!http || !server) return this.fail('no connection');
    const all = { Accept: '*/*', ...headers };
    if (!stream && !message.picture) all['Accept-Encoding'] = 'gzip';
    if (server.auth) all.Authorization = server.auth;
    this.exchange = http.request({ method, host: server.host, port: server.port, path: server.base + path, headers: all, body: body && new TextEncoder().encode(body) }, {
      head: a => { answer = a; this.moved = true; if (stream) tell('head', { id: message.id, status: a.status }); },
      data: bytes => {
        this.moved = true;
        const { length } = bytes;
        if (stream) { const own = bytes.slice(); tell('part', { id: message.id, bytes: own }, [own.buffer]); } else parts.push(bytes);
        this.exchange.consumed(length);
      },
      end: () => {
        this.over();
        if (stream) return tell('end', { id: message.id });
        unpack(parts, answer.headers['content-encoding']).then(
          bytes => tell('answer', { id: message.id, status: answer.status, kind: answer.headers['content-type'] || '', body: bytes }, [bytes]),
          () => tell('lost', { id: message.id }));
      },
      fail: () => this.again()
    });
  }
  again() {
    const { method = 'GET', stream } = this.message;
    if (!calls.has(this.message.id)) return;
    if (method !== 'GET' || stream && this.moved) return this.fail();
    this.timer = setTimeout(() => this.start(), Math.min(3000, 200 * 2 ** this.tries++));
  }
  restart() {
    const { method = 'GET', stream } = this.message, { exchange } = this;
    if (this.timer) { clearTimeout(this.timer); return this.start(); }
    if (method !== 'GET' || !exchange) return;
    this.moved = false;
    setTimeout(() => {
      if (this.moved || this.exchange !== exchange || exchange.over || !calls.has(this.message.id)) return;
      exchange.abort();
      if (stream) this.fail(); else this.start();
    }, GRACE);
  }
  over() { if (calls.delete(this.message.id) && this.message.picture) { loading--; nextPicture(); } }
  fail() { if (!calls.has(this.message.id)) return; this.over(); tell('lost', { id: this.message.id }); }
  abort() { clearTimeout(this.timer); if (this.exchange) this.exchange.abort(); this.over(); }
}
function nextPicture() { while (loading < PICTURES && pictures.length) { loading++; new Call(pictures.shift()); } }
function abort(id) {
  const at = pictures.findIndex(message => message.id === id);
  if (at >= 0) pictures.splice(at, 1);
  const call = calls.get(id);
  if (call) call.abort();
}

function openFilm({ id, path, kind }) {
  if (!http || !home) return tell('refused', { id, status: 0 });
  films.set(id, new Film(http, { host: home.host, port: home.port, path: home.base + path, headers: { Accept: '*/*', Authorization: home.auth } }, kind, {
    met: facts => tell('met', { id, ...facts }),
    refused: status => { films.delete(id); tell('refused', { id, status }); }
  }));
}
function read({ id, range, method }, port) {
  const film = films.get(id);
  if (film) film.read(port, range, method); else port.postMessage({ error: 'the film was closed' });
}

function nudge() {
  if (http) http.clear();
  for (const film of films.values()) film.nudge();
  for (const call of [...calls.values()]) call.restart();
}
function wake(away, moved) {
  if (!net) return;
  net.until = {}; net.late = {};
  for (const socket of [...sockets]) { if (moved || !socket.relays && away > 60000) socket.cut(); else socket.prove(); }
  if (net.control && net.control.closed) { clearTimeout(net.again); net.wait = 1000; net.join(); }
  if (moved && !net.options.relayURL) { net.homeTook = undefined; for (const id in net.regions) net.time(+id); }
  if (moved || away > GRACE) nudge();
}
function numbers() {
  const now = performance.now(), region = net && net.regions[net.home];
  while (heard.length && now - heard[0][0] > RATE) heard.shift();
  const relay = net && net.relays[net.home], up = !!(relay && relay.ready);
  const busy = calls.size || [...films.values()].some(film => film.runs.some(run => run.source && film.wanted(run)));
  if (busy) for (const socket of [...sockets]) if (socket.relays && now - Math.max(socket.last, socket.proved) > QUIET) { socket.proved = now; socket.prove(); }
  if (up !== linked) { linked = up; tell('link', { up }); }
  if (watching) tell('numbers', { relay: region ? region.RegionName || region.RegionCode : '', took: net && net.homeTook, mbits: heard.reduce((sum, [, size]) => sum + size, 0) * 8 / RATE / 1000 });
}
setInterval(numbers, 500);

self.onmessage = ({ data, ports }) => {
  if (data.type === 'join') { linked = null; join(data); }
  else if (data.type === 'server') { home = data.server; http && http.clear(); }
  else if (data.type === 'call') { if (data.picture) { pictures.push(data); nextPicture(); } else new Call(data); }
  else if (data.type === 'abort') abort(data.id);
  else if (data.type === 'film') openFilm(data);
  else if (data.type === 'close') { const film = films.get(data.id); films.delete(data.id); if (film) film.close(); }
  else if (data.type === 'read') read(data, ports[0]);
  else if (data.type === 'wake') wake(data.away, data.moved);
  else if (data.type === 'watch') watching = data.on;
  else if (data.type === 'signOut') signOut();
};
})();
