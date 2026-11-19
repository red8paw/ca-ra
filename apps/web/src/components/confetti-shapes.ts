export const confettiShapes = [
  "diamond",
  "star",
  "moon",
  "sun",
  "plus",
  "ring",
  "lightning",
  "pencil",
] as const;
export type ConfettiShape = (typeof confettiShapes)[number];

// D72: small flat shapes, each one path in a 24 × 24 box. The ring's hole needs the even-odd rule.
export const confettiPaths: Record<ConfettiShape, string> = {
  diamond: "M12 1 23 12 12 23 1 12Z",
  star: "m12 1 3.2 7 7.6.8-5.7 5.2 1.6 7.5L12 17.7l-6.7 3.8 1.6-7.5-5.7-5.2 7.6-.8Z",
  moon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z",
  sun: "M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10ZM11 0h2v5h-2Zm0 19h2v5h-2ZM0 11h5v2H0Zm19 0h5v2h-5ZM3.5 4.9l1.4-1.4 3.5 3.5L7 8.4Zm12.1 12.1 1.4-1.4 3.5 3.5-1.4 1.4ZM19.1 3.5l1.4 1.4L17 8.4 15.6 7ZM7 15.6l1.4 1.4-3.5 3.5-1.4-1.4Z",
  plus: "M9 2h6v7h7v6h-7v7H9v-7H2V9h7Z",
  ring: "M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22Zm0 5.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Z",
  lightning: "M14 1 3 14h7l-2 9 13-14h-8Z",
  // The body, then the tip apart from it.
  pencil: "M16 2l6 6L9 21l-6-6ZM2.4 16.4l5.2 5.2L1 23Z",
};
