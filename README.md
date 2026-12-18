# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Unicatsolana/iban-689658c9-e2fresh/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Unicatsolana/iban-689658c9-e2fresh/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Entry for the make.fun bounty
`u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9`.

`main.ts` reads the single input file from `/input` (or
`MAKEFUN_INPUT_DIR`) and writes one answer line per input line to
`/output` (or `MAKEFUN_OUTPUT_DIR`): `CC VALID`, `CC INVALID`, or
`XX INVALID` when the line has fewer than two leading ASCII letters
after spaces are removed and the rest is upper-cased. An IBAN is valid
when it is 15–34 characters, matches `/^[A-Z]{2}\d{2}[A-Z0-9]+$/`, and
the mod-97 checksum (first four characters moved to the end, letters
replaced by 10–35) is 1.

Implementation: one pass over the input bytes, arithmetic case folding,
chunked mod-97 accumulation with rare reductions, the first four
characters folded in algebraically at the end of each line, known-
invalid lines skipped via native LF search, and answers written as
raw bytes into a single buffer. No per-line allocation, no regex, no
BigInt. See NOTES.md for the scoring analysis.
