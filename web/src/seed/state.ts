import { err, ok, type Result } from "neverthrow";
import { z } from "zod";
import { editorErrors, type AppError } from "@/errors";

/** Seeds above this cannot be represented exactly in the browser. */
export const MAX_SEED = Number.MAX_SAFE_INTEGER;
const historyLimit = 50;

export const seedSchema = z.number().nonnegative().refine(Number.isInteger);
export const seedModeSchema = z.enum(["random", "fixed"]);
export const seedHistorySchema = z.array(z.object({ seed: seedSchema, at: z.number() }));

export type SeedMode = z.infer<typeof seedModeSchema>;
export type SeedEntry = z.infer<typeof seedHistorySchema>[number];

export type SeedState = {
  seed: number;
  mode: SeedMode;
  /** The seed of the latest queued prompt, unknown until the node runs in this session. */
  lastRun: number | null;
};

export function rollSeed(): number {
  return Math.floor(Math.random() * (MAX_SEED + 1));
}

export function parseSeed(text: string): Result<number, AppError> {
  const trimmed = text.trim();
  const seed = Number(trimmed);
  return /^\d+$/.test(trimmed) && seed <= MAX_SEED
    ? ok(seed)
    : err(editorErrors.runtime(`Enter a whole number up to ${MAX_SEED}`));
}

export function stepSeed(seed: number, amount: number): number {
  return Math.max(0, Math.min(MAX_SEED, seed + amount));
}

/** Newest first; running a seed again moves it back to the top. */
export function recordSeed(history: SeedEntry[], entry: SeedEntry): SeedEntry[] {
  return [entry, ...history.filter((item) => item.seed !== entry.seed)].slice(0, historyLimit);
}
