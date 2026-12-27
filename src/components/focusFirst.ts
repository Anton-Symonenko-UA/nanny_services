import type { RefObject } from "react";

export type FocusTargets = RefObject<HTMLElement | null>[];

/** Focuses the first of these elements that can take the focus. */
export function focusFirst(targets: FocusTargets) {
  for (const { current: element } of targets) {
    // Does nothing when the element is hidden at this screen width.
    element?.focus();
    if (element && element === document.activeElement) return;
  }
}
