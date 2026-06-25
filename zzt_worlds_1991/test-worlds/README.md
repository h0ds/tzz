# Test Worlds

Hand-extracted `.ZZT` files from the Museum of ZZT 1991 collection, organized for parser and runtime testing.

| File | Description | Stats |
|------|-------------|-------|
| **SUPERG1.ZZT** | "Super Geek's Bumbling Adventure" (save game, mid-playthrough) | 17 boards, 177 scripts |
| **SMILEY.ZZT** | "Smiley Guy" by Al Payne — complex OOP with counter-tile objects | 29 boards, 743 scripts |

## To add more worlds

1. Visit [Museum of ZZT](https://museumofzzt.com) or the parent folder's manifest
2. Download and extract `.ZZT` files from any `.zip`
3. Drop them here
4. Run `npm test` to validate

## Testing

```bash
cd /home/greg/tzz
npm test     # Finds and tests all *.ZZT files recursively
```

Tests verify:
- Binary parser correctness
- OOP script extraction
- Engine initialization & tile-grid actors
- Full parity: passages, transporters, pushers, duplicators, darkness, etc.
