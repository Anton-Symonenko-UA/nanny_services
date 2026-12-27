import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect } from "vitest";

/** Replaces the values of the fields with these labels. */
export async function fillFields(values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) {
    const field = screen.getByLabelText(label);
    await userEvent.clear(field);
    if (value) await userEvent.type(field, value);
  }
}

/** The message that a screen reader announces together with the field. */
export function messageOf(label: string) {
  const field = screen.getByLabelText(label);
  const id = field.getAttribute("aria-describedby");
  const message = id ? document.getElementById(id)?.textContent : undefined;
  expect(field.getAttribute("aria-invalid")).toBe(String(Boolean(message)));
  return message;
}
