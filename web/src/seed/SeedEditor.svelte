<script lang="ts">
  import { onDestroy } from "svelte";
  import { formatAppError } from "@/errors";
  import { writeClipboardText } from "@/shared/clipboard";
  import Icon from "@/ui/Icon.svelte";
  import ToggleGroup from "@/ui/ToggleGroup.svelte";
  import { seedHistoryRequest, toggleSeedHistory } from "@/views";
  import { MAX_SEED, parseSeed, rollSeed, stepSeed, type SeedMode } from "./state";
  import type { SeedControl } from "./store";

  let { control }: { control: SeedControl } = $props();
  const modes: { id: SeedMode; label: string; title: string }[] = [
    { id: "random", label: "Random", title: "Roll a new seed on every run" },
    { id: "fixed", label: "Fixed", title: "Keep this seed on every run" },
  ];
  let historyButton = $state<HTMLButtonElement | undefined>();
  // Text being typed; any other change to the seed replaces it.
  let draft = $derived(String($control.seed));
  const invalid = $derived(parseSeed(draft).isErr());
  const restorable = $derived($control.lastRun !== null && $control.lastRun !== $control.seed);
  const historyOpen = $derived($seedHistoryRequest !== null && $seedHistoryRequest.anchor === historyButton);
  let copy = $state<"idle" | "done" | "failed">("idle");
  let copyTimer: ReturnType<typeof setTimeout> | undefined;

  onDestroy(() => {
    clearTimeout(copyTimer);
    if (historyOpen) seedHistoryRequest.set(null);
  });

  // Valid text applies while typing, so queueing from the keyboard never runs the previous seed.
  function type(text: string) {
    parseSeed(text).map(control.use);
    draft = text;
  }
  function step(amount: number) {
    control.use(stepSeed($control.seed, amount));
  }
  function keydown(event: KeyboardEvent & { currentTarget: HTMLInputElement }) {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      step((event.key === "ArrowUp" ? 1 : -1) * (event.shiftKey ? 10 : 1));
    } else if (event.key === "Escape" || (event.key === "Enter" && !event.ctrlKey && !event.metaKey)) {
      // Leaving the field must not also trigger the graph's Escape binding.
      event.stopPropagation();
      event.currentTarget.blur();
    }
  }
  async function copySeed() {
    const result = await writeClipboardText(String($control.seed));
    if (result.isErr()) console.error(formatAppError(result.error));
    copy = result.isOk() ? "done" : "failed";
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (copy = "idle"), 1500);
  }
</script>

<div class="neriss-theme neriss-seed">
  <div class="neriss-seed-field" class:invalid>
    <button
      type="button"
      class="icon-button"
      aria-label="Decrease seed"
      title="−1"
      disabled={$control.seed <= 0}
      onclick={() => step(-1)}
    >
      <Icon name="minus" size={14} />
    </button><input
      type="text"
      inputmode="numeric"
      autocomplete="off"
      spellcheck="false"
      aria-label="Seed"
      aria-invalid={invalid}
      value={draft}
      oninput={(event) => type(event.currentTarget.value)}
      onblur={() => (draft = String($control.seed))}
      onkeydown={keydown}
    /><button
      type="button"
      class="icon-button"
      aria-label="Increase seed"
      title="+1"
      disabled={$control.seed >= MAX_SEED}
      onclick={() => step(1)}
    >
      <Icon name="plus" size={14} />
    </button>
  </div>
  <div class="neriss-seed-tools">
    <ToggleGroup label="Seed mode" items={modes} value={$control.mode} fill onselect={control.setMode} />
    <button
      type="button"
      class="neriss-seed-new with-icon"
      aria-label="New fixed seed"
      title="Roll a new seed and keep it"
      onclick={() => control.use(rollSeed())}
    >
      <Icon name="dice" size={14} />New
    </button>
    <button type="button" class="icon-button" aria-label="Copy seed" title="Copy seed" onclick={copySeed}>
      <Icon name={copy === "done" ? "check" : "copy"} />
    </button>
    <button
      bind:this={historyButton}
      type="button"
      class="icon-button"
      aria-label="Seed history"
      title="Seed history"
      aria-haspopup="dialog"
      aria-expanded={historyOpen}
      onclick={(event) => toggleSeedHistory({ anchor: event.currentTarget, onuse: control.use })}
    >
      <Icon name="history" />
    </button>
  </div>
  <div class="neriss-seed-status" role="status">
    {#if invalid}<span class="danger">Whole number up to {MAX_SEED}</span>
    {:else if copy === "done"}Copied
    {:else if copy === "failed"}<span class="danger">Could not copy</span>
    {:else if restorable && $control.lastRun !== null}
      {@const lastRun = $control.lastRun}
      <button type="button" class="quiet" title="Use the seed of the last run" onclick={() => control.use(lastRun)}>
        <Icon name="reset" size={11} />Last run <span class="digits">{lastRun}</span>
      </button>
    {:else if $control.mode === "random"}New seed on every run
    {:else}Same seed on every run{/if}
  </div>
</div>

<style>
  .neriss-seed {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    width: 100%;
    padding: 8px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface-1);
  }
  .neriss-seed-field {
    display: flex;
    align-items: center;
    height: 34px;
    padding: 0 2px;
    border: 1px solid var(--border-strong);
    border-radius: 6px;
    background: var(--field);
  }
  .neriss-seed-field:focus-within {
    border-color: var(--accent-line);
  }
  .neriss-seed-field.invalid {
    border-color: var(--danger);
  }
  .neriss-seed-field input {
    flex: 1;
    width: 0;
    height: 32px;
    padding: 0;
    border: 0;
    outline: none;
    background: transparent;
    box-shadow: none;
    text-align: center;
    font-family: ui-monospace, monospace;
    font-size: 15px;
  }
  .neriss-seed-tools {
    display: flex;
    align-items: center;
    gap: 2px;
    height: 28px;
  }
  .neriss-seed-tools > :global(.toggle-group) {
    flex: 1;
    margin-right: 4px;
    border-radius: 6px;
    background: var(--field);
  }
  .neriss-seed-tools > :global(.toggle-group button) {
    height: 28px;
    padding: 0 6px;
  }
  .neriss-seed-new {
    height: 28px;
    margin-right: 2px;
    padding: 0 8px;
  }
  .neriss-seed-tools .icon-button[aria-expanded="true"] {
    color: var(--accent);
    background: var(--accent-bg);
  }
  .neriss-seed-status {
    height: 16px;
    overflow: hidden;
    color: var(--muted);
    font-size: 11px;
    line-height: 16px;
    text-align: center;
    white-space: nowrap;
  }
  .neriss-seed-status button {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 16px;
    padding: 0 4px;
    border: 0;
    color: var(--text-2);
    font-size: 11px;
    line-height: 16px;
  }
  .neriss-seed-status button:hover {
    color: var(--accent);
  }
  .digits {
    font-family: ui-monospace, monospace;
  }
</style>
