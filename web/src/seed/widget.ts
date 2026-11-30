import { mount, unmount } from "svelte";
import { get } from "svelte/store";
import { forwardCanvasGestures } from "@/comfy/canvas";
import { fitNodeHeight } from "@/comfy/nodes";
import type { ComfyDomNode, ComfyWidget } from "@/comfy/types";
import SeedEditor from "./SeedEditor.svelte";
import { createSeedControl } from "./store";
import { seedModeSchema } from "./state";

/** Matches `widgetType` on the Python input. */
export const SEED_WIDGET_TYPE = "NERISS_SEED";
const modeProperty = "seed_mode";
const height = 108;
const margin = 6;

export function createSeedWidget(node: ComfyDomNode, name: string): { widget: ComfyWidget; minWidth: number } {
  const control = createSeedControl();
  const element = document.createElement("div");
  element.style.minHeight = `${height}px`;
  forwardCanvasGestures(element);

  const widget = node.addDOMWidget(name, SEED_WIDGET_TYPE, element, {
    getValue: () => get(control).seed,
    setValue: control.load,
    getMinHeight: () => height + margin * 2,
    getMaxHeight: () => height + margin * 2,
    afterResize: () => fitNodeHeight(node),
    margin,
    socketless: true,
  });
  widget.beforeQueued = control.beforeQueued;
  widget.serializeValue = control.serialize;
  widget.afterQueued = control.afterQueued;

  // Restoring a node sets its value before `onConfigure`, so only write the property when the mode changes.
  let mode = get(control).mode;
  control.subscribe((state) => {
    if (state.mode === mode) return;
    mode = state.mode;
    node.properties ??= {};
    node.properties[modeProperty] = mode;
  });

  const { findResizeDirection, onAdded, onConfigure, onRemoved } = node;
  // Dragging a top corner of a fixed-height node would move it instead of resizing it.
  node.findResizeDirection = (x, y) => {
    const direction = findResizeDirection?.call(node, x, y);
    return direction === "NE" || direction === "NW" ? undefined : direction;
  };
  let editor: Record<string, unknown> | null = null;
  node.onAdded = function (...args) {
    onAdded?.apply(this, args);
    editor ??= mount(SeedEditor, { target: element, props: { control } });
  };
  node.onConfigure = function (...args) {
    onConfigure?.apply(this, args);
    control.setMode(seedModeSchema.catch("random").parse(node.properties?.[modeProperty]));
    fitNodeHeight(node);
  };
  node.onRemoved = function () {
    onRemoved?.call(this);
    if (editor) void unmount(editor);
    editor = null;
  };
  return { widget, minWidth: 270 };
}
