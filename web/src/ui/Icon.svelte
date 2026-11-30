<script lang="ts" module>
  import type { Component } from "svelte";
  import ArrowDown from "@lucide/svelte/icons/arrow-down";
  import ArrowLeftRight from "@lucide/svelte/icons/arrow-left-right";
  import ArrowUp from "@lucide/svelte/icons/arrow-up";
  import ArrowUpDown from "@lucide/svelte/icons/arrow-up-down";
  import Check from "@lucide/svelte/icons/check";
  import CircleDot from "@lucide/svelte/icons/circle-dot";
  import Clipboard from "@lucide/svelte/icons/clipboard";
  import ClipboardPaste from "@lucide/svelte/icons/clipboard-paste";
  import Copy from "@lucide/svelte/icons/copy";
  import CornerDownRight from "@lucide/svelte/icons/corner-down-right";
  import Dice5 from "@lucide/svelte/icons/dice-5";
  import Download from "@lucide/svelte/icons/download";
  import Ellipsis from "@lucide/svelte/icons/ellipsis";
  import Eye from "@lucide/svelte/icons/eye";
  import EyeOff from "@lucide/svelte/icons/eye-off";
  import FileText from "@lucide/svelte/icons/file-text";
  import Keyboard from "@lucide/svelte/icons/keyboard";
  import LayoutPanelLeft from "@lucide/svelte/icons/layout-panel-left";
  import Lock from "@lucide/svelte/icons/lock";
  import LockOpen from "@lucide/svelte/icons/lock-open";
  import Maximize from "@lucide/svelte/icons/maximize";
  import Maximize2 from "@lucide/svelte/icons/maximize-2";
  import Minimize2 from "@lucide/svelte/icons/minimize-2";
  import Minus from "@lucide/svelte/icons/minus";
  import MousePointer2 from "@lucide/svelte/icons/mouse-pointer-2";
  import Move from "@lucide/svelte/icons/move";
  import Palette from "@lucide/svelte/icons/palette";
  import PanelRight from "@lucide/svelte/icons/panel-right";
  import Pencil from "@lucide/svelte/icons/pencil";
  import Pipette from "@lucide/svelte/icons/pipette";
  import Plus from "@lucide/svelte/icons/plus";
  import Redo2 from "@lucide/svelte/icons/redo-2";
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import RotateCcwClock from "@lucide/svelte/icons/rotate-ccw-clock";
  import Search from "@lucide/svelte/icons/search";
  import SlidersHorizontal from "@lucide/svelte/icons/sliders-horizontal";
  import SquareDashedPlus from "@lucide/svelte/icons/square-dashed-plus";
  import SquarePlus from "@lucide/svelte/icons/square-plus";
  import Star from "@lucide/svelte/icons/star";
  import Trash from "@lucide/svelte/icons/trash";
  import Type from "@lucide/svelte/icons/type";
  import Undo2 from "@lucide/svelte/icons/undo-2";
  import Upload from "@lucide/svelte/icons/upload";
  import UserRound from "@lucide/svelte/icons/user-round";
  import X from "@lucide/svelte/icons/x";
  import ZoomIn from "@lucide/svelte/icons/zoom-in";
  import InvertSelection from "./icons/InvertSelection.svelte";

  export type GlyphProps = { size: number; strokeWidth: number; class: string; "aria-hidden": "true" };

  function defineIcons<Name extends string>(glyphs: Record<Name, Component<GlyphProps>>) {
    return glyphs;
  }

  // Names say what an icon is for here. Draw one in `icons/` only when Lucide has no equivalent.
  const icons = defineIcons({
    "add-child": CornerDownRight,
    "arrow-down": ArrowDown,
    "arrow-up": ArrowUp,
    character: UserRound,
    check: Check,
    clipboard: Clipboard,
    close: X,
    collapse: Minimize2,
    copy: Copy,
    dice: Dice5,
    download: Download,
    "draw-box": SquareDashedPlus,
    expand: Maximize2,
    eyedropper: Pipette,
    file: FileText,
    fit: Maximize,
    focus: CircleDot,
    hide: EyeOff,
    history: RotateCcwClock,
    "invert-selection": InvertSelection,
    keyboard: Keyboard,
    layout: LayoutPanelLeft,
    lock: Lock,
    minus: Minus,
    more: Ellipsis,
    object: SquarePlus,
    palette: Palette,
    pan: Move,
    panel: PanelRight,
    paste: ClipboardPaste,
    pencil: Pencil,
    plus: Plus,
    pointer: MousePointer2,
    redo: Redo2,
    reset: RotateCcw,
    search: Search,
    settings: SlidersHorizontal,
    show: Eye,
    star: Star,
    swap: ArrowLeftRight,
    "swap-vertical": ArrowUpDown,
    text: Type,
    trash: Trash,
    undo: Undo2,
    unlock: LockOpen,
    upload: Upload,
    "zoom-in": ZoomIn,
  });

  export type IconName = keyof typeof icons;
</script>

<script lang="ts">
  let { name, size = 16 }: { name: IconName; size?: number } = $props();
  const Glyph = $derived(icons[name]);
</script>

<Glyph {size} strokeWidth={1.6} class="neriss-icon" aria-hidden="true" />
