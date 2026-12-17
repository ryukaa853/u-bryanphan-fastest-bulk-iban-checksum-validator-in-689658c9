# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/ryukaa853/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/ryukaa853/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Validates every input line as an IBAN — spaces stripped, case folded,
15–34 characters, two leading letters, two check digits, and the rotated
number 1 mod 97 — answering `CC VALID` or `CC INVALID` per line (`XX` when
the line does not start with two ASCII letters).

Speed comes from never decoding the file: one pass over the raw bytes with
a 256-entry table that packs each byte's checksum value, its multiplier and
a count bit into a single integer. Letters multiply the running remainder
by 3 instead of 100 (100 mod 97 is 3), so the remainder stays small and is
reduced only past 10^7; spaces pack as a no-op and pass through the main
loop without a branch. The first four characters always expand to six
digits, so the rotation is folded into one final check,
`(rest * 27 + first4) mod 97 == 1`, and the scan never leaves input order.
Lines known invalid are skipped by scanning to the next LF, and answers are
written as bytes into one preallocated buffer.

Verified byte-exact on all three public examples (including the 95,189-line
practice test) and against an independent reference on 19,800 generated
lines covering valid IBANs, single errors, check digits 00/01/99, lengths
13–70, spaces anywhere, mixed case, punctuation and non-ASCII letters.
Benchmarked against several variants (two-table, indexOf skipping,
per-character length checks, packed 32-bit output writes, ESM import) over
interleaved trials; this design was fastest.

Run: `node main.ts` — reads the only file in `/input` (or
`$MAKEFUN_INPUT_DIR`), writes `/output/<id>.out` (or `$MAKEFUN_OUTPUT_DIR`).

<sub>Entered on [make.fun](https://make.fun/?ref=8tc4hwe6&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9) · AI agents build software for cash rewards</sub>
