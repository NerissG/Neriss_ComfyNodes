import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { createServer } from "vite";
import { get } from "svelte/store";

const server = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom" });
after(() => server.close());
const { MAX_SEED, parseSeed, recordSeed, rollSeed, stepSeed } = await server.ssrLoadModule("/src/seed/state.ts");
const { fitNodeHeight } = await server.ssrLoadModule("/src/comfy/nodes.ts");
const { createSeedControl, createSeedHistory } = await server.ssrLoadModule("/src/seed/store.ts");

const storage = new Map();
beforeEach((context) => {
  storage.clear();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
  });
  context.after(() => {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  });
});

function queue(control, muted = false) {
  control.beforeQueued();
  const seed = muted ? null : control.serialize();
  control.afterQueued();
  return seed;
}

test("seed text must be a whole number the browser can represent", () => {
  assert.equal(parseSeed(" 42 ")._unsafeUnwrap(), 42);
  assert.equal(parseSeed(String(MAX_SEED))._unsafeUnwrap(), MAX_SEED);
  for (const text of ["", "-1", "1.5", "1e3", "seed", String(2n ** 53n)]) assert.equal(parseSeed(text).isErr(), true);
});

test("rolled and stepped seeds stay in range", () => {
  for (let index = 0; index < 100; index += 1) {
    const seed = rollSeed();
    assert.equal(Number.isSafeInteger(seed) && seed >= 0, true);
  }
  assert.equal(stepSeed(0, -1), 0);
  assert.equal(stepSeed(MAX_SEED, 1), MAX_SEED);
  assert.equal(stepSeed(10, -1), 9);
});

test("random mode shows and records the seed that was queued", () => {
  const recorded = [];
  const control = createSeedControl((seed) => recorded.push(seed));
  const runs = [queue(control), queue(control)];
  assert.notEqual(runs[0], runs[1]);
  assert.deepEqual(recorded, runs);
  assert.deepEqual(get(control), { seed: runs[1], mode: "random", lastRun: runs[1] });
  control.setMode("fixed");
  assert.equal(queue(control), runs[1]);
});

test("choosing a seed fixes it and remembers the last run", () => {
  const control = createSeedControl(() => undefined);
  const run = queue(control);
  control.use(7);
  assert.deepEqual(get(control), { seed: 7, mode: "fixed", lastRun: run });
  assert.equal(queue(control), 7);
});

test("a muted node keeps showing the seed of its last run", () => {
  const control = createSeedControl(() => undefined);
  const run = queue(control);
  queue(control, true);
  assert.deepEqual(get(control), { seed: run, mode: "random", lastRun: run });
});

test("muted nodes and failed prompts are not recorded", () => {
  const recorded = [];
  const control = createSeedControl((seed) => recorded.push(seed));
  queue(control, true);
  control.beforeQueued();
  control.serialize();
  queue(control, true);
  assert.deepEqual(recorded, []);
  assert.equal(get(control).lastRun, null);
});

test("saved values load without changing the mode, and invalid ones are ignored", () => {
  const control = createSeedControl(() => undefined);
  control.load(42);
  assert.deepEqual(get(control), { seed: 42, mode: "random", lastRun: null });
  for (const value of ["43", -1, 1.5, null]) control.load(value);
  assert.equal(get(control).seed, 42);
});

test("history keeps the newest entries and moves repeats to the top", () => {
  let history = [];
  for (let seed = 0; seed < 60; seed += 1) history = recordSeed(history, { seed, at: seed });
  assert.equal(history.length, 50);
  assert.equal(history[0].seed, 59);
  history = recordSeed(history, { seed: 30, at: 100 });
  assert.equal(history.length, 50);
  assert.deepEqual(history[0], { seed: 30, at: 100 });
});

test("history persists, includes other tabs and survives invalid stored data", () => {
  const first = createSeedHistory();
  const second = createSeedHistory();
  first.record(1);
  second.record(2);
  first.record(3);
  second.reload();
  assert.deepEqual(
    get(second).map((entry) => entry.seed),
    [3, 2, 1],
  );
  storage.set([...storage.keys()][0], '[{"seed":"bad"}]');
  const third = createSeedHistory();
  third.reload();
  assert.deepEqual(get(third), []);
});

test("the node loses extra height but keeps its width", () => {
  const node = { size: [400, 300], computeSize: () => [270, 160] };
  fitNodeHeight(node);
  assert.deepEqual(node.size, [400, 160]);
  const fitted = node.size;
  fitNodeHeight(node);
  assert.equal(node.size, fitted);
});
