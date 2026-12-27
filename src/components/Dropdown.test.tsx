import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import seed from "../../database/nannies.json";
import { createInMemoryDataAccess } from "../data/inMemoryDataAccess.ts";
import { renderAt } from "../test/renderAt.tsx";

function dropdown() {
  return screen.getByRole("combobox", { name: "Filters" });
}

function isOpen() {
  const isExpanded = dropdown().getAttribute("aria-expanded") === "true";
  expect(screen.queryByRole("listbox") !== null).toBe(isExpanded);
  return isExpanded;
}

/** The option that a screen reader announces. */
function activeOption() {
  const id = dropdown().getAttribute("aria-activedescendant");
  return id ? document.getElementById(id)?.textContent : undefined;
}

beforeEach(async () => {
  renderAt("/nannies", createInMemoryDataAccess(seed));
  await screen.findAllByRole("article");
  dropdown().focus();
});

test("offers the seven options and marks the default", async () => {
  const user = userEvent.setup();
  expect(dropdown().textContent).toBe("A to Z");
  expect(isOpen()).toBe(false);

  await user.click(dropdown());

  expect(isOpen()).toBe(true);
  expect(
    screen.getAllByRole("option").map((option) => option.textContent),
  ).toEqual([
    "A to Z",
    "Z to A",
    "Less than 10$",
    "Greater than 10$",
    "Popular",
    "Not popular",
    "Show all",
  ]);
  expect(screen.getByRole("option", { selected: true }).textContent).toBe(
    "A to Z",
  );
});

test.each(["{Enter}", " ", "{ArrowDown}", "{ArrowUp}"])(
  "opens with %j on the current option",
  async (key) => {
    await userEvent.keyboard(key);

    expect(isOpen()).toBe(true);
    expect(activeOption()).toBe("A to Z");
  },
);

test.each(["{Enter}", " "])(
  "chooses the active option with %j and keeps the focus",
  async (key) => {
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}");
    expect(activeOption()).toBe("Z to A");

    await userEvent.keyboard(key);

    expect(isOpen()).toBe(false);
    expect(activeOption()).toBeUndefined();
    expect(dropdown().textContent).toBe("Z to A");
    expect(document.activeElement).toBe(dropdown());
    expect(
      await screen.findByRole("article", { name: "Valeriia Dybinka" }),
    ).toBeDefined();
  },
);

test("Home and End go to the first and the last option", async () => {
  await userEvent.keyboard("{End}");
  expect(isOpen()).toBe(true);
  expect(activeOption()).toBe("Show all");
  await userEvent.keyboard("{ArrowDown}");
  expect(activeOption()).toBe("Show all");

  await userEvent.keyboard("{Home}");
  expect(activeOption()).toBe("A to Z");
  await userEvent.keyboard("{ArrowUp}");
  expect(activeOption()).toBe("A to Z");
});

describe("type-ahead", () => {
  test("goes to the option that starts with the typed text", async () => {
    await userEvent.keyboard("p");
    expect(isOpen()).toBe(true);
    expect(activeOption()).toBe("Popular");
  });

  test("accepts spaces inside the text", async () => {
    await userEvent.keyboard("z to");
    expect(isOpen()).toBe(true);
    expect(activeOption()).toBe("Z to A");
  });

  test("starts again when the longer text has no match", async () => {
    await userEvent.keyboard("pg");
    expect(activeOption()).toBe("Greater than 10$");
  });

  test("Space chooses the option when it does not continue the text", async () => {
    await userEvent.keyboard("p ");
    expect(isOpen()).toBe(false);
    expect(dropdown().textContent).toBe("Popular");
  });
});

test.each([
  ["Escape", () => userEvent.keyboard("{Escape}")],
  ["Tab", () => userEvent.tab()],
  ["a click outside", () => userEvent.click(document.body)],
])("%s closes the list and keeps the option", async (_name, close) => {
  await userEvent.keyboard("{End}");
  expect(isOpen()).toBe(true);

  await close();

  expect(isOpen()).toBe(false);
  expect(dropdown().textContent).toBe("A to Z");
});

test("a click on the label moves the focus to the dropdown", async () => {
  dropdown().blur();

  await userEvent.click(screen.getByText("Filters"));

  expect(document.activeElement).toBe(dropdown());
});
