import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { fillFields } from "./form.ts";
import { header } from "./header.ts";

export async function openRegistration() {
  await userEvent.click(header().getByRole("button", { name: "Registration" }));
  return screen.getByRole("dialog", { name: "Registration" });
}

export async function fillAndSubmit({
  name = "Olena Bondar",
  email = "olena@example.com",
  password = "secret1",
} = {}) {
  await fillFields({ Name: name, Email: email, Password: password });
  await userEvent.click(screen.getByRole("button", { name: "Sign Up" }));
}
