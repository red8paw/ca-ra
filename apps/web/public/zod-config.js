// Runs before the app bundle (index.html). Zod reads this object when it loads. jitless: zod must not
// try `new Function`, which the CSP blocks and reports as a violation (public/_headers).
globalThis.__zod_globalConfig = { jitless: true };
