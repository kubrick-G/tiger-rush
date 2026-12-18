# Tiger Rush version history

All tags use the keerthi/ prefix. Each tag identifies a fixed Git snapshot.

| Tag | Game |
| --- | --- |
| keerthi/v1.6.0 | Monsoon stealth, scent tracking, prowl, pounce, puddles, blackout, decoy and pause |
| keerthi/v1.5.0 | Expanded police pursuit and wanted levels |
| keerthi/v1.4.0 | Garden, Lake and Trail layouts |
| keerthi/v1.3.0 | Speed pickups and pursuit |
| keerthi/v1.2.0 | Scrolling Vandalur trail |
| keerthi/v1.1.1 | Return to the original garden after the illustrated map |
| keerthi/v1.1.0 | Illustrated zoo map with path routing |
| keerthi/v1.0.0 | Garden grid with directional animation and spatial sound |
| keerthi/v0.1.0 | Initial playable MVP |

Versions 1.2 through 1.5 are recovered local checkpoints on a separate line of history. The 1.3 and 1.5 code snapshots inherit assets and documentation from the preceding checkpoint. The direct parent of 1.6.0 is 1.1.1.

## Try an old version safely

Use an unused directory and substitute the desired tag.

    git fetch origin --tags
    git worktree add --detach ../tiger-preview keerthi/v1.5.0

Open index.html in that directory. For 1.2 and newer, run node build.cjs there to generate a standalone HTML file.

## Publish a rollback

Start with a clean, up-to-date keerthi-works checkout. Preview the target first. To undo just the 1.6.0 release at its tip, use git revert --no-commit keerthi/v1.6.0 and restore VERSIONS.md and AGENTS.md from HEAD as shown below. To restore an arbitrary tagged game from the repository root, use the following example after reviewing local files.

    git restore --source=keerthi/v1.5.0 --staged --worktree -- .
    git restore --source=HEAD --staged --worktree -- VERSIONS.md AGENTS.md
    git diff --cached --stat

Test the result, update this table, and commit the rollback as a new version. Keep all previous tags. Never force-push. Use a new annotated tag and publish the branch and tag together, for example:

    git tag -a keerthi/v1.6.1 -m "Restore the 1.5.0 game"
    git push --atomic origin HEAD:refs/heads/keerthi-works refs/tags/keerthi/v1.6.1
