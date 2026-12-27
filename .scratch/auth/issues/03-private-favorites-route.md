# 03: Private Favorites route

**What to build:** A logged-in user opens Favorites from the header. A guest who opens its address is sent to Home.

**Blocked by:** auth/02

**Status:** done

**Spec:** `.scratch/auth/spec.md`

- [x] The Favorites link is visible only to a logged-in user
- [x] A guest who opens Favorites is redirected to Home
- [x] A logged-in user who refreshes Favorites stays there
- [x] While the user state is unknown, there is no redirect
- [x] Logging out on Favorites leads to Home
- [x] Tests cover the unknown, guest and logged-in states, and logout

## Verify

```sh
curl -s -o /dev/null -w "%{http_code}\n" "$SITE_URL/favorites"
```

Expected: `200`. The redirect runs in the browser, so this command cannot prove it.

Browser: open `/favorites` as a guest, then as a logged-in user; refresh; log out.
