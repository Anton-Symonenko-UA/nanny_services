# 02: Load more

**What to build:** A parent clicks "Load more" and gets the next three nannies from the database. The button disappears when the list ends.

**Blocked by:** nannies-catalog/01

**Status:** done

**Spec:** `.scratch/nannies-catalog/spec.md`

- [x] Each click sends a new database query and adds three cards below the existing ones
- [x] No nanny is missing or repeated across all pages
- [x] The tenth page adds one card and the button disappears
- [x] The button is disabled while a page loads
- [x] A failed page keeps the existing cards and can be retried
- [x] Tests cover the next page, the end of the list, and a failed page

## Verify

```sh
curl -s "$FIREBASE_DB_URL/nannies.json?orderBy=%22%24key%22&startAt=%22nanny-04%22&limitToFirst=3" | jq 'keys'
```

Expected: `nanny-04`, `nanny-05`, `nanny-06`.

Browser: with the Network panel open, click to the end. Database traffic can use one WebSocket, so check its messages. There are 28 cards in total.
