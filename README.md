# Rill · A river map checker for game designers

![Two boards with the same endpoints. Eddy strands four tiles. Run reaches all six.](river.svg)

Place a kayak at the white circle. On Eddy it reaches the flag in one move. Every tile edge matches, yet four of the six tiles can never be reached from the spring. That is a level design bug in a paddling game. It might be exactly what an artist wants for a courtyard fountain.

Rill lets a level editor or an agent check either design brief. It retrieves two small rules from one Knolo image. The output keeps the rule citation, board digest and traversed coordinates separate so a reviewer can tell which input changed.

## Try it

Use Node 22+ and npm. Tested on Windows with Node 24.13.0. After the install, all checks, tests and rebuilds work offline.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node --test test.mjs review.test.mjs
node check.mjs drainage boards/run.txt
node check.mjs scenery boards/eddy.txt
node check.mjs drainage boards/eddy.txt
```

The last command **should exit 1**. It identifies the loop at `r2c1 → r2c2 → r3c2 → r3c1`. Open those cells in the editor. A valid level exits 0. Malformed input, mismatched evidence or a broken seam exits 2.

| Board | Drainage | Scenery | Spring to mouth |
| --- | --- | --- | --- |
| [Eddy](boards/eddy.txt) | Fail | Pass | 2 of 6 tiles |
| [Run](boards/run.txt) | Pass | Pass | 6 of 6 tiles |

Compare the last two runs. The board digest stays fixed, while the verified rule changes. Compare the two drainage runs. The receipt stays fixed, while the route changes. **A receipt verifies retrieval.** The board itself never enters the query. The local traversal decides whether it passes.

## Compare a batch before shipping

[Download the standalone sample report](https://raw.githubusercontent.com/liu56567-prog/rill-river-check/main/sample.html) and open the saved HTML in a browser. The report works offline without scripts. Expand a card for exact coordinates and the board digest. The numbered cards follow argument order, even if two paths share a filename.

```sh
node review.mjs scenery boards/eddy.txt boards/run.txt boards/islands.txt
node review.mjs --html drainage boards/eddy.txt boards/run.txt boards/islands.txt > review.html
```

The first command prints JSON for a build step. The second writes a printable map sheet and **exits 1 by design**. Run passes both briefs. Eddy and [Islands](boards/islands.txt) pass as scenery but fail drainage. Islands has two separate loops and only 5 of its 13 wet tiles are playable. The `changed` count compares the two rules on the same boards, independent of which mode controls the exit code.

Both receipts are verified once per batch before reading any board. A failed replay aborts with exit 2 and no report. Invalid boards are recorded alongside valid ones, with exit 2 taking precedence over a failed gate (1) and a clean run (0). Share reports only when filenames and map layouts are public. The diagrams omit dry margins and use a text-only route list above 400 wet tiles. The report is a snapshot. Re-run the command against trusted files to verify it.

## Use your own level

Save a rectangular grid as UTF-8, with spaces between cells and north at the top. Each wet tile gives its inlet followed by its outlet. Use `N E S W` for compass sides, `+` for a spring inlet, `-` for a mouth outlet, and `..` for dry ground. For example, `+E W-` is a complete two-cell route. Use exactly one spring and one distinct mouth. No U-turns, branches, diagonal edges or wrapping. Rows and columns start at 1.

```sh
node check.mjs drainage my-level.txt
```

The checker validates both directions of each seam, walks downstream once and lists every remaining cycle. Each wet tile has at most one predecessor. A path from a spring cannot revisit a tile without giving it a second predecessor. So the path ends at the mouth and every unvisited wet tile belongs to a cycle. The algorithm takes linear time and space in board area.

## Audit the rules

| MCP query | Source | Export | Verification | Citation |
| --- | --- | --- | --- | --- |
| headwater drainage | [All wet cells](rules/drainage/SKILL.md) | [Bundle](evidence/drainage.json) | [Verify](evidence/drainage.verify.txt) | [Cite](evidence/drainage.cite.json) |
| stillwater scenery | [Source path only](rules/scenery/SKILL.md) | [Bundle](evidence/scenery.json) | [Verify](evidence/scenery.verify.txt) | [Cite](evidence/scenery.cite.json) |

```text
sha256     28f09b5e10a04b13e8008a3b0148e8d2f72e7f3bd82695ff71ed8ce902ef8aae
stateRoot  sha256-d027e3516c416075d03ee517a6a105e7ce1daf8cbc0660e1d4835bd10265b125
```

The standalone CLI commands for one receipt are below. Substitute `scenery.json` to replay the other.

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify evidence/drainage.json --pack evidence/skills.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite evidence/drainage.json --pack evidence/skills.v5
```

[proof.mjs](proof.mjs) compares both CLI outputs with the saved records, follows the one authorized hit into the V5 image, and matches its source path and content to the selected rule. Only the fixed `RILL1` field is parsed. Pack text never runs as code. Use a trusted revision or independently check the pin above. A local pin cannot establish authorship.

[Tests](test.mjs) swap in a valid receipt for the wrong mode, try a wrong image, and exercise dry cells, bad seams and multiple cycles. An independent enumeration checks 30 ordered endpoint pairs × 120 assignments on fully wet two-column, three-row boards. Of 3,600 assignments, 24 obey the local rules. An undirected connectivity check agrees with the river walk on all 24, including the 8 with a detached loop.

## Capture fresh evidence

Choose a new output directory, never the checked-in evidence directory.

```sh
node capture.mjs recapture
node check.mjs scenery boards/eddy.txt recapture
```

[capture.mjs](capture.mjs) builds the two skills with Knolo Box, exports the public image, pins a receiver mount, and starts the local MCP server over stdio. It runs two real `knolo_search` calls, exports caller-redacted receipts and records verify and cite output. Build and receiver configs share one disposable home. No hosted model, credentials, private memory, transcripts or network service are needed. A fresh capture has its own timestamps and receipt IDs. Compare its image pin and decisions instead of comparing bundle bytes.

Built for [Knolo Open-Source Challenge #294, Lane 3](https://github.com/HiveForensics-AI/knolo-core/issues/294). Original examples, code, illustration and documentation generated with OpenAI Codex. [Apache-2.0](LICENSE).
