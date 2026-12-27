# 02: Header and Home page

**What to build:** A parent sees the finished Home page in the green theme, goes to Nannies with "Get started", and moves around the site with the header. On a phone, navigation is in a burger menu.

**Blocked by:** foundation/01

**Status:** ready-for-agent

**Spec:** `.scratch/foundation/spec.md`

- [ ] Home matches the design: headline, slogan, "Get started", photo, static "Experienced nannies 15,000" badge
- [ ] "Get started" opens Nannies
- [ ] The header lies over the hero on Home and is a solid bar on other pages
- [ ] The header has Home and Nannies links and marks the current page
- [ ] Log In and Registration buttons are visible; their behavior comes in the Auth feature
- [ ] The burger menu opens and closes by click and by keyboard, and closes after navigation
- [ ] Theme colors are defined in one place
- [ ] There is no horizontal scrolling from 320px to 1440px
- [ ] Tests cover Home content, the "Get started" transition and the burger menu

## Owner steps

- Provide the hero photo and icons, or allow the agent to export them (`Anton.md`, step 2)

## Verify

```sh
curl -s -o /dev/null -w "%{http_code}\n" "$SITE_URL/"
```

Expected: `200`.

Browser: compare Home with the design at 1440px; check 320, 375 and 768px; use the menu with the keyboard only.
