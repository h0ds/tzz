# Accessibility and Input

TZZ should be easy to play and create in the browser. Accessibility should be part of the MVP, not a later guilt patch.

## Play input

Support keyboard first:

```text
Arrow keys / WASD  Move
Space / Enter      Interact/confirm
Escape             Menu/cancel
Shift/Control      Shoot or secondary action later
```

Add remapping later.

## Editor input

Support mouse and keyboard first:

```text
Left click         Paint/place/select
Right click        Eyedropper or erase
Middle/space drag  Pan
Wheel              Zoom
Ctrl+Z             Undo
Ctrl+S             Save locally
P                  Playtest
```

## Touch support

Do not make full mobile editor MVP. But play mode should be touch-friendly sooner.

Touch play controls:

- on-screen d-pad
- interact button
- menu button

Touch editor later:

- tap to paint
- drag to paint
- long press inspector
- larger tool buttons

## Controller support later

Gamepad support can be added after keyboard play is good.

## Visual readability

Support:

- scalable canvas
- high-contrast palette
- disable blinking
- larger UI font option
- readable text boxes
- reduced motion option

## Color

Classic ZZT color is part of the appeal, but do not rely on color alone.

Doors/keys should have glyphs/icons as well as colors.

## Text boxes

Text boxes should:

- be keyboard navigable
- support fast advance
- support readable font scaling
- not animate too slowly by default

## Screen readers

The canvas itself is not naturally screen-reader friendly.

Provide basic ARIA labels for UI controls and a text log for game messages.

Example:

```text
Recent messages
- You picked up a red key.
- The door opened.
```

## Reduced friction

Avoid modal overload. Use clear top-level actions:

```text
Play
Edit
Save
Import
Export
```

## Import accessibility

Support both:

- drag/drop file
- normal file picker button

Do not require drag/drop only.
