# 02: Favorites page

**What to build:** A logged-in user opens Favorites and sees their saved nannies as the same cards as in the catalog. A nanny removed with the heart disappears immediately.

**Blocked by:** favorites/01, auth/03

**Status:** ready-for-agent

**Spec:** `.scratch/favorites/spec.md`

- [x] The page shows only the user's saved nannies, ordered A to Z
- [x] Cards have the same content and behavior as in the catalog
- [x] Removing a favorite removes its card immediately
- [x] If the removal is rejected, the card returns and a message appears
- [x] With no favorites, the page shows a message and a link to Nannies
- [x] Loading and error states are visible, and the error state has a retry button
- [x] Tests cover content, removal, rejected removal, the empty state, and error with retry

## Verify

Set `TOKEN` and `F` as in favorites/01. Run before and after removing one nanny on the page.

```sh
curl -s "$F.json?auth=$TOKEN" | jq -c 'keys? // []'
```

Expected: the IDs match the cards on the page, and the second result has one ID fewer.

Browser: save two nannies, open Favorites, remove both and check the empty message.
