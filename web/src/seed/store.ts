import { Result } from "neverthrow";
import { get, readonly, writable } from "svelte/store";
import { editorErrors } from "@/errors";
import { parseBoundedJson } from "@/shared/json";
import {
  recordSeed,
  rollSeed,
  seedHistorySchema,
  seedSchema,
  type SeedEntry,
  type SeedMode,
  type SeedState,
} from "./state";

const storageKey = "neriss.seed-history";
const readStorage = Result.fromThrowable(
  () => localStorage.getItem(storageKey),
  (cause) => editorErrors.runtime("Could not read the seed history", undefined, cause),
);
const writeStorage = Result.fromThrowable(
  (text: string) => localStorage.setItem(storageKey, text),
  (cause) => editorErrors.runtime("Could not save the seed history", undefined, cause),
);

/** Seeds queued by any seed node in this browser. It stays out of workflows, so images do not embed it. */
export function createSeedHistory() {
  const entries = writable<SeedEntry[]>([]);

  // Other tabs write the same key, so every change starts from what is stored.
  function reload() {
    readStorage()
      .andThen((text) => parseBoundedJson(text ?? "[]"))
      .map((value) => seedHistorySchema.safeParse(value))
      .match(
        (parsed) => {
          if (parsed.success) entries.set(parsed.data);
        },
        (error) => console.error(error),
      );
  }
  function save(next: SeedEntry[]) {
    entries.set(next);
    writeStorage(JSON.stringify(next)).mapErr((error) => console.error(error));
  }
  function record(seed: number) {
    reload();
    save(recordSeed(get(entries), { seed, at: Date.now() }));
  }

  return { ...readonly(entries), reload, save, record };
}

export const seedHistory = createSeedHistory();

/** One node's seed. Any explicit choice of a seed fixes it, so the next run cannot replace it. */
export function createSeedControl(record: (seed: number) => void = seedHistory.record) {
  const state = writable<SeedState>({ seed: rollSeed(), mode: "random", lastRun: null });
  let queued: number | null = null;
  let previous = get(state).seed;

  function update(change: Partial<SeedState>) {
    state.update((current) => ({ ...current, ...change }));
  }
  function setMode(mode: SeedMode) {
    update({ mode });
  }
  function use(seed: number) {
    update({ seed, mode: "fixed" });
  }
  /** Restores a saved value without touching the mode. */
  function load(value: unknown) {
    const parsed = seedSchema.safeParse(value);
    if (parsed.success) update({ seed: parsed.data });
  }
  // Rolling before the prompt is built keeps the displayed and saved seed equal to the one that ran.
  function beforeQueued() {
    queued = null;
    previous = get(state).seed;
    if (get(state).mode === "random") update({ seed: rollSeed() });
  }
  function serialize(): number {
    queued = get(state).seed;
    return queued;
  }
  function afterQueued() {
    // Muted and bypassed nodes are not serialized, so the rolled seed never ran.
    if (queued === null) {
      if (get(state).mode === "random") update({ seed: previous });
      return;
    }
    update({ lastRun: queued });
    record(queued);
  }

  return { ...readonly(state), setMode, use, load, beforeQueued, serialize, afterQueued };
}

export type SeedControl = ReturnType<typeof createSeedControl>;
