/**
 * ZZT 3.2 element collision and interaction tables.
 * Reference: ZZT.OOP / Reconstruction of ZZT element list.
 */
import {
  E_AMMO,
  E_BLINK_DOT,
  E_BOULDER,
  E_BREAKABLE,
  E_BEAR,
  E_BLINK,
  E_DOOR,
  E_DUPLICATOR,
  E_EDGE,
  E_EMPTY,
  E_FAKE,
  E_FOREST,
  E_GEM,
  E_HEALTH,
  E_INVISIBLE,
  E_KEY,
  E_LION,
  E_LIONESS,
  E_OBJECT,
  E_PASSAGE,
  E_PUSHER,
  E_RICOCHET,
  E_RUFFIAN,
  E_SCROLL,
  E_SHARK,
  E_SIGN,
  E_SLIME,
  E_SOLID,
  E_TIGER,
  E_TORCH,
  E_TRANSPORTER,
  E_WALL,
  E_WATER,
} from './elements';

/** Elements the player cannot walk into. */
const PLAYER_BLOCKED = new Set([
  E_EDGE,
  E_DOOR,
  E_DUPLICATOR,
  E_BOULDER,
  E_WALL,
  E_SOLID,
  E_INVISIBLE,
  E_BLINK,
  E_RICOCHET,
  E_BLINK_DOT,
  E_BEAR,
  E_RUFFIAN,
  E_OBJECT,
  E_SLIME,
  E_SHARK,
  E_LION,
  E_LIONESS,
  E_TIGER,
  E_BREAKABLE,
  E_SIGN,
  28, // spin gun
  29, // pusher
  33, // bullet
  34, // star
  35, // clockwise
  36, // counter
  45, // owl
  46, // python
  47, // centipede head
  48,
  49,
  53, // object
]);

/** Pick up by walking onto. */
const PICKUPS = new Set([E_AMMO, E_TORCH, E_GEM, E_KEY, E_HEALTH]);

/** Builtin AI on tick (spawn synthetic stat if only on tile grid). */
export const CREATURE_ELEMENTS = new Set([
  E_BEAR,
  E_RUFFIAN,
  E_SLIME,
  E_SHARK,
  E_LION,
  E_LIONESS,
  E_TIGER,
  28,
  29,
  33,
  34,
  35,
  36,
  45,
  46,
  47,
  48,
  49,
]);

/** Block movement but no creature AI needed. */
export const STATIC_BLOCKERS = new Set([
  E_RICOCHET,
  E_BLINK_DOT,
  E_BLINK,
  E_DUPLICATOR,
  E_INVISIBLE,
  E_OBJECT,
  E_SIGN,
  53,
]);

export function blocksPlayer(elementId: number): boolean {
  return PLAYER_BLOCKED.has(elementId);
}

export function isPickupElement(elementId: number): boolean {
  return PICKUPS.has(elementId);
}

export function isDoorElement(elementId: number): boolean {
  return elementId === E_DOOR;
}

export function isScrollElement(elementId: number): boolean {
  return elementId === E_SCROLL;
}

export function isPassageElement(elementId: number): boolean {
  return elementId === E_PASSAGE;
}

export function isWalkableTerrain(elementId: number): boolean {
  return elementId === E_EMPTY || elementId === E_FAKE || elementId === E_WATER || elementId === E_FOREST;
}

export function shouldSpawnTileActor(elementId: number): boolean {
  return CREATURE_ELEMENTS.has(elementId)
    || elementId === E_DUPLICATOR
    || elementId === E_PUSHER
    || elementId === E_TRANSPORTER;
}

export function isHuntingCreature(elementId: number): boolean {
  return elementId === E_LION || elementId === E_LIONESS || elementId === E_TIGER || elementId === E_BEAR || elementId === E_RUFFIAN;
}
