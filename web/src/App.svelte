<script lang="ts">
  import LayoutEditor from "@/layout/LayoutEditor.svelte";
  import LoraEditor from "@/lora/LoraEditor.svelte";
  import PresetEditor from "@/resolution/PresetEditor.svelte";
  import SeedHistoryPanel from "@/seed/SeedHistoryPanel.svelte";
  import { loraEditorNode, presetEditorOpen, seedHistoryRequest } from "@/views";
  import "@/ui/theme.css";
</script>

<LayoutEditor />
{#if $presetEditorOpen}
  <PresetEditor onclose={() => presetEditorOpen.set(false)} />
{/if}
{#if $loraEditorNode}
  {#key $loraEditorNode}
    <LoraEditor node={$loraEditorNode} onclose={() => loraEditorNode.set(null)} />
  {/key}
{/if}
{#if $seedHistoryRequest}
  {#key $seedHistoryRequest}
    <SeedHistoryPanel {...$seedHistoryRequest} onclose={() => seedHistoryRequest.set(null)} />
  {/key}
{/if}
