# 01: Quality review of the deployed site

**What to build:** A parent can complete every task on the deployed site on a phone, tablet or computer, with a mouse or keyboard. Every acceptance criterion of the course is checked, and the faults found are corrected.

**Blocked by:** favorites/03, appointments/01

**Status:** ready-for-agent

**Spec:** `.scratch/release/spec.md`

- [ ] No horizontal scrolling or overlap at 320, 375, 768, 1024 and 1440px on any page, with modals open and a card expanded
- [ ] Every task can be completed with the keyboard, with visible focus
- [ ] A markup validator finds no errors on the rendered pages
- [ ] The console has no application errors during a full journey
- [ ] The page has a title, description and icon
- [ ] Format, lint, type, test and build commands pass
- [ ] The code has no unnecessary comments
- [ ] Every requirement in the coverage table of the spec is checked and its result recorded in this ticket

## Verify

Repeat the "Verify" commands of all earlier tickets. Every result must match.

Browser: on the deployed site, go from Home to a sent appointment, and from registration to a favorite that remains after a refresh, with the console open.
