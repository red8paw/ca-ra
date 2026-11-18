# D68: Start a room is a card on the home page, not a header button

- **Status:** decided (Sam, 2026-11-18)
- **Tags:** frontend, rooms
- **Code:** `apps/web/src/rooms/start-room-card.tsx`, `apps/web/src/routes/index.tsx`
- **Related:** D62, D66, D67

## Decision

1. **A "Sing with friends" card** promotes rooms on the home page: a title, one line, and Start a room (the page's
   one pink primary button). A tilted yellow Memphis card with the chicken in its corner.
2. **Search stays first.** Wide screens (1024 px and up): the card sits beside the title and search, in the space
   the search box leaves. Smaller screens: under the search, as compact as it can be.
3. **The header loses Start a room:** logo, language, theme, Account.

## Why

Rooms are the feature that sets the app apart, and a small header button hid it. Most visits are for one song, so
the search keeps the first place. Sam picked the side card over a card under the search: more creative, and it uses
empty space.

## Rejected

- **A big hero card above the search:** every returning visit would scroll past it, and on a phone it pushes the
  songs down.
- **A card under the search on every screen:** simpler, but it costs height on desktop where the side space is
  empty.

## Consequences

- Rooms start only from the home page. A "Sing this with friends" action on the player could come later.
