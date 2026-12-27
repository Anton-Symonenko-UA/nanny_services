import { screen } from "@testing-library/react";

export function findHeart(name = "Anna Shevchenko") {
  return screen.findByRole("button", { name: `Add ${name} to favorites` });
}

/** What a screen reader announces after the name of the heart. */
export function heartState(heart: HTMLElement) {
  if (heart.getAttribute("aria-disabled") === "true") {
    // The unknown state must not look like "not saved".
    return heart.hasAttribute("aria-pressed") ? "contradictory" : "inactive";
  }
  return heart.getAttribute("aria-pressed") === "true" ? "saved" : "not saved";
}
