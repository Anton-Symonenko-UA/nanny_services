# Nanny Services: project spec

**Status:** ready-for-agent

This is the umbrella spec. It holds the decisions shared by every feature. Each feature has its own spec:

| Order | Feature | Spec | Depends on |
| --- | --- | --- | --- |
| 1 | Foundation | `.scratch/foundation/spec.md` | - |
| 2 | Nannies catalog | `.scratch/nannies-catalog/spec.md` | 1 |
| 3 | Auth | `.scratch/auth/spec.md` | 1 |
| 4 | Favorites | `.scratch/favorites/spec.md` | 2, 3 |
| 5 | Appointments | `.scratch/appointments/spec.md` | 2, 3 (shared modal) |
| 6 | Release | `.scratch/release/spec.md` | 1-5 |

Sources: [technical specification](https://docs.google.com/document/d/19ugM1gvOw81nCyALr4EZs3dmv6OfJm94VjupcytbnJY/edit), [Figma design](https://www.figma.com/design/McY7fNRzMosHxwc0lPoZVo/Nanny-Sevices--Copy-).

## Problem Statement

A parent who needs a nanny has no single place to compare nannies by price, rating, experience and reviews, keep a shortlist, and ask for a meeting.

The project is also graded coursework. It must meet the technical specification and pass mentor review, including all corrections, before the deadline.

## Solution

A web application with three pages: Home, Nannies and the private Favorites page. A parent browses and sorts nannies, reads reviews, registers, saves favorites, and sends a request for a personal meeting.

## User Stories

1. As a parent, I want to understand what the service offers on the Home page, so that I can decide whether to use it.
2. As a parent, I want to go from Home to the list of nannies in one click, so that I can start searching immediately.
3. As a parent, I want to sort and filter nannies, so that I can find a suitable one faster.
4. As a parent, I want to read details and reviews, so that I can judge whether to trust a nanny.
5. As a parent, I want to register and log in, so that the service remembers my choices.
6. As a registered parent, I want to save nannies to Favorites, so that I can return to them later.
7. As a parent, I want to request a meeting with a nanny, so that I can get to know them before hiring.
8. As a parent on a phone or tablet, I want every page to work on my screen, so that I do not need a computer.
9. As a mentor, I want to open a deployed site and a README, so that I can review the project without running it.
10. As a developer, I want every ticket to be verifiable after its commit, so that I find a fault close to its cause.

## Implementation Decisions

**Stack**

- Vite, React, TypeScript and React Router. No custom backend: Firebase is the API.
- Firebase Authentication (email and password) and Firebase Realtime Database.
- Runtime packages: `firebase`, `react-router`, `react-hook-form`, `yup`, `@hookform/resolvers`, `react-hot-toast`.
- Development packages: ESLint, Prettier, Vitest, Testing Library, jsdom.
- CSS Modules for styles. The modal and the dropdown are built in the project, without a UI library.
- Hosting: Vercel, with a fallback to the application entry page so that direct links to any route work.

**Data access**

- One data access module is the only code that talks to Firebase. The UI depends on its interface, never on the Firebase SDK.
- Its operations: get a page of nannies; get nannies by IDs; register; log in; log out; observe the current user; observe favorites; add or remove a favorite; create an appointment.

**Database and access**

| Path | Read | Write |
| --- | --- | --- |
| `nannies/{nannyId}` | everyone | nobody (console import only) |
| `users/{uid}/favorites/{nannyId}` = `true` | owner only | owner only |
| `appointments/{appointmentId}` | nobody | everyone, create only, with field validation |

- Nanny IDs are stable strings: `nanny-01` to `nanny-28`, in source file order. The source file has no IDs, and numeric keys would make Realtime Database treat the collection as an array.
- The security rules are stored in the repository and published by the project owner in the Firebase console.
- Everything not listed above is denied.

**Interface**

- One green theme, primary color `#103931`. Colors are CSS custom properties, so the palette can change in one place.
- Interface text is English, as in the design.
- Layout is fluid from 320px to 1440px. The design has desktop frames only, so the smaller layouts are ours: a burger menu and a single-column card.
- Markup is semantic and valid. All controls work from the keyboard and have accessible names.

**Configuration**

- Firebase settings come from environment variables. The repository contains `.env.example` with names only.
- The Firebase web API key is visible in the browser bundle by design. Security rules protect the data, not the key.

## Testing Decisions

- A good test checks what a user sees and does. It does not check component internals, state or CSS class names.
- There is one seam: the data access module. Tests render the application through its routes and replace that module with an in-memory implementation.
- The real Firebase project and its security rules are checked with `curl` against the Firebase REST API.
- One ticket equals one commit. Every ticket has a "Verify" section: the `curl` command, the expected response, and the browser steps.
- `curl` cannot prove visual or interactive behavior. The browser steps cover that part.
- `curl` commands read the database URL, API key and test account from environment variables. No values are written in tickets.
- There is no prior art: the repository has no code yet.

## Out of Scope

- A custom backend or Next.js API routes.
- A theme switcher.
- Pages for nannies to register or manage their profiles.
- Viewing, confirming or cancelling appointments; email notifications.
- Password reset, social login and email confirmation.
- Interface translations.
- Spam protection for appointments (App Check, CAPTCHA). Guests can create appointments, so junk records are an accepted risk.

## Further Notes

- The project owner creates the Firebase and Vercel projects in their own accounts.
- Commits are made only when the project owner asks for them.
