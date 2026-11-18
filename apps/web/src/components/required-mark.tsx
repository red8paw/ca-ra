/**
 * D66: the "*" after a required field's label, in the accent pink. Hidden from screen readers: the input's
 * `required` already says it.
 */
export const RequiredMark = () => (
  <span aria-hidden className="text-accent">
    {" *"}
  </span>
);
