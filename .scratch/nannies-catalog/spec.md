# Nannies catalog

**Status:** ready-for-agent
**Parent:** `.scratch/nanny-services/spec.md`

## Problem Statement

A parent wants to compare nannies, but the Nannies page is empty and the database has no data.

## Solution

The Nannies page shows cards from the database, three at a time. A parent can sort and filter the list, load more cards, and expand a card to read details and reviews.

## User Stories

1. As a parent, I want to see nannies as cards, so that I can compare them.
2. As a parent, I want each card to show the photo, name, location, rating and hourly price, so that I see the key facts first.
3. As a parent, I want each card to show age, experience, kids' age, characters, education and a description, so that I can judge suitability.
4. As a parent, I want to see three cards at first, so that the page loads quickly.
5. As a parent, I want a "Load more" button, so that I can see the next three nannies.
6. As a parent, I want "Load more" to disappear at the end of the list, so that I know there are no more nannies.
7. As a parent, I want to sort by name from A to Z or from Z to A, so that I can find a nanny by name.
8. As a parent, I want to see nannies cheaper or more expensive than $10, so that I can match my budget.
9. As a parent, I want to sort by the highest or lowest rating, so that I can use other parents' opinions.
10. As a parent, I want "Show all", so that I can remove the sorting and filter.
11. As a parent, I want the list to start again when I change the filter, so that results are not mixed.
12. As a parent, I want a clear message when nothing matches, so that I do not think the page is broken.
13. As a parent, I want "Read more" to show reviews with the reviewer's name and rating, so that I can decide whom to trust.
14. As a parent, I want to see that data is loading, so that I know the page is working.
15. As a parent, I want an error message and a retry button when loading fails, so that I can continue.
16. As a parent on a phone, I want cards in one column, so that I can read them without horizontal scrolling.
17. As a keyboard user, I want to operate the filter and "Read more" without a mouse, so that I can use the catalog.

## Implementation Decisions

**Data**

- The collection has 28 nannies with the fields `name`, `avatar_url`, `birthday`, `experience`, `reviews`, `education`, `kids_age`, `price_per_hour`, `location`, `about`, `characters`, `rating`. Each review has `reviewer`, `rating` and `comment`.
- The seed file is the course file converted to an object with keys `nanny-01` to `nanny-28`. Values are not changed.
- The seed is imported at the `nannies` path. An import at the database root would replace all data, including `users` and `appointments`.
- The database rules define indexes on `name`, `price_per_hour` and `rating`.

**Filter options**

The dropdown holds one selected option at a time, as in the design. The default is "A to Z".

| Option | Result | Order |
| --- | --- | --- |
| A to Z | all | name, ascending |
| Z to A | all | name, descending |
| Less than 10$ | price below 10 | price, ascending |
| Greater than 10$ | price above 10 | price, ascending |
| Popular | all | rating, highest first |
| Not popular | all | rating, lowest first |
| Show all | all | nanny ID |

- All seed prices are from 15 to 21. "Less than 10$" is therefore always empty, and shows "No nannies found". The labels stay as in the design by decision.

**Paging**

- Every "Load more" click sends a new database query. The full collection is never loaded and cut on the client.
- The database does the sorting and price filtering.
- The position in the list is the last shown sort value plus the nanny ID. The value alone is not enough, because many ratings and prices are equal.
- Realtime Database sorts only in ascending order. Descending pages are read from the end and reversed.
- Each query asks for one extra record to learn whether more exist. The extra record is not shown.
- A response for a filter that is no longer selected is ignored.

**Card**

- Age is calculated in full years from `birthday`, so it differs from the design.
- The rating comes from data. The design shows 4.5 on every card.
- Characters are shown with a capital first letter.
- The green dot on the photo is decorative. No online status exists in the data.
- "Read more" shows the reviews and the "Make an appointment" button. The "Read more" button then disappears, as in the design. Several cards can be open at once.
- The heart is added in the Favorites feature, and the appointment button in the Appointments feature.
- If a photo does not load, a neutral placeholder is shown.

## Testing Decisions

- Tests render the Nannies page with the in-memory data access module and check: three cards at first, three more after "Load more", no button at the end, order for each option, the empty message, reset on filter change, expanded reviews, error and retry.
- The in-memory module must follow the same ordering rules, including equal values.
- API checks use public reads of the `nannies` path. Expected results from the seed:

| Check | Expected |
| --- | --- |
| Number of nannies | 28 |
| First three by name | `nanny-25`, `nanny-15`, `nanny-01` |
| Last three by name | `nanny-16`, `nanny-21`, `nanny-06` |
| Three lowest ratings | `nanny-01`, `nanny-02`, `nanny-05` |
| Three highest ratings | `nanny-28`, `nanny-22`, `nanny-21` |
| Price up to 10 | empty |
| Write without a token | permission denied |

- The REST API returns an object whose key order is not guaranteed. Checks compare the set of IDs, or sort the result first.
- With 28 nannies, the tenth page has one card.

## Out of Scope

- Combining a sort with a price filter.
- Search by name or city, and a free price range.
- Keeping the selected filter in the page address.
- Correcting source data, such as "Odesa" and "Odessa".

## Further Notes

- The project owner creates the Firebase project, imports the seed and publishes the rules.
- Photos are hosted on the course server. If that server is unavailable, placeholders are shown and the browser logs errors.
