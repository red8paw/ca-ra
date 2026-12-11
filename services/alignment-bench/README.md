# alignment-bench

Time lyrics word by word, for Vietnamese and English songs: a song's `vocals.m4a`, `original.m4a` and `lyrics.txt`
in; a time for each word, or a lyrics error that says where, out. song-library's `align` step runs this flow
(`flow.py`) on the library, without its lyrics check: its `lyrics` step finds the sung lyrics with `lyrics_loop.py`
(Claude edits the lyrics versions). Library songs are named by ISRC; [songs.md](../../docs/benches/alignment/songs.md) maps the docs' song
numbers to them.

Its notes are in [docs/benches/alignment/](../../docs/benches/alignment/):

- [handoff.md](../../docs/benches/alignment/handoff.md): where it stands, and what to improve. Start here.
- [solution.md](../../docs/benches/alignment/solution.md): the current flow, why each step, and its limits.
- [tried.md](../../docs/benches/alignment/tried.md): every solution tried, and why it was dropped.
- [evaluation.md](../../docs/benches/alignment/evaluation.md): test songs, scores, the lyrics test, bad lyrics found.

## Set up (once)

In the Miniforge Prompt, from the repo root:

```sh
pnpm --filter @ca-ra/alignment-bench envs     # the ca-ra-alignment env: torch with CUDA, a few GB
```

The first run downloads each model (1 to 3 GB).

## Run (in the ca-ra-alignment env)

```sh
python bench.py run [song filter]        # steps 3 to 5 on every song → results/ (pnpm: align)
python bench.py score                    # the results table, one column per language
python bench.py report [song filter]     # each song's status (lyrics, check, ok) and lyrics errors
python lyrics_eval.py code "" 3          # the lyrics test, no Claude (claude: with Claude)
pnpm --filter @ca-ra/alignment-bench py:test
python -m pytest cases_test.py           # fixed cases from the real songs, about 20 s (needs the caches)
python lyrics_changes.py                 # every change Claude made to the library's lyrics → docs (pnpm: lyrics-changes)
```

Vocals stems for alignment only (the `ok` library songs, against their `karaoke.json`; [tried.md](../../docs/benches/alignment/tried.md)):

```sh
conda run --no-capture-output -n ca-ra-separation python stems.py separate   # the vocals stems, about 1 h a model
conda run --no-capture-output -n ca-ra-alignment python stems.py score       # → results/stems/table.txt
```

A song filter is a regular expression on the song id. GPU and Claude runs: a few songs first.

## Watch a result in mpv (a testing helper, not part of the bench)

`python ass.py [song filter]` writes each song's result as a karaoke subtitle next to its stems:
`instrumental.ass`, `original.ass` and `vocals.ass`. mpv loads the `.ass` with the same name as the audio.
`python ass.py --karaoke [folder]` does the same from song-library's `karaoke.json`: one song's folder, or every
song in a folder; with no folder, every song in `../song-library/library` (pnpm: `ass`).
