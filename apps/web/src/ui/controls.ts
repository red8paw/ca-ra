import type { MouseEvent } from "react";

/** A round 40 px icon button (star, copy link, full screen, shortcuts). */
export const iconButton =
  "grid size-10 place-items-center rounded-full text-ink/80 transition-colors hover:bg-ink/10 hover:text-ink";

/**
 * The main action of a form or row (save, publish, retry). The transparent border shows in forced colours, where
 * the fill goes. Hover darkens: lighter would drop the light theme's text below 4.5:1.
 */
export const primaryButton =
  "rounded-full border border-transparent bg-accent px-4 py-2 text-sm font-medium text-bg transition hover:brightness-95 disabled:opacity-60";

/** A second action next to a primary one (stop, approve, cancel). */
export const secondaryButton =
  "rounded-full border border-line px-4 py-2 text-sm font-medium transition-colors hover:bg-ink/10 disabled:opacity-60";

/** A form field's label: the text above its input. */
export const fieldLabel = "grid gap-1.5 text-sm font-medium text-ink-muted";

/** A text input or select. The accent border shows which field has the focus. */
export const field =
  "h-11 rounded-lg border border-line bg-bg px-3 text-base text-ink focus:border-accent focus:ring-1 focus:ring-accent focus:outline-hidden";

/**
 * A pill in a row of choices: filters, tabs, the sound switch. The current (aria-current) or pressed one is
 * filled. Its transparent outline shows only in forced colours (Windows high contrast), where the fill goes; not
 * while focused, so the focus ring stays. Full class names: Tailwind finds classes by reading the source.
 */
export const chip =
  "rounded-full px-3 py-1.5 text-sm text-ink-muted transition-colors hover:text-ink " +
  "aria-[current=page]:bg-ink aria-[current=page]:text-bg aria-[current=page]:not-focus-visible:outline aria-[current=page]:not-focus-visible:outline-transparent " +
  "aria-pressed:bg-ink aria-pressed:text-bg aria-pressed:not-focus-visible:outline aria-pressed:not-focus-visible:outline-transparent";

/**
 * After a mouse click the focus leaves the button, so the next Space plays the song (the player's key) instead of
 * pressing the button again. A keyboard press (detail 0) keeps the focus where the user put it.
 */
export const blurAfterMouseClick = (event: MouseEvent<HTMLElement>) => {
  if (event.detail > 0) event.currentTarget.blur();
};

/** The key is for a field the user types in (a slider isn't one). */
export const isTyping = (target: EventTarget | null) =>
  target instanceof Element &&
  target.closest("input:not([type=range]), textarea, select, [contenteditable]") !== null;
