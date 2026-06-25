import type { RuntimeProfileId } from '@/format/types';

export type RuntimeProfile = {
  id: RuntimeProfileId;
  boardWidth: number | 'variable';
  boardHeight: number | 'variable';
  tickRate: number;
  objectOrder: 'modern' | 'zzt-stat-order';
  scriptLanguage: 'tzz-script' | 'zzt-oop';
  palette: 'tzz-default' | 'zzt-classic';
  compatibilityFlags: Record<string, boolean>;
};

export const TzzModernProfile: RuntimeProfile = {
  id: 'tzz-modern',
  boardWidth: 'variable',
  boardHeight: 'variable',
  tickRate: 10,
  objectOrder: 'modern',
  scriptLanguage: 'tzz-script',
  palette: 'tzz-default',
  compatibilityFlags: {},
};

export const Zzt32Profile: RuntimeProfile = {
  id: 'zzt-3.2-compatible',
  boardWidth: 60,
  boardHeight: 25,
  tickRate: 10,
  objectOrder: 'zzt-stat-order',
  scriptLanguage: 'zzt-oop',
  palette: 'zzt-classic',
  compatibilityFlags: {
    zztTextBoxes: true,
    zztInventory: true,
    zztBoardExits: true,
    zztObjectCycles: true,
    zztStatUnderTiles: true,
  },
};

export function getProfile(id: RuntimeProfileId): RuntimeProfile {
  return id === 'zzt-3.2-compatible' ? Zzt32Profile : TzzModernProfile;
}
