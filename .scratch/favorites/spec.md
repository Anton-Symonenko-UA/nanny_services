# Favorites

**Status:** ready-for-human
**Parent:** `.scratch/nanny-services/spec.md`

## Problem Statement

A parent who finds several suitable nannies cannot save them, and must search for them again on the next visit.

## Solution

A logged-in user marks nannies with a heart. The choice is kept in their account and shown on the private Favorites page.

## User Stories

1. As a logged-in user, I want to add a nanny to Favorites with the heart, so that I can find them later.
2. As a logged-in user, I want the heart to change color, so that I see which nannies I saved.
3. As a logged-in user, I want a second click to remove the nanny, so that my list stays current.
4. As a logged-in user, I want hearts to stay the same after a refresh, so that I can rely on my list.
5. As a logged-in user, I want my favorites on another device, so that I can continue there.
6. As a logged-in user, I want a page with only my saved nannies, so that I can compare them.
7. As a logged-in user, I want the same cards, filter and "Load more" on Favorites, so that I do not learn a new page.
8. As a logged-in user, I want a removed card to disappear from Favorites immediately, so that the page is correct.
9. As a logged-in user, I want a clear message and a link to Nannies when my list is empty, so that I know what to do.
10. As a logged-in user, I want the heart to return to its earlier state and a message to appear when saving fails, so that I am not misled.
11. As a guest, I want a message that Favorites is for authorized users only, so that I understand why the heart did not change.
12. As a user of a shared device, I want hearts cleared after logout, so that the next person does not see my choice.
13. As a logged-in user, I want nobody else to read my list, so that my choice is private.
14. As a screen reader user, I want the heart to announce its action and state, so that I can use it.

## Implementation Decisions

- A favorite is stored as `true` at `users/{uid}/favorites/{nannyId}`. Removing it deletes the record.
- Rules: only the owner reads and writes; the value must be `true`; the nanny must exist; no other data is allowed under a user.
- The application observes the user's favorites while they are logged in. The heart changes immediately and returns to the stored state if the write is rejected.
- The heart state is not shown as "not saved" while favorites are still loading; the heart is inactive until then.
- A guest's click shows a push notification. Nothing is written.
- Favorites loads the saved IDs, then the nannies with those IDs. Sorting, price filtering and paging by three are done on the client, because Realtime Database cannot query a set of IDs. "Load more" here shows the next three cards and needs no new query.
- Filter options, order and equal-value rules are the same as in the catalog. The default is "A to Z".
- When a card is removed, the next saved card takes its place in the visible portion.
- There are two different empty messages: no favorites at all, and no favorites that match the filter.

## Testing Decisions

- Tests use the in-memory data access module and check: add, remove, state after the application starts again, rejected write, guest message, Favorites content, removal on Favorites, filter, paging, both empty messages, and clearing after logout.
- API checks with the test account:
  - reading own favorites with a token returns the saved IDs;
  - the same read without a token is denied;
  - reading another user's path is denied;
  - writing an unknown nanny ID or a value other than `true` is denied.

## Out of Scope

- Saving favorites for guests.
- Notes, folders and sharing of favorites.

## Further Notes

- The project specification says "Load more" makes a database request. That requirement is for the Nannies page, where it is met.
