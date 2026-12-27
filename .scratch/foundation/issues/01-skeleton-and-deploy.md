# 01: Application skeleton and deployment

**What to build:** A live site where Home, Nannies and Favorites open by address, and an unknown address shows a "not found" page with a link to Home. A developer can run the format, lint, type, test and build commands.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

**Spec:** `.scratch/foundation/spec.md`

- [ ] Home, Nannies and Favorites render placeholder content at `/`, `/nannies` and `/favorites`
- [ ] An unknown address shows the "not found" page with a link to Home
- [ ] Direct opening and refresh work for every route on the deployed site
- [ ] Format, lint, type, test and build commands exist and pass
- [ ] Tests render the application at a route; each route and the "not found" page have a test
- [ ] `.env.local`, `.env.checks` and other secret environment files are ignored by Git; `.env.example` is not

## Owner steps

- Connect the repository to Vercel after the first push (`Anton.md`, step 1)

## Verify

```sh
for p in / /nannies /favorites; do curl -s -o /dev/null -w "$p %{http_code}\n" "$SITE_URL$p"; done
```

Expected: `200` for each route. This proves hosting and the route fallback only.

Browser: open each route and an unknown address, refresh each one, and check that the console has no errors.
