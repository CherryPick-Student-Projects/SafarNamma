# SafarNamma winter challenge

**1–10 January 2027** · Teams of **2–4 students** · CherryPick Student Projects

Choose a task that your team can demonstrate and explain. A focused change with convincing evidence matters more than the number of PRs.

## Claim a task

1. Check the [live list of available issues](https://github.com/CherryPick-Student-Projects/SafarNamma/issues?q=is%3Aopen%20is%3Aissue%20label%3Awinter-2026-27%20label%3AAvailable). Open an issue below for its current status, acceptance criteria and verification steps.
2. Comment on one issue with your team’s GitHub handles, proposed approach and a question if anything is unclear. Wait for the maintainer to confirm assignment.
3. Follow [Contributing](../../CONTRIBUTING.md) and work from the organisation repository’s main branch. Raise blockers on your issue early with the steps you tried.
4. Open a focused PR against CherryPick-Student-Projects/SafarNamma. Include `Closes #number`, each member’s contribution, test results and screenshots for UI changes. Respond to feedback in the same PR. Follow the organisers’ submission deadline and judging rules.

## Mission board

| Issue | Mission | Difficulty |
| --- | --- | --- |
| [#10 · F1 · Search saved places by name or category](https://github.com/CherryPick-Student-Projects/SafarNamma/issues/10) | Feature Builder | Easy |
| [#11 · F2 · Sort Explore results by rating and entry cost](https://github.com/CherryPick-Student-Projects/SafarNamma/issues/11) | Feature Builder | Medium |
| [#12 · F3 · Show recently viewed destinations on this device](https://github.com/CherryPick-Student-Projects/SafarNamma/issues/12) | Feature Builder | Medium |
| [#13 · F4 · Compare up to three destinations in Explore](https://github.com/CherryPick-Student-Projects/SafarNamma/issues/13) | Feature Builder | Hard |
| [#14 · B1 · Stop displaying impossible visiting times](https://github.com/CherryPick-Student-Projects/SafarNamma/issues/14) | Bug Hunter | Easy |
| [#15 · B2 · Distinguish failed destination requests from empty results](https://github.com/CherryPick-Student-Projects/SafarNamma/issues/15) | Bug Hunter | Medium |
| [#16 · B3 · Honor maxPrice in the destinations client](https://github.com/CherryPick-Student-Projects/SafarNamma/issues/16) | Bug Hunter | Medium |
| [#17 · B4 · Handle invalid budget links on Explore](https://github.com/CherryPick-Student-Projects/SafarNamma/issues/17) | Bug Hunter | Medium |
| [#18 · T1 · Test visiting hours and special schedules](https://github.com/CherryPick-Student-Projects/SafarNamma/issues/18) | Testing Engineer | Easy |
| [#19 · T2 · Test fuzzy search ranking and local place names](https://github.com/CherryPick-Student-Projects/SafarNamma/issues/19) | Testing Engineer | Medium |
| [#20 · T3 · Test saving and removing places across sessions](https://github.com/CherryPick-Student-Projects/SafarNamma/issues/20) | Testing Engineer | Medium |
| [#21 · T4 · Test Explore loading, empty results and retry recovery](https://github.com/CherryPick-Student-Projects/SafarNamma/issues/21) | Testing Engineer | Hard |
| [#22 · D1 · Correct the clone instructions and test guide in the README](https://github.com/CherryPick-Student-Projects/SafarNamma/issues/22) | Developer Experience | Easy |
| [#23 · D2 · Document frontend and backend environment settings](https://github.com/CherryPick-Student-Projects/SafarNamma/issues/23) | Developer Experience | Easy |
| [#24 · D3 · Provide repeatable sample destinations for local development](https://github.com/CherryPick-Student-Projects/SafarNamma/issues/24) | Developer Experience | Medium |
| [#25 · D4 · Report frontend and backend test coverage in CI](https://github.com/CherryPick-Student-Projects/SafarNamma/issues/25) | Developer Experience | Medium |

## Coordinate overlapping work

- **#14 and #18** cover invalid and valid time formats respectively. Use separate test files.
- **#15 and #21** split client error handling from page tests. Start with loading and empty states while the retry UI is in review.
- **#16 and #3** address the client and server separately. Agree on filter behaviour before changing either interface.
- Teams editing Explore should post the component or section they plan to touch and update their branches before review.

If another team’s work blocks yours, link both issues in a comment and explain what you need from the maintainer.
