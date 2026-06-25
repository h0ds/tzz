# Testing and Compatibility

TZZ has two test problems:

1. The modern editor/engine must not break.
2. Legacy `.ZZT` compatibility must improve without regressions.

## Testing stack

Use:

- Vitest for unit tests.
- Vitest browser mode or Playwright for browser-specific behavior later.
- Small fixture files for `.ZZT` import tests.
- Golden snapshots for board decoding.

## Unit tests

Test pure functions:

- grid indexing
- collision
- board transitions
- project validation
- parser utilities
- script parser
- TZZ Script interpreter
- `.ZZT` binary reader
- RLE board decoder

## Engine tests

Run the engine without React.

Example:

```ts
it('player picks up a key and opens a door', () => {
  const runtime = createRuntime(sampleProject);
  runtime.command({ type: 'move', dx: 1, dy: 0 });
  expect(runtime.getInventory().keys.red).toBe(1);
});
```

## Converter tests

For each fixture:

```text
input .ZZT
→ parse
→ map to TZZ
→ validate project
→ compare board snapshot
→ verify warnings
```

## Golden board snapshots

For decoded `.ZZT` boards, create simple text snapshots:

```text
############################################################
#@     !                                                   #
#                                                          #
############################################################
```

This makes visual regressions obvious.

## Compatibility test worlds

Create or collect tiny `.ZZT` worlds that test exactly one behavior each.

Suggested fixtures:

```text
empty_world.zzt
board_rle_basic.zzt
player_start.zzt
sign_text.zzt
key_door.zzt
board_exit.zzt
scroll_text.zzt
simple_object_say.zzt
object_touch_label.zzt
object_send_message.zzt
object_cycle_order.zzt
bullet_collision.zzt
passage_transition.zzt
fake_wall.zzt
breakable_wall.zzt
water_blocking.zzt
duplicator_basic.zzt
```

## Compatibility matrix

Track support in a markdown table:

```text
Feature                Visual Import    Runtime    Notes
Board tiles            Yes              Yes        Stable
Scroll text            Yes              Partial    Formatting pending
Objects                Yes              Partial    Script subset only
Duplicators            Yes              No         Later
```

## Import report tests

Tests should verify warnings are produced.

Example:

```ts
expect(report.unsupported).toContainEqual({
  kind: 'zzt-oop-command',
  command: '#BECOME'
});
```

## Fuzzing later

Once parser is stable, run fuzz tests against random bytes to ensure invalid files fail safely.

Rules:

- no infinite loops
- no UI freeze
- no unhandled exceptions
- no memory blowups

## Browser tests

Test:

- drag/drop import
- save to IndexedDB
- export file
- reload project
- playtest button
- keyboard movement

## Manual compatibility checklist

For each imported real-world `.ZZT` file:

```text
Does it parse?
Does board list match expected count?
Does title screen render?
Does first board look recognizable?
Can player move?
Can text be read?
Can board transitions work?
Does import report mention issues clearly?
```

## Definition of compatibility progress

Do not say “supports ZZT” without qualifiers.

Use:

```text
Visual import support
Partial playable support
High compatibility for common worlds
Experimental compatibility
```

## CI rule

CI should run:

```text
npm run typecheck
npm run test
npm run build
```

The build must produce static assets only.
