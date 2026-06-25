# References

Use these as source-of-truth references while building TZZ.

## Web stack references

- Vite official docs: https://vite.dev/
- Vite guide: https://vite.dev/guide/
- MDN IndexedDB API: https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API
- MDN FileReader: https://developer.mozilla.org/en-US/docs/Web/API/FileReader
- MDN Web Workers: https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers
- Vitest docs: https://vitest.dev/guide/
- Vitest browser mode: https://vitest.dev/guide/browser/

## ZZT references

- ZZT file format documentation: https://wiki.zzt.org/wiki/ZZT_file_format
- ZZT-OOP introduction: https://en.wikibooks.org/wiki/ZZT-OOP/Introduction
- Zeta, modern ZZT/Super ZZT player: https://zeta.asie.pl/
- Reconstruction of ZZT: https://github.com/asiekierka/reconstruction-of-zzt
- Reconstruction of Super ZZT: https://github.com/asiekierka/reconstruction-of-super-zzt

## Product inspiration

- ZZT: programmable tile-world creation.
- Mario Maker: frictionless make/play/share loop.
- Bitsy: tiny browser-based game creation.
- itch.io: lightweight creator pages, tags, jams, community browsing.

## Implementation warning

For byte-level `.ZZT` parsing, do not use this handoff as the final authority. Use the official/documented file format references and create parser tests against known files.
