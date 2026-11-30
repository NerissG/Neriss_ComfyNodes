import { on } from "svelte/events";

/**
 * Lets the graph zoom and pan while the pointer is over a DOM widget, which otherwise swallows these events.
 * With Vue nodes the host intercepts them first, so nothing is forwarded twice.
 */
export function forwardCanvasGestures(element: HTMLElement) {
  const forward = (event: Event, copy: Event) => {
    event.preventDefault();
    event.stopPropagation();
    document.getElementById("graph-canvas")?.dispatchEvent(copy);
  };
  on(element, "wheel", (event) => forward(event, new WheelEvent("wheel", event)), { passive: false });
  on(element, "pointerdown", (event) => {
    if (event.button === 1) forward(event, new PointerEvent("pointerdown", event));
  });
}
