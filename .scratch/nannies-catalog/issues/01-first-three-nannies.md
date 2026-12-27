# 01: First three nannies from the database

**What to build:** A parent opens Nannies and sees the first three nannies, A to Z, as complete cards loaded from the database. While data loads, or if loading fails, the page says so.

**Blocked by:** foundation/02

**Status:** ready-for-agent

**Spec:** `.scratch/nannies-catalog/spec.md`

- [ ] The seed file has 28 nannies with keys `nanny-01` to `nanny-28`, in source order, with unchanged values
- [ ] The rules file allows public reads of nannies, denies everything else, and has indexes on `name`, `price_per_hour` and `rating`
- [ ] The data access module is the only code that uses the Firebase SDK
- [ ] The required environment variables are listed by name in `.env.example`
- [ ] The page shows three cards ordered by name
- [ ] A card shows photo, name, location, rating, price, age, experience, kids' age, characters, education and description
- [ ] Age is calculated in full years from `birthday`
- [ ] A photo that does not load is replaced by a placeholder
- [ ] Loading and error states are visible, and the error state has a retry button
- [ ] Tests use the in-memory data access module and cover cards, age, error and retry

## Owner steps

- Create the Firebase project, import the seed, publish the rules, set the environment variables (`Anton.md`, step 3)

## Verify

```sh
curl -s "$FIREBASE_DB_URL/nannies.json?shallow=true" | jq length
curl -s "$FIREBASE_DB_URL/nannies.json?orderBy=%22name%22&limitToFirst=3" | jq 'keys'
curl -s -o /dev/null -w "%{http_code}\n" -X PUT -d '{"name":"x"}' "$FIREBASE_DB_URL/nannies/nanny-99.json"
curl -s -o /dev/null -w "%{http_code}\n" "$FIREBASE_DB_URL/.json"
```

Expected: `28`; the set `nanny-01`, `nanny-15`, `nanny-25`; `401`; `401`.

Browser: Nannies shows Anastasiia Dziuba, Anastasiia Zinchenko, Anna Shevchenko, in this order. Go offline, reload the data and check the error state.
