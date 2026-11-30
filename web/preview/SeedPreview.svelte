<script lang="ts">
  import type { ComfyDomNode } from "@/comfy/types";
  import { createSeedWidget } from "@/seed/widget";

  const element = document.createElement("div");
  const node: ComfyDomNode = {
    id: "seed-preview",
    properties: {},
    addWidget: (_type, name, value) => ({ name, value }),
    addDOMWidget: (name, type, content, options) => {
      element.append(content);
      return {
        name,
        type,
        get value() {
          return options.getValue();
        },
        set value(value) {
          options.setValue(value);
        },
      };
    },
  };
  const { widget } = createSeedWidget(node, "seed");
  node.onAdded?.call(node);
  let prompt = $state("");

  // Mirrors the host's order: hooks run around building the prompt, which skips muted nodes.
  function queue(muted: boolean) {
    widget.beforeQueued?.();
    if (!muted) prompt = String(widget.serializeValue?.());
    widget.afterQueued?.();
  }
  function load() {
    widget.value = 42;
    node.properties = { seed_mode: "fixed" };
    node.onConfigure?.call(node);
  }
</script>

<section>
  <h2>Seed</h2>
  <div {@attach (host) => host.append(element)}></div>
</section>
<button type="button" onclick={() => queue(false)}>Queue seed</button>
<button type="button" onclick={() => queue(true)}>Queue muted seed</button>
<button type="button" onclick={load}>Load saved seed</button>
<button type="button" onclick={() => node.onRemoved?.call(node)}>Remove seed node</button>
<p>Queued seed: <span data-testid="seed-prompt">{prompt}</span></p>

<style>
  section {
    width: 270px;
    box-sizing: border-box;
    margin: 24px 0;
    padding: 6px;
    border-radius: 8px;
    background: #6b5432;
  }
  h2 {
    margin: 0 0 6px;
    font-size: 14px;
    font-weight: 400;
  }
</style>
