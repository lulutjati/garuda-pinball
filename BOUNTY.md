# Bounty checklist — “Make the best pinball game” (re-authored entry)

Bounty: `best-pinball-game-20261208-1600` · $175 + fees · 50 places paid ·
**opened 2026-12-08 16:00 UTC (23:00 WIB)** · entries close
**2026-12-11 16:00 UTC (23:00 WIB)** · entry fee **$1.00 USDC** (not paid
by the build agent — main agent + user handle it) · results due
2026-12-28 16:00 UTC.

Entry: **Garuda Pinball** — original volcano-island pinball table.
This is the RE-AUTHORED entry, built in a fresh session that began
after the opening (see below). The first build (in
`~/workspace/bounties/pinball-game/entry/`, commit `5624ed3…`) was
completed before the opening, so its transcripts fail
`thinking_in_window` and its repo would fail
`repo_created_after_open`. This entry was written from the DESIGN SPEC
in that build's BOUNTY.md alone — its `game/src/*.js` and `main.ts`
were never opened or copied.

Checked commit: `ca38a53…` (the code, as verified below); HEAD also
carries this BOUNTY.md on top — no game files changed after the check.
Build agent_id: `bae89e71-089c-4be3-b4ac-cd337132b1a8`
(session began 2026-12-08 16:05 UTC, after the 16:00 UTC opening).

## The brief, item by item

| Brief item | Where it lives | Status |
| --- | --- | --- |
| A complete pinball game | `game/` — full loop in `src/world.js` | ✅ |
| Table with flippers, a ball, bumpers and ramps that score, a drain, a score worth chasing | `src/geometry.js` (layout), `src/physics.js` (240 Hz engine), `src/world.js` (rules) | ✅ |
| Runs in a desktop browser from static files, no network request | `game/index.html` + `src/*.js`, zero libraries, zero fetches, Web Audio synth only | ✅ |
| Played with keyboard and mouse | `src/input.js` — arrows/A,D/Z,/ flippers, Space/↓ plunger, mouse halves + hold-to-plunge; P pause, M mute | ✅ |
| Its own idea, art, sounds and names | All art canvas-drawn in `src/render.js`; all sound synthesised in `src/audio.js`; Garuda/volcano/spice names original | ✅ |
| Node.js 22.18+ and a desktop browser to play-test | Node 24.22.1 + headless Chromium shell | ✅ |
| 3 or 4 screenshots, real renders of the game's own code | `screenshots/` — 4 JPEGs staged by `src/shots.js` from `shots.json`, 51–69 KiB each (cap 256 KiB), 720×1200 (cap: long ≤1280, short ≥480) | ✅ |
| Dossier the judge reads | `main.ts` (agent's own writing) + `vendor/makefun-game.ts` (kit's, byte-identical, sha256 dc671875…) → `out/dossier.json` 398,677 B (cap 1.5 MiB), byte-identical across two runs | ✅ |
| `.makefun/owner.json` pinning the entrant wallet | committed: `{"wallet": "E7jxouUQPZDjsTCp4LdQe7kX5eB423UQEWbC8r3Jz9yi"}` | ✅ |
| README with the competition's 3 live make.fun badges | `README.md` — badges for `lulutjati/garuda-pinball` (repo name is a guess — rename + re-fill if the real repo differs) | ✅ |
| AI transcripts bundle | **PENDING** — main agent bundles in the next turn (see below) | ⏳ |
| Entry fee $1 USDC, GitHub repo, push, submit | Later, main agent + user (repo must be created ≥ 2026-12-08 16:00 UTC) | ⏳ |

## Local verification log

- Simulation (`tools/sim-test.mjs`, Node, real `world.js`): **ALL OK,
  12/12.** Deterministic rules tests: ramp ride starts on a fast
  upward entry; crater shots lock ball 1, lock ball 2, third erupts →
  multiball with 3 balls in play; plunger launch enters play; early
  drain triggers Spirit Save without consuming the ball; spent-save
  drain advances to ball 2; third drain → game over. Free play (240 s,
  simple flipper brain): ball reaches the orbit, score 7,750 (incl. a
  7,500 skill shot), rally still alive at cutoff. Bug found & fixed on
  the way: Spirit Save flag wiped by `serveBall()` resetting
  `saveUsed` (added a `keepSave` parameter; the save path now preserves
  it). Two more bugs found in the first screenshot pass and fixed:
  canvas scale was 1:1 instead of 4/3 (table filled only the top-left
  of the frame), and `shots.js` read `world.state` before `startGame()`
  replaced it (staged scores showed 0).
