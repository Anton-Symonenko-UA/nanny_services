import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";

export function header() {
  return within(screen.getByRole("banner"));
}

export async function openRegistration() {
  await userEvent.click(header().getByRole("button", { name: "Registration" }));
  return screen.getByRole("dialog", { name: "Registration" });
}

export async function fillAndSubmit({
  name = "Olena Bondar",
  email = "olena@example.com",
  password = "secret1",
} = {}) {
  const values = { Name: name, Email: email, Password: password };
  for (const [label, value] of Object.entries(values)) {
    const field = screen.getByLabelText(label);
    await userEvent.clear(field);
    if (value) await userEvent.type(field, value);
  }
  await userEvent.click(screen.getByRole("button", { name: "Sign Up" }));
}
