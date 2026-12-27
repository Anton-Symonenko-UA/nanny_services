# Release

**Status:** ready-for-agent
**Parent:** `.scratch/nanny-services/spec.md`

## Problem Statement

Finished features do not guarantee that the project will be accepted. The mentor checks responsiveness, valid markup, a clean console, the README and the deployed site.

## Solution

A final review of the deployed site against every acceptance criterion, correction of the faults found, and a complete README.

## User Stories

1. As a mentor, I want a README that explains the project, so that I understand it before opening the code.
2. As a mentor, I want links to the design, the technical specification and the live site, so that I can compare them.
3. As a mentor, I want setup instructions, so that I can run the project locally.
4. As a mentor, I want no errors in the console during normal use, so that the criterion is met.
5. As a mentor, I want valid, semantic HTML, so that the criterion is met.
6. As a mentor, I want formatted code without unnecessary comments, so that I can read it easily.
7. As a parent on a 320px phone, I want no horizontal scrolling, so that I can use every page.
8. As a parent on a tablet, I want a layout suited to its width, so that the page is easy to read.
9. As a keyboard user, I want visible focus and a logical order, so that I can complete every task.
10. As a developer, I want one list of all API checks, so that I can repeat them after each deployment.

## Implementation Decisions

- Responsive work is done inside each feature. This feature only checks it and corrects faults.
- Widths to check: 320, 375, 768, 1024 and 1440px, on every page, with each modal open and with a card expanded.
- The README contains: purpose, features, main technologies, design link, technical specification link, live site link, local setup, environment variable names, database structure and access rules, API checks.
- The README is in English.
- The page has a title, a description and an icon.

## Testing Decisions

- All automated tests, lint, type and formatting checks pass, and the production build succeeds.
- All API checks from the earlier features are repeated against the live Firebase project, and the route checks against the deployed site.
- Manual check on the deployed site: a full journey from Home to a sent appointment, and from registration to a favorite that remains after a refresh, with the console open.
- HTML is checked with a markup validator on the rendered page. The page source alone is nearly empty in a client-rendered application.

## Out of Scope

- New features and visual changes that are not in the design.
- Search engine optimization beyond the title and description.

## Further Notes

- Coursework is accepted only after all mentor corrections are complete before the deadline. Leave time for a correction round.
- The browser logs a `400` response after a failed login. See the Auth spec.

### Coverage of the technical specification

| Requirement | Feature |
| --- | --- |
| Home page; React Router (optional task) | Foundation |
| 1. Firebase authorization | Auth |
| 2. Registration and login forms, modal closing | Auth |
| 3. Nannies collection | Nannies catalog |
| 4. Nanny card | Nannies catalog |
| 5. Three cards and Load more | Nannies catalog |
| 6, 7, 8. Heart, persistence, removal | Favorites |
| 9. Read more | Nannies catalog |
| 10, 11. Appointment form, modal closing | Appointments |
| 12. Private Favorites page | Auth (access), Favorites (content) |
| Responsive layout, console, README, deployment | Foundation, Release |
