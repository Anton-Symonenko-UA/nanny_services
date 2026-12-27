# 03: Filter and Load more on Favorites

**What to build:** A user with many favorites uses the same dropdown and "Load more" on Favorites as in the catalog.

**Blocked by:** favorites/02, nannies-catalog/03

**Status:** ready-for-agent

**Spec:** `.scratch/favorites/spec.md`

- [ ] The same seven options give the same order as in the catalog, including equal values
- [ ] Three cards are shown at first; "Load more" shows three more and disappears at the end
- [ ] A change of option shows the first three results again
- [ ] After a removal, the next saved card fills the visible portion
- [ ] A filter with no matches shows "No nannies found", which differs from the message for no favorites
- [ ] Tests cover order, paging, reset, removal and both empty messages

## Verify

Set `TOKEN` and `F` as in favorites/01. Save `nanny-01`, `nanny-02`, `nanny-15`, `nanny-25` and `nanny-28`.

```sh
curl -s "$F.json?auth=$TOKEN" | jq -c 'keys'
```

Expected: these five IDs.

Browser: A to Z shows 25, 15, 01, then 02 and 28 after "Load more". Popular shows 28, 15, 25 first.
