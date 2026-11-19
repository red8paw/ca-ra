import { createFakeApi } from "@ca-ra/supabase-api/fake";
import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { renderWithProviders } from "../test/render";
import { SearchBox } from "./search-box";

vi.mock(import("../api/api"), () => ({ api: createFakeApi({ signedInAs: "user" }) }));

const renderSearchBox = async (initialQuery = "") => {
  const onQueryChange = vi.fn<(query: string) => void>();
  renderWithProviders(<SearchBox initialQuery={initialQuery} onQueryChange={onQueryChange} />);
  return { input: await screen.findByRole("combobox", { name: "Search songs" }), onQueryChange };
};

const isActive = (input: HTMLElement, option: HTMLElement | undefined) =>
  option?.getAttribute("aria-selected") === "true" &&
  input.getAttribute("aria-activedescendant") === option.id;

describe("typing", () => {
  test("lists the matching songs, the first one active", async () => {
    const { input, onQueryChange } = await renderSearchBox();

    await userEvent.type(input, "son tung");

    const list = await screen.findByRole("listbox", { name: "Songs" });
    const options = within(list).getAllByRole("option");
    expect(options).toHaveLength(3);
    expect(isActive(input, options[0])).toBe(true);
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(onQueryChange).toHaveBeenLastCalledWith("son tung");
  });

  test("marks the matched words", async () => {
    const { input } = await renderSearchBox();

    await userEvent.type(input, "lac");

    const option = await screen.findByRole("option", { name: /Lạc Trôi/ });
    expect(within(option).getByText("Lạc").tagName).toBe("MARK");
    expect(within(option).getByText(/Trôi/).tagName).not.toBe("MARK");
  });

  test("no match: says so and offers a request", async () => {
    const { input } = await renderSearchBox();

    await userEvent.type(input, "xyz");

    expect(await screen.findByText("No songs match “xyz”.")).toHaveRole("status");
    expect(screen.getByRole("textbox", { name: "YouTube link" })).toBeInTheDocument();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  test("no match in a room: says so, without the request form", async () => {
    renderWithProviders(<SearchBox onChoose={vi.fn()} />);

    await userEvent.type(await screen.findByRole("combobox", { name: "Search songs" }), "xyz");

    expect(await screen.findByText("No songs match “xyz”.")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "YouTube link" })).not.toBeInTheDocument();
  });
});

describe("keyboard", () => {
  test("arrows move the active song and wrap at both ends", async () => {
    const { input } = await renderSearchBox();
    await userEvent.type(input, "son tung");
    const options = await screen.findAllByRole("option");

    await userEvent.keyboard("{ArrowDown}");
    expect(isActive(input, options[1])).toBe(true);

    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(isActive(input, options[0])).toBe(true);

    await userEvent.keyboard("{ArrowUp}");
    expect(isActive(input, options[2])).toBe(true);
  });

  test("Escape closes the list, then clears the input", async () => {
    const { input, onQueryChange } = await renderSearchBox();
    await userEvent.type(input, "son tung");
    await screen.findByRole("listbox");

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(input).toHaveValue("son tung");

    await userEvent.keyboard("{ArrowDown}");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();

    await userEvent.keyboard("{Escape}{Escape}");
    expect(input).toHaveValue("");
    expect(onQueryChange).toHaveBeenLastCalledWith("");
  });
});

test("starts with the query from the URL and opens on focus", async () => {
  const { input } = await renderSearchBox("perfect");
  expect(input).toHaveValue("perfect");
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

  await userEvent.click(input);

  expect(await screen.findByRole("option", { name: /Perfect/ })).toBeInTheDocument();
});

describe("shortcuts", () => {
  test("the clear button empties the search and keeps the focus in it", async () => {
    const { input, onQueryChange } = await renderSearchBox("son tung");

    await userEvent.click(screen.getByRole("button", { name: "Clear the search" }));

    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(onQueryChange).toHaveBeenLastCalledWith("");
    expect(screen.queryByRole("button", { name: "Clear the search" })).not.toBeInTheDocument();
  });

  test("/ focuses the search from the page, but types a / in another field", async () => {
    const { input } = await renderSearchBox();

    await userEvent.keyboard("/");
    expect(input).toHaveFocus();
    expect(input).toHaveValue("");

    await userEvent.type(input, "a/");
    expect(input).toHaveValue("a/");

    // No match: the request form shows; a YouTube link has slashes.
    await userEvent.clear(input);
    await userEvent.type(input, "xyz");
    const link = await screen.findByRole("textbox", { name: "YouTube link" });
    await userEvent.type(link, "a/");
    expect(link).toHaveValue("a/");
    expect(link).toHaveFocus();
  });
});
