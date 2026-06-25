# ZZT Worlds — Organization & Testing

## Directory structure

```
zzt_worlds_1991/
├── test-worlds/              # ✓ Primary test imports (verified for CI)
│   ├── SUPERG1.ZZT           # 17 boards, 177 scripts, save game
│   ├── SMILEY.ZZT            # 29 boards, 743 scripts, complex OOP
│   └── README.md
├── files/                    # Legacy extracts (THECITY source)
│   ├── THECITY/
│   │   └── SUPERG1.ZZT       # (copy of test-worlds)
│   └── Smiley/
│       └── SMILEY.ZZT        # (copy of test-worlds)
├── *.zip / *.ZIP             # 27 source archives (original collection)
└── TESTING.md               # (this file)
```

## Running tests

```bash
npm test          # Auto-discovers *.ZZT files recursively from src/compat-zzt/
```

Test suites:
- `superg1.test.ts` — parser, import mapping, OOP command survey
- `smiley.test.ts` — complex OOP, counter-tile objects, engine smoke tests

**Result**: 26 tests passing, covering:
- Binary ZZT parser (both save and shareware formats)
- OOP script extraction & classification
- Engine initialization (tile actors, synthetic creatures)
- Full parity: passages, transporters, pushers, duplicators, darkness, bullets

## Adding more worlds

1. Extract `.ZZT` from any source archive
2. Copy to `test-worlds/`
3. Create a test file `src/compat-zzt/{worldname}.test.ts`
4. Run `npm test` to validate

**Recommendation**: Keep `test-worlds/` lean — only verified worlds that exercise different codepaths. Archive `.zip` files are reference only.

## What the archives contain

| Archive | Size | Notable worlds |
|---------|------|---|
| ZZT30R-disk.zip | 881K | Full registered ZZT v3.0 + docs |
| zzt31r-nov91.zip | 984K | Full registered ZZT v3.1 + worlds |
| zzt31sep.zip | 124K | ZZT v3.1 shareware |
| ZZT20.zip, ZZT30.zip, ZZT31.zip | 100–116K | Standalone executables |
| THECITY.ZIP | 16K | SUPERG1 + UNDERGROUND + SHROOM |
| Smiley.zip | 26K | SMILEY (29 boards) |
| ... others | 8–66K | Castle, Bratha, Gems, Looney, etc. |

All archives are preserved for reference. Tests use pre-extracted worlds from `test-worlds/`.
