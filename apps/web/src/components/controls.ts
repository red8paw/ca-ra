import type { MouseEvent } from "react";

/**
 * D66: a Memphis button lifts on hover (its hard shadow grows) and presses into the page on click. Not with
 * reduced motion: the shadow still changes, without the movement. A disabled button doesn't move.
 */
export const pressable =
  "border-2 border-ink shadow-hard-sm motion-safe:transition-[translate,box-shadow] motion-safe:duration-100 " +
  "enabled:hover:shadow-hard motion-safe:enabled:hover:-translate-x-0.5 motion-safe:enabled:hover:-translate-y-0.5 " +
  "enabled:active:shadow-none motion-safe:enabled:active:translate-x-0.5 motion-safe:enabled:active:translate-y-0.5 " +
  "disabled:cursor-not-allowed disabled:opacity-60";

/** The main action of a form or row (save, publish, retry): Memphis pink, ink text in both themes. */
export const primaryButton = `${pressable} px-5 py-2 text-sm font-bold bg-pink text-on-pop`;

/** A page's call to action, bigger than a form's (Start a room on the home page). */
export const bigPrimaryButton = `${pressable} px-6 py-3 text-lg font-bold bg-pink text-on-pop`;

/** A second action next to a primary one (stop, approve, cancel). */
export const secondaryButton = `${pressable} px-5 py-2 text-sm font-bold bg-surface text-ink`;

const headerBase = `${pressable} inline-flex h-10 items-center justify-center gap-2 bg-surface text-sm font-bold text-ink`;

/** A button with text, 40 px high like the icon buttons: the player's Key. */
export const headerButton = `${headerBase} px-3`;

/** A square 40 px icon button: theme, account, favourite, the player's buttons. */
export const iconButton = `${headerBase} w-10`;

/** An action's result on its own button for a moment (data-status ok or failed): nothing moves around it. */
export const statusColors =
  "data-[status=ok]:bg-success data-[status=ok]:text-bg data-[status=failed]:bg-danger data-[status=failed]:text-bg";

/** A row in a header menu (Admin, Sign out). */
export const menuItem =
  "flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-bold text-ink transition-colors hover:bg-ink/10 disabled:opacity-60";

/** A form field's label: the text above its input. */
export const fieldLabel = "grid gap-1.5 text-sm font-medium text-ink-muted";

/**
 * A text input or select (D66): ink frame, small hard shadow. Focused, like the search: the shadow grows in accent
 * pink instead of the dashed ring (the accent keeps 4.5:1 on the paper, so the focus stays clear).
 */
export const field =
  "h-11 border-2 border-ink bg-surface px-3 text-base text-ink shadow-hard-sm transition-shadow placeholder:text-ink-muted focus:shadow-[5px_5px_0_var(--color-accent)] focus-visible:outline-none";

/**
 * D66: a row of choices in one ink frame (language, song language, grid or list). The current one (aria-pressed for
 * buttons, aria-current for links) is filled with ink. Its transparent outline shows only in forced colours, where
 * the fill goes.
 */
export const segmentGroup = "flex h-10 gap-1 border-2 border-ink bg-surface p-1 shadow-hard-sm";
const segmentBase =
  // Not transition-colors: it would fade the focus ring in too.
  "grid place-items-center text-sm font-bold text-ink-muted transition-[color,background-color] " +
  "not-aria-pressed:not-aria-[current=page]:hover:bg-ink/10 not-aria-pressed:not-aria-[current=page]:hover:text-ink " +
  "aria-pressed:bg-ink aria-pressed:text-bg aria-pressed:not-focus-visible:outline aria-pressed:not-focus-visible:-outline-offset-2 aria-pressed:not-focus-visible:outline-transparent " +
  "aria-[current=page]:bg-ink aria-[current=page]:text-bg aria-[current=page]:not-focus-visible:outline aria-[current=page]:not-focus-visible:-outline-offset-2 aria-[current=page]:not-focus-visible:outline-transparent";

/** A text choice in a segment group. */
export const segment = `${segmentBase} min-w-8 px-3`;

/** An icon choice in a segment group: square, no side padding, so the icon sits in the middle. */
export const iconSegment = `${segmentBase} w-8`;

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