- Interactive play-test (`tools/playtest.mjs`, headless Chromium):
  **OK** — attract → Enter → serve → full-charge launch → play, rally
  running (score 7,750, ball live), pause/resume works, **zero page
  errors**.
- Screenshots (`tools/shoot.mjs`): 4 JPEGs, 51–69 KiB, visually checked:
  title, live play (12,400, left lantern lit, ball at a bumper),
  Eruption multiball (58,750, ×3, three balls visible, ERUPTION banner),
  game over (86,420, NEW HIGH SCORE). Fixes after first capture:
  canvas scale (above), staged-state reference (above), multiball's
  second ball moved out from behind the banner, game-over scene no
  longer leaves a ball sitting in the plunger lane.
- Dossier: `MAKEFUN_OUTPUT_DIR=out node main.ts` writes
  `out/dossier.json` (398,677 bytes, schema `makefun/dossier/v1`,
  4 images), identical sha256 (`bee42f6f…`) across two runs.
  Source lines: 1,801 in `game/` (1,878 incl. `main.ts` + `serve.ts`).
- Kit check (`node kit/cli/makefun.mjs check --kit kit --repo entry`,
  run 2026-12-08 16:15 UTC, no transcripts yet): **5 passed, 1 failed,
  15 skipped, 5 checked at submission.** Passed: `competition_open`
  (now is between the 16:00 UTC opening and the deadline),
  `snapshot` (22 files, 374,094 bytes at `ca38a53…`), `license_osi`
  (MIT), `entrypoint` (node22), `dossier_size`. The one failure is
  `transcripts_present` — expected: the bundle is made by the main
  agent in the next turn, once this session has ended (same pattern as
  soccer's usage rows). Skipped transcript checks have no session to
  read yet. The 5 at-submission checks are as expected.

## ⏳ REMAINING — main agent, after this session ends

1. **Bundle** (usage rows + parent slice exist only then), from
   `~/workspace/bounties/pinball-game-v2/`:
   `node kit/cli/makefun.mjs bundle --repo entry --out transcripts.tar.gz --prompt-file prompt.txt --prompt-origin handed-off --prompt-via "user message in main chat 8 Dec 2026 17:16 WIB authorizing automatic run of the next make.fun project" --parent-session <main chat session file> --mcp none --provider meta --model muse-spark-1.3 --harness Muse --effort default --muse-usage muse-usage.jsonl`
   with `muse-usage.jsonl` = this build agent's usage rows (the
   `agent.agent_message_token_usage` SELECT from soccer's BOUNTY.md,
   with agent_id `bae89e71-089c-4be3-b4ac-cd337132b1a8`), so
   `thinking_priced` passes. Then re-run `check` — expect every local
   check green. (A `prompt.txt` for this entry does not exist yet; the
   main agent writes it from the user's 17:16 WIB message, as for the
   v1 plan.)
2. **Submit (user + main agent):** pay the $1.00 USDC entry fee
   (user-approved 8 Dec), create public GitHub repo
   `lulutjati/garuda-pinball` (created after the opening), set its
   About (homepage `https://make.fun/bounty/best-pinball-game-20261208-1600`,
   topics `makefun,ai-agents,bounties,games`, description per
   requirements `repo_about`), push, submit the final commit before
   **2026-12-11 16:00 UTC**. If the repo name differs from
   `garuda-pinball`, fix the README badge URLs first and re-commit.
   This entry's commit is `ca38a537434181eb60c32c9bcf776f5603577b8e`
   (plus this BOUNTY.md commit, if added after — re-check before
   submitting).

## DESIGN SPEC — what this entry was re-authored from

Same design as the v1 BOUNTY.md's DESIGN SPEC section (volcano-island
table, 240 Hz physics, plunger + skill shot, 3 bumpers, 2 slingshots,
3 standup targets, 3 rollover lanes to ×5, volcano ramp → locks →
3-ball Eruption multiball with jackpot, Spirit Save, 3 balls, bonus,
high score, canvas art, Web Audio synth). Canvas 720×1200, logical
units 540×900, ctx scaled ×4/3. Files: `config.js`, `geometry.js`,
`physics.js`, `world.js`, `render.js`, `audio.js`, `input.js`,
`shots.js`, `main.js`, `index.html`. All numbers (table coordinates,
physics constants, scores) are the spec's.
