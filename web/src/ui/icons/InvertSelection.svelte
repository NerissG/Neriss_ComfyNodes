<script lang="ts">
  import type { GlyphProps } from "../Icon.svelte";

  let { size, strokeWidth, class: className, "aria-hidden": hidden }: GlyphProps = $props();
</script>

<svg
  class={className}
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={strokeWidth}
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden={hidden}
>
  <rect x="4" y="4" width="16" height="16" rx="2" />
  <path d="M20 4 4 20M7 10l2 2 3.5-4" />
</svg>
