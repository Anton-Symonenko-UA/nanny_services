import type { RefObject } from "react";

export type FocusTargets = RefObject<HTMLElement | null>[];

export function focusFirst(targets: FocusTargets) {
  for (const { current: element } of targets) {
    element?.focus();
    if (element && element === document.activeElement) return;
  }
}
