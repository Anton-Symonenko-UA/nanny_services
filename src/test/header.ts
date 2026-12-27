import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";

export function header() {
  return within(screen.getByRole("banner"));
}

/** Opens the burger menu. */
export async function openMenu() {
  await userEvent.click(screen.getByRole("button", { name: "Menu" }));
  const nav = screen.getByRole("navigation", { name: "Menu" });
  return within(nav.parentElement!);
}
