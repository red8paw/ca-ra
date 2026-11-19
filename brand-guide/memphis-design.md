Source: https://www.uistyleguide.com/style/memphis-design#details. **What we changed** (League Spartan, not Jost; the
palette for fills only, never text on the paper; a dark theme): [`docs/decisions/visual-design.md`](../docs/decisions/visual-design.md) (D66).

Apply the Memphis Design style to this interface.

What it is: Inspired by the 1980s Memphis Group, featuring bold geometric shapes, clashing colors, and playful patterns.
Look and feel: 80s, Geometric, Playful, Postmodern, Shapes, Patterns, Squiggles, Bold.
Colors: primary #FF71CE, #FFCE5C, #86CCCA, #6A7BB4; secondary #FF6B6B, #4ECDC4.
Effects and motion: Rotated cards, hard offset shadows, clip-path triangles and squiggles, repeating stripe and dot patterns.

Reference CSS (put these class names on the matching elements, or map them onto existing components and class names; avoid long structural selectors):

```css
:root {
  --memphis-pink: #ff71ce;
  --memphis-yellow: #ffce5c;
  --memphis-teal: #86ccca;
  --memphis-periwinkle: #6a7bb4;
  --memphis-coral: #ff6b6b;
  --memphis-aqua: #4ecdc4;
  --memphis-paper: #fffef7;
}

body {
  background-color: var(--memphis-paper);
  /* Confetti dot pattern */
  background-image: radial-gradient(var(--memphis-periwinkle) 2px, transparent 2px);
  background-size: 32px 32px;
  color: #111111;
  /* Futura ships only on Apple systems: load Jost (or League Spartan) from Google Fonts for everyone else */
  font-family: "Futura", "Jost", "League Spartan", "Avenir Next", sans-serif;
}

h1,
h2 {
  font-weight: 900;
  line-height: 1;
  text-transform: uppercase;
}

.card {
  padding: 1.5rem;
  border: 4px solid #000000;
  background: var(--memphis-yellow);
  box-shadow: 12px 12px 0 #000000;
  transform: rotate(-2deg);
}

.card:nth-child(even) {
  background: var(--memphis-teal);
  transform: rotate(2deg);
}

.button {
  padding: 1.25rem 2.5rem;
  border: 3px solid #000000;
  background: var(--memphis-pink);
  color: #000000;
  font-weight: 900;
  font-size: 1.25rem;
  box-shadow: 8px 8px 0 var(--memphis-periwinkle);
  transition:
    transform 100ms ease,
    box-shadow 100ms ease;
}

.button:active {
  transform: translate(4px, 4px);
  box-shadow: 4px 4px 0 var(--memphis-periwinkle);
}

.button:focus-visible {
  outline: 4px dashed #000000;
  outline-offset: 6px;
}

.shape-triangle {
  width: 80px;
  height: 70px;
  background: var(--memphis-aqua);
  clip-path: polygon(50% 0, 100% 100%, 0 100%);
}

.shape-stripes {
  width: 64px;
  height: 160px;
  background: repeating-linear-gradient(45deg, #000000 0 5px, transparent 5px 10px);
}
```

Works best for: Creative agencies, Music sites, Youth brands, Event promotion, Artistic portfolios.
Avoid it for: Corporate finance, Healthcare, Legal, Elderly users. If this product falls into one of those, say so before restyling.

Change the visual design only: keep the existing layout, content and behaviour.
Meet WCAG AA contrast: where a palette color is too light or bright for text, keep it for backgrounds, borders and large display type and use a darker text color, rather than darkening the whole design. Keep visible focus states, give icon-only controls an accessible name (aria-label) and respect prefers-reduced-motion.
