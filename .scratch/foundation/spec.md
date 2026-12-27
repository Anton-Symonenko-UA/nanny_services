# Foundation

**Status:** ready-for-agent
**Parent:** `.scratch/nanny-services/spec.md`

## Problem Statement

There is no application yet. A parent cannot open the site, and a developer has no base on which to build and verify features.

## Solution

A deployed application with the green theme, a shared header, working routes and a finished Home page. Every later feature is added to a site that is already live.

## User Stories

1. As a parent, I want to see the service name, a headline and a slogan on Home, so that I understand what the service does.
2. As a parent, I want a "Get started" link, so that I can go directly to the Nannies page.
3. As a parent, I want a header with navigation on every page, so that I can move around the site.
4. As a parent, I want the current page marked in the navigation, so that I know where I am.
5. As a parent, I want to open or refresh any page by its address, so that links I save keep working.
6. As a parent, I want an unknown address to show a clear "not found" page with a link to Home, so that I am not stuck.
7. As a parent on a phone, I want a burger menu, so that navigation fits my screen.
8. As a keyboard user, I want to open, use and close the menu without a mouse, so that I can use the site.
9. As a developer, I want formatting, lint, type and test commands, so that I can check each change the same way.
10. As a developer, I want a list of required environment variables, so that I can configure the project without asking.
11. As a mentor, I want a public address from the first feature, so that I can follow progress.

## Implementation Decisions

- Routes: Home (`/`), Nannies (`/nannies`), Favorites (`/favorites`), and a not-found page. Nannies and Favorites are simple placeholders until their features are built.
- Home follows the design: a rounded hero split into a green text side and a photo side.
- Home text: "Make Life Easier for the Family:", "Find Babysitters Online for All Occasions", "Get started".
- The "Experienced nannies 15,000" badge is static. No data exists for it.
- On Home the header lies over the hero. On other pages it is a solid green bar.
- The header shows Home and Nannies to everyone, and Log In and Registration buttons to guests. The buttons get their behavior in the Auth feature.
- The Favorites link appears only for a logged-in user, so it is added in the Auth feature.
- Theme colors, spacing and radii are CSS custom properties.
- Below the tablet breakpoint the header becomes a burger menu, and the hero sides stack.
- The host returns the application entry page for every route that is not a file.

## Testing Decisions

- Tests render the application at a route and check visible results: Home content, the "Get started" transition, the not-found page, the burger menu.
- API check: a request to the deployed site returns `200` for `/`, `/nannies` and `/favorites`.
- A `200` proves only that hosting and the route fallback work. It does not prove that the page rendered, so a browser check is also required.
- No prior art: this feature creates the test setup.

## Out of Scope

- Firebase connection, data, login and forms.
- The two other palettes from the design.

## Further Notes

- The hero photo and icons must be exported from Figma.
- The font looks like Helvetica Neue. Confirm it in Figma before implementation. If it has no free web license, use a system font stack.
- The project owner must connect the repository to Vercel.
