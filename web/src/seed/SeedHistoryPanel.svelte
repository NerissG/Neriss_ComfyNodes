<script lang="ts">
  import { onMount } from "svelte";
  import { on } from "svelte/events";
  import { formatAppError } from "@/errors";
  import { writeClipboardText } from "@/shared/clipboard";
  import { downloadBlob } from "@/shared/download";
  import { restoreFocus } from "@/ui/focus";
  import Icon from "@/ui/Icon.svelte";
  import type { SeedEntry } from "./state";
  import { seedHistory } from "./store";

  type Props = { anchor: HTMLElement; onuse: (seed: number) => void; onclose: () => void };
  let { anchor, onuse, onclose }: Props = $props();
  const width = 280;
  const gap = 14;
  const edge = 8;
  let panel: HTMLDivElement;
  let left = $state(0);
  let top = $state(0);
  let copied = $state<number | null>(null);
  let copyError = $state("");
  /** Entries removed by Clear, kept until the panel closes so it can be undone. */
  let cleared = $state<SeedEntry[]>([]);

  onMount(() => {
    seedHistory.reload();
    panel.showPopover();
    // Beside the node, so its seed stays visible while choosing another one.
    const bounds = (anchor.closest(".neriss-seed") ?? anchor).getBoundingClientRect();
    const right = bounds.right + gap;
    const before = Math.max(edge, bounds.left - gap - width);
    left = right + width <= window.innerWidth - edge ? right : before;
    top = Math.max(edge, Math.min(bounds.top, window.innerHeight - panel.offsetHeight - edge));
    panel.focus();

    const outside = (event: Event) =>
      event.target instanceof Node && !panel.contains(event.target) && !anchor.contains(event.target);
    const closeOutside = (event: Event) => {
      if (outside(event)) onclose();
    };
    // Zooming or panning the graph moves the node away from the panel.
    const cleanup = [
      on(document, "pointerdown", closeOutside, { capture: true }),
      on(document, "wheel", closeOutside, { capture: true, passive: true }),
      on(window, "resize", () => onclose()),
      on(panel, "keydown", keydown),
    ];
    return () => {
      for (const remove of cleanup) remove();
    };
  });

  /** Closing from the keyboard or by choosing a seed returns focus; `anchor` is gone once closed. */
  function dismiss() {
    restoreFocus(anchor);
    onclose();
  }
  function keydown(event: KeyboardEvent) {
    event.stopPropagation();
    if (event.key === "Escape") {
      event.preventDefault();
      dismiss();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const rows = Array.from(panel.querySelectorAll<HTMLButtonElement>("button.seed"));
      const index = rows.findIndex((row) => row.parentElement?.contains(document.activeElement));
      const next = event.key === "ArrowDown" ? index + 1 : index === -1 ? rows.length - 1 : index - 1;
      rows[Math.max(0, Math.min(rows.length - 1, next))]?.focus();
    }
  }
  function use(seed: number) {
    onuse(seed);
    dismiss();
  }
  async function copy(seed: number) {
    const result = await writeClipboardText(String(seed));
    copied = result.isOk() ? seed : null;
    copyError = result.isErr() ? formatAppError(result.error) : "";
  }
  function exportSeeds() {
    const text = $seedHistory.map((entry) => `${entry.seed}\n`).join("");
    downloadBlob(new Blob([text], { type: "text/plain;charset=utf-8" }), "seed-history.txt");
  }
  function clear() {
    cleared = $seedHistory;
    seedHistory.save([]);
  }
  function formatTime(at: number): string {
    const date = new Date(at);
    const today = date.toDateString() === new Date().toDateString();
    return new Intl.DateTimeFormat(
      undefined,
      today ? { timeStyle: "short" } : { month: "short", day: "numeric" },
    ).format(date);
  }
</script>

<div
  bind:this={panel}
  popover="manual"
  role="dialog"
  aria-label="Seed history"
  tabindex="-1"
  class="neriss-theme neriss-seed-history"
  style:left={`${left}px`}
  style:top={`${top}px`}
  style:width={`${width}px`}
>
  <header>
    <h2>Seed history</h2>
    <button
      type="button"
      class="icon-button"
      aria-label="Export history"
      title="Export as .txt"
      disabled={!$seedHistory.length}
      onclick={exportSeeds}
    >
      <Icon name="download" size={14} />
    </button>
    <button
      type="button"
      class="icon-button"
      aria-label="Clear history"
      title="Clear history"
      disabled={!$seedHistory.length}
      onclick={clear}
    >
      <Icon name="trash" size={14} />
    </button>
  </header>
  {#if copyError}<p class="copy-error danger" role="alert">{copyError}</p>{/if}
  {#if $seedHistory.length}
    <ul>
      {#each $seedHistory as entry (entry.seed)}
        <li>
          <button type="button" class="seed" title="Use this seed" onclick={() => use(entry.seed)}>
            <span class="digits">{entry.seed}</span><time datetime={new Date(entry.at).toISOString()}>
              {formatTime(entry.at)}
            </time>
          </button>
          <button
            type="button"
            class="icon-button"
            aria-label={`Copy ${entry.seed}`}
            title="Copy"
            onclick={() => copy(entry.seed)}
          >
            <Icon name={copied === entry.seed ? "check" : "copy"} size={14} />
          </button>
        </li>
      {/each}
    </ul>
  {:else if cleared.length}
    <div class="empty-state">
      History cleared.
      <button
        type="button"
        onclick={() => {
          seedHistory.save(cleared);
          cleared = [];
        }}
      >
        Undo
      </button>
    </div>
  {:else}<p class="empty-state">Seeds you run appear here.</p>{/if}
</div>

<style>
  .neriss-seed-history {
    position: fixed;
    inset: auto;
    flex-direction: column;
    max-height: min(360px, calc(100dvh - 16px));
    margin: 0;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--border-strong);
    border-radius: 8px;
    outline: none;
    background: var(--surface-1);
    pointer-events: auto;
  }
  .neriss-seed-history:popover-open {
    display: flex;
  }
  header {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    gap: 2px;
    padding: 4px 6px 4px 12px;
    border-bottom: 1px solid var(--border);
  }
  h2 {
    flex: 1;
    margin: 0;
    font-size: 12px;
    font-weight: 500;
  }
  ul {
    margin: 0;
    padding: 4px;
    overflow-y: auto;
    scrollbar-width: thin;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  button.seed {
    display: flex;
    flex: 1;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    min-width: 0;
    padding: 6px 8px;
    border: 0;
    background: transparent;
  }
  button.seed:hover,
  button.seed:focus-visible {
    background: var(--accent-bg);
    color: var(--accent);
  }
  button.seed:focus-visible {
    outline-offset: -2px;
  }
  .digits {
    font-family: ui-monospace, monospace;
    font-size: 13px;
  }
  time {
    color: var(--muted);
    font-size: 11px;
  }
  .copy-error {
    margin: 0;
    padding: 6px 12px 0;
    font-size: 11px;
  }
</style>
