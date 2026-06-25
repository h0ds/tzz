import { z } from 'zod';

const terrainCellSchema = z.object({
  type: z.string(),
  glyph: z.string().optional(),
  fg: z.string().optional(),
  bg: z.string().optional(),
});

const scriptBlockSchema = z.object({
  language: z.enum(['tzz-script', 'zzt-oop']),
  source: z.string(),
});

const objectSchema = z.object({
  id: z.string(),
  type: z.string(),
  x: z.number().int().min(0),
  y: z.number().int().min(0),
  glyph: z.string(),
  fg: z.string(),
  bg: z.string().optional(),
  solid: z.boolean().optional(),
  pushable: z.boolean().optional(),
  script: scriptBlockSchema.optional(),
  properties: z.record(z.unknown()).optional(),
  compat: z.record(z.unknown()).optional(),
});

const boardSchema = z.object({
  id: z.string(),
  name: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  terrain: z.array(terrainCellSchema),
  objects: z.array(objectSchema),
  exits: z.record(z.string()).optional().default({}),
  metadata: z.record(z.unknown()).optional(),
});

export const tzzProjectSchema = z.object({
  format: z.literal('tzz-project'),
  version: z.number().int().positive(),
  title: z.string(),
  runtimeProfile: z.enum(['tzz-modern', 'zzt-3.2-compatible']),
  startBoardId: z.string(),
  boards: z.record(boardSchema),
  assets: z.object({
    palettes: z.record(z.unknown()).default({}),
    tilesets: z.record(z.unknown()).default({}),
    sounds: z.record(z.unknown()).default({}),
  }),
  metadata: z.object({
    author: z.string().default(''),
    description: z.string().default(''),
    createdAt: z.string(),
    updatedAt: z.string(),
    zztGlobals: z.unknown().optional(),
  }).passthrough(),
  import: z
    .object({
      sourceFormat: z.literal('zzt'),
      sourceFileName: z.string(),
      importedAt: z.string(),
      runtimeProfile: z.literal('zzt-3.2-compatible'),
    })
    .optional(),
});

export type TzzProjectInput = z.infer<typeof tzzProjectSchema>;

export function validateProject(data: unknown) {
  return tzzProjectSchema.safeParse(data);
}

export function serializeProject(project: TzzProjectInput): string {
  return JSON.stringify(project, null, 2);
}

export function parseProjectJson(text: string) {
  const parsed = JSON.parse(text) as unknown;
  return validateProject(parsed);
}

export function downloadProjectJson(project: TzzProjectInput, fileName?: string) {
  const blob = new Blob([serializeProject(project)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName ?? `${project.title.replace(/[^a-z0-9]/gi, '_') || 'world'}.tzz.json`;
  a.click();
  URL.revokeObjectURL(url);
}
