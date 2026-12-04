# The World — Friday 4 December 2026

[![make.fun](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/calebakinjomo/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/calebakinjomo/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204)

Entry for the [make.fun bounty "Sum up 4 December's world news in one image"](https://make.fun/bounty/news-image-20261204) ($100 pot, top 50 share).

## What it is

`main.ts` (Node 22, standard library only, no network) procedurally draws a
newspaper front page — "THE WORLD, FRIDAY 4 DECEMBER 2026" — as a 1024×1024
PNG and writes it to `$MAKEFUN_OUTPUT_DIR/entry.png` (default `/output`).
The image is generated entirely by code at runtime: a small PNG encoder
(`node:zlib` + CRC32), an embedded 5×7 bitmap font, and hand-drawn panels,
rules and icons. Two runs produce byte-identical output.

## The day's news it sums up

Researched fresh on the morning of Friday 4 December 2026:

- **Lead — Warren Buffett dead at 96.** The "Oracle of Omaha" died on
  1 December; Berkshire Hathaway announced it, and tributes poured in
  through 4 December. He leaves a fortune of about $150bn, pledged to charity.
- **Boat capsize kills 224** off Mauritania, on the migrant route to Spain.
- **Kim meets Xi in Beijing** — Kim Jong Un's first state visit in 15 years.
- **Epstein bill to Trump** — the US Senate passed the Epstein-files
  disclosure bill unanimously; it heads to the President's desk.
- **Quake shakes LA** — a 4.0 earthquake off Manhattan Beach, days after
  Southern California floods.
- **India passes women's quota** — Parliament passes bills reserving 33% of
  seats for women.
- Ticker: strongest El Niño on record • UAE quits the Sudan peace group •
  Turkey quake 5.5 • Nepal declares 3,915 flood dead • F1 finale in Abu Dhabi.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Verified: two runs write byte-identical 1024×1024 PNGs (20,018 bytes, under
the 1 MiB limit), and the rendered page was visually checked — every headline
is legible, with no overlapping or garbled text.

## License

MIT — see [LICENSE](LICENSE).
