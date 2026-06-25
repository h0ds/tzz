# Scripting Systems

TZZ needs two scripting systems:

1. Legacy ZZT-OOP for imported `.ZZT` worlds.
2. Modern TZZ Script for new browser-created worlds.

Do not force modern creators to learn ZZT-OOP.

## Legacy ZZT-OOP

Used for:

- imported `.ZZT` objects
- compatibility runtime
- preservation/debugging

Example:

```text
@guard
#end
:touch
#say You shall not pass!
#end
```

The legacy interpreter should preserve original source text and run under the `zzt-3.2-compatible` profile.

## Modern TZZ Script

Used for:

- new TZZ worlds
- friendly object behavior
- scriptable editor objects

Suggested syntax:

```text
on touch:
  say "You shall not pass!"
```

Door example:

```text
on touch:
  if player has key.red:
    take key.red 1
    open
  else:
    say "Needs a red key."
```

Enemy example:

```text
on tick:
  if canSee player:
    move toward player
  else:
    wander
```

Button example:

```text
on touch:
  toggle group.blue_walls
  say "Something moved nearby."
```

## Design goals for TZZ Script

- readable
- tiny
- deterministic
- safe
- sandboxed
- no arbitrary JavaScript
- friendly errors
- can be serialized in project files

## Initial events

```text
on create
on tick
on touch
on use
on shot
on enter
on leave
on message <name>
```

## Initial commands

```text
say "text"
move north|south|east|west
move toward player
wander
open
close
give item amount
take item amount
set flag.name
clear flag.name
if condition:
change tileA to tileB
send message to target
play sound.name
win
lose
```

## Conditions

```text
player has key.red
flag.name is set
canSee player
random chance 25%
inventory.gems >= 5
```

## Parser approach

Do not overbuild.

For MVP:

- parse line by line
- indentation-based blocks
- small AST
- simple diagnostics

Example AST:

```ts
export type ScriptNode =
  | { type: 'event'; name: string; body: ScriptNode[] }
  | { type: 'command'; name: string; args: string[] }
  | { type: 'if'; condition: ConditionNode; then: ScriptNode[]; else?: ScriptNode[] };
```

## Runtime sandbox

The script interpreter receives a narrow API:

```ts
export interface ScriptContext {
  self: ObjectRef;
  board: BoardApi;
  player: PlayerApi;
  world: WorldApi;
  random: RandomSource;
  emit(event: RuntimeEvent): void;
}
```

No DOM access. No network. No `eval`.

## Conversion from ZZT-OOP

Later, add a helper:

```text
Convert to TZZ Script
```

This should be optional and report lossy conversions.

Example:

```text
ZZT-OOP #say Hello
→ TZZ Script say "Hello"
```

But some behavior will not convert cleanly. Keep original code preserved.

## Visual scripting?

Do not build visual scripting early.

First, build:

- object templates
- simple property-driven objects
- text scripting for advanced users

That gives accessibility without creating a huge visual programming system.
