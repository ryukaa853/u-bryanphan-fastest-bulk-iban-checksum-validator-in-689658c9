const { readFileSync, readdirSync, writeFileSync } = process.getBuiltinModule('node:fs');

// Bulk IBAN checksum validator.
//
// One pass over the raw input bytes; the file is never decoded to a string.
// A 256-entry table packs everything the scan needs about a byte into one
// integer: the checksum value in the low 6 bits (digits 0-9, letters
// 10-35), the multiplier that value needs in the next bits, and a count
// bit. A digit appends one decimal digit (x10) and a letter appends two
// (x100), but 100 mod 97 is 3, so letters multiply the running remainder
// by 3 instead. The remainder therefore grows slowly and is reduced
// mod 97 only when it passes 10^7, which keeps every intermediate inside
// the small-integer range. A space is packed as value 0, multiplier 1 and
// count 0, so it passes through the main loop as a no-op; any other byte
// that is not a letter or digit packs to -1.
//
// The first four characters move to the end of the number. They always
// expand to six digits (letter letter digit digit), so with A the value
// of those four and B the value of the rest, the rotated number is
// B * 10^6 + A and 10^6 mod 97 is 27: the line is valid exactly when
// (B * 27 + A) mod 97 is 1. That lets the scan stay in input order.
//
// As soon as a line is known invalid (bad leading letters, a letter in
// the check digits, a stray character, more than 34 characters) the rest
// of it is skipped by scanning to the next LF. The length limit is only
// checked where the remainder is reduced, which happens at least every
// fifteen characters, so an over-long line is still cut short.

function main() {
  const CODE = new Int16Array(256).fill(-1);
  CODE[32] = 64; // space: value 0, multiplier 1, count 0
  for (let d = 0; d < 10; d++) CODE[48 + d] = d | 640 | 2048;
  for (let c = 0; c < 26; c++) {
    CODE[65 + c] = (10 + c) | 192 | 2048;
    CODE[97 + c] = (10 + c) | 192 | 2048;
  }

  const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  let name = '';
  for (const f of readdirSync(inDir)) {
    if (f.endsWith('.in')) { name = f; break; }
    if (!name) name = f;
  }
  const buf = readFileSync(inDir + '/' + name);
  const n = buf.length;

  let out = Buffer.allocUnsafe(n + 1024);
  let o = 0;
  let i = 0;

  while (i < n) {
    if (o + 11 > out.length) {
      const bigger = Buffer.allocUnsafe(out.length * 2 + 1024);
      out.copy(bigger, 0, 0, o);
      out = bigger;
    }

    let cc0 = 88; // 'X'
    let cc1 = 88;
    let valid = false;

    proc: {
      // First stripped character: must be a letter, else XX INVALID.
      let b;
      do { b = buf[i++]; } while (b === 32);
      let v = CODE[b] & 63;
      if (v < 10 || v > 35) {
        if (b !== 10) while (buf[i++] !== 10) {}
        break proc;
      }
      const first = b & 95;
      let a = v;

      // Second stripped character: also a letter, completing the code.
      do { b = buf[i++]; } while (b === 32);
      v = CODE[b] & 63;
      if (v < 10 || v > 35) {
        if (b !== 10) while (buf[i++] !== 10) {}
        break proc;
      }
      cc0 = first;
      cc1 = b & 95;
      a = a * 100 + v;

      // Check digits: two digits.
      do { b = buf[i++]; } while (b === 32);
      v = CODE[b] & 63;
      if (v > 9) {
        if (b !== 10) while (buf[i++] !== 10) {}
        break proc;
      }
      a = a * 10 + v;

      do { b = buf[i++]; } while (b === 32);
      v = CODE[b] & 63;
      if (v > 9) {
        if (b !== 10) while (buf[i++] !== 10) {}
        break proc;
      }
      a = a * 10 + v;

      // Rest of the line: letters and digits, 11 to 30 of them.
      let rem = 0;
      let cnt = 0;
      for (;;) {
        b = buf[i++];
        v = CODE[b];
        if (v >= 0) {
          rem = rem * ((v >> 6) & 15) + (v & 63);
          cnt += v >> 11;
          if (rem <= 10000000) continue;
          rem %= 97;
          if (cnt <= 30) continue;
          while (buf[i++] !== 10) {}
          break proc;
        }
        if (b === 10) break;
        while (buf[i++] !== 10) {}
        break proc;
      }

      valid = cnt >= 11 && cnt <= 30 && (rem * 27 + a) % 97 === 1;
    }

    out[o] = cc0; out[o + 1] = cc1; out[o + 2] = 32;
    if (valid) {
      out[o + 3] = 86; out[o + 4] = 65; out[o + 5] = 76; out[o + 6] = 73;
      out[o + 7] = 68; out[o + 8] = 10;
      o += 9;
    } else {
      out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65;
      out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10;
      o += 11;
    }
  }

  const outName = name.endsWith('.in') ? name.slice(0, -3) + '.out' : name + '.out';
  writeFileSync(outDir + '/' + outName, out.subarray(0, o));
}

main();
