import { expect, type Page } from "@playwright/test";
import { test } from "./fixtures";

const seedInput = (page: Page) => page.getByRole("textbox", { name: "Seed", exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const queued = (page: Page) => page.getByTestId("seed-prompt");
const history = (page: Page) => page.getByRole("dialog", { name: "Seed history", exact: true });

async function queue(page: Page): Promise<string> {
  await button(page, "Queue seed").click();
  const seed = (await queued(page).textContent()) ?? "";
  await expect(seedInput(page)).toHaveValue(seed);
  return seed;
}

test.beforeEach(async ({ page }) => {
  await page.route("**/neriss_comfynodes/resolution/presets", (route) =>
    route.fulfill({ json: { presets: [{ name: "Square", x: 1, y: 1 }] } }),
  );
  await page.goto("/preview/index.html?seed=1");
});

test("random runs show the queued seed and fixing keeps it", async ({ page }, testInfo) => {
  const first = await queue(page);
  const second = await queue(page);
  expect(second).not.toBe(first);
  await expect(button(page, "Random")).toHaveAttribute("aria-pressed", "true");
  await page.locator("main section").screenshot({ path: testInfo.outputPath("seed-random.png") });
  await button(page, "Fixed").click();
  expect(await queue(page)).toBe(second);
});

test("typing, stepping and rolling fix the seed, and the last run can be restored", async ({ page }, testInfo) => {
  const run = await queue(page);
  await seedInput(page).fill("41");
  await expect(button(page, "Fixed")).toHaveAttribute("aria-pressed", "true");
  await seedInput(page).press("ArrowUp");
  await expect(seedInput(page)).toHaveValue("42");
  await seedInput(page).press("Shift+ArrowUp");
  await expect(seedInput(page)).toHaveValue("52");
  await button(page, "Decrease seed").click();
  await expect(seedInput(page)).toHaveValue("51");
  await page.locator("main section").screenshot({ path: testInfo.outputPath("seed-last-run.png") });
  await button(page, `Last run ${run}`).click();
  await expect(seedInput(page)).toHaveValue(run);

  await button(page, "Random").click();
  await button(page, "New fixed seed").click();
  await expect(button(page, "Fixed")).toHaveAttribute("aria-pressed", "true");
  await expect(seedInput(page)).not.toHaveValue(run);
});

test("the tools fit the default node width and say what they do", async ({ page }) => {
  await expect(button(page, "New fixed seed")).toHaveText("New");
  const editor = page.locator(".neriss-seed");
  for (const part of [editor, editor.getByRole("group", { name: "Seed mode", exact: true })])
    expect(await part.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
});

test("invalid text is flagged, never queued and reverts when leaving the field", async ({ page }) => {
  await seedInput(page).fill("12");
  await seedInput(page).fill("12x");
  await expect(seedInput(page)).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("status")).toContainText("Whole number");
  await seedInput(page).press("Escape");
  await expect(seedInput(page)).toHaveValue("12");
  await expect(seedInput(page)).not.toBeFocused();
  expect(await queue(page)).toBe("12");
});

test("history picks, copies, exports, clears and restores seeds", async ({ page }, testInfo) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  const seeds = [await queue(page), await queue(page), await queue(page)];
  await button(page, "Queue muted seed").click();
  await button(page, "Seed history").click();
  await expect(history(page).getByRole("listitem")).toHaveCount(3);
  await page.screenshot({ path: testInfo.outputPath("seed-history.png") });
  await history(page)
    .getByRole("button", { name: `Copy ${seeds[1]}`, exact: true })
    .click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(seeds[1]);

  const download = page.waitForEvent("download");
  await button(page, "Export history").click();
  expect((await download).suggestedFilename()).toBe("seed-history.txt");

  await button(page, "Clear history").click();
  await expect(history(page)).toContainText("History cleared.");
  await button(page, "Undo").click();
  await expect(history(page).getByRole("listitem")).toHaveCount(3);

  await history(page).press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(history(page)).toHaveCount(0);
  await expect(seedInput(page)).toHaveValue(seeds[0] ?? "");
  await expect(button(page, "Fixed")).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "Seed history")).toBeFocused();

  await page.reload();
  await button(page, "Seed history").click();
  await expect(history(page).getByRole("listitem")).toHaveCount(3);
});

test("history closes from its button, outside, Escape and when its node is removed", async ({ page }) => {
  const toggle = button(page, "Seed history");
  await toggle.click();
  await expect(history(page)).toContainText("Seeds you run appear here.");
  await toggle.click();
  await expect(history(page)).toHaveCount(0);
  await toggle.click();
  await page.getByRole("heading", { name: "Layout editor preview" }).click();
  await expect(history(page)).toHaveCount(0);
  await toggle.click();
  await page.keyboard.press("Escape");
  await expect(history(page)).toHaveCount(0);
  await expect(toggle).toBeFocused();
  await toggle.click();
  await button(page, "Remove seed node").dispatchEvent("click");
  await expect(history(page)).toHaveCount(0);
  await expect(seedInput(page)).toHaveCount(0);
});

test("saved workflows restore the seed and mode", async ({ page }) => {
  await button(page, "Load saved seed").click();
  await expect(seedInput(page)).toHaveValue("42");
  await expect(button(page, "Fixed")).toHaveAttribute("aria-pressed", "true");
  expect(await queue(page)).toBe("42");
});

test("wheel and middle button gestures over the node reach the graph canvas", async ({ page }) => {
  await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.id = "graph-canvas";
    canvas.dataset.events = "";
    for (const type of ["wheel", "pointerdown"])
      canvas.addEventListener(type, () => (canvas.dataset.events += `${type} `));
    document.body.append(canvas);
  });
  await seedInput(page).hover();
  await page.mouse.wheel(0, 100);
  await page.mouse.down({ button: "middle" });
  await page.mouse.up({ button: "middle" });
  await expect(page.locator("#graph-canvas")).toHaveAttribute("data-events", "wheel pointerdown ");
});
