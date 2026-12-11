# Docs

Every doc of the repo lives here. The coding standard and the commands are in [`AGENTS.md`](../AGENTS.md); each
package and service has a short README for set up and run.

- [`product.md`](product.md): what the app does, scope, priorities, the performance budget, open questions.
- [`decisions/`](decisions/README.md): every technical and product decision, one file per topic, by ID (`D35`).
- [`benches/`](benches/): notes of the benches, without IDs.
  - [`separation.md`](benches/separation.md): the vocal separation models, the listening test, the times.
  - [`alignment/`](benches/alignment/handoff.md): the lyrics timing flow: where it stands
    ([`handoff.md`](benches/alignment/handoff.md)), how it works ([`solution.md`](benches/alignment/solution.md)),
    what was tried ([`tried.md`](benches/alignment/tried.md)), how it is measured
    ([`evaluation.md`](benches/alignment/evaluation.md)), the test songs ([`songs.md`](benches/alignment/songs.md)).
- [`brand/`](brand/memphis-design.md): the Memphis style guide and the logo files.
- [`self-host.md`](self-host.md): the NAS for the song files: S3 API, Cloudflare Tunnel, keys, a read check.
- [`screenshots/`](screenshots/): the picture at the top of the main README.
- [`manual-tests.md`](manual-tests.md): what E2E can't check: a real iPhone, other browsers.
