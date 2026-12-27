# 03: Filter and sort

**What to build:** A parent chooses one of seven options in the dropdown, and the list starts again with matching nannies in the correct order.

**Blocked by:** nannies-catalog/02

**Status:** ready-for-agent

**Spec:** `.scratch/nannies-catalog/spec.md`

- [ ] Options: A to Z (default), Z to A, Less than 10$, Greater than 10$, Popular, Not popular, Show all
- [ ] Each option gives the result and order from the spec table
- [ ] The database does the sorting and price filtering
- [ ] "Load more" works for every option without missing or repeated nannies, including equal ratings and prices
- [ ] A change of option shows the first three results again
- [ ] A late response for an earlier option does not change the list
- [ ] An empty result shows "No nannies found" and no "Load more"
- [ ] The dropdown works with the keyboard and announces its state
- [ ] Tests cover each option, reset, empty result and a late response

## Verify

```sh
q(){ curl -s "$FIREBASE_DB_URL/nannies.json?orderBy=%22$1%22&$2" | jq -c 'keys'; }
q name limitToLast=3
q rating limitToFirst=3
q rating limitToLast=3
q price_per_hour limitToFirst=3
q price_per_hour endAt=10
```

Expected sets, in order of the commands:

1. `nanny-06`, `nanny-16`, `nanny-21`
2. `nanny-01`, `nanny-02`, `nanny-05`
3. `nanny-21`, `nanny-22`, `nanny-28`
4. `nanny-01`, `nanny-02`, `nanny-04`
5. empty

Browser: Popular starts with Tetyana Marchenko, Svitlana Bondarenko, Viktoria Tkachenko. Load all pages of Popular and count 28 cards.
