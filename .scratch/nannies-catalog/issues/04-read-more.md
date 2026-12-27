# 04: Read more

**What to build:** A parent expands a card and reads reviews from other parents.

**Blocked by:** nannies-catalog/01

**Status:** ready-for-agent

**Spec:** `.scratch/nannies-catalog/spec.md`

- [ ] "Read more" shows every review with the reviewer's initial, name, rating and comment
- [ ] "Read more" disappears after the card is expanded, as in the design
- [ ] Several cards can be open at the same time
- [ ] Keyboard focus is not lost when the button disappears
- [ ] Tests cover opening one card and opening two cards

## Verify

```sh
curl -s "$FIREBASE_DB_URL/nannies/nanny-01/reviews.json" | jq -r '.[].reviewer'
```

Expected: `Olga K.` and `Petr S.`.

Browser: expand Anna Shevchenko and compare the reviews with the response and the design.
