# Auth

**Status:** ready-for-agent
**Parent:** `.scratch/nanny-services/spec.md`

## Problem Statement

The service cannot recognize a parent, so it cannot keep anything personal for them.

## Solution

A parent can register, log in, stay logged in after a refresh, and log out. The forms open in modals over the current page.

## User Stories

1. As a guest, I want to register with my name, email and password, so that I get my own account.
2. As a guest, I want to log in with my email and password, so that I can use my account.
3. As a guest, I want to be logged in immediately after registration, so that I do not enter my data twice.
4. As a guest, I want a message next to each incorrect field, so that I know what to correct.
5. As a guest, I want to show or hide my password, so that I can check what I typed.
6. As a guest, I want a clear message when the email is already registered, so that I know to log in.
7. As a guest, I want a clear message when the email or password is wrong, so that I can try again.
8. As a guest, I want my entered data to stay after an error, so that I do not type it again.
9. As a guest, I want the button disabled while the request runs, so that I do not send it twice.
10. As a guest, I want to close the modal with the cross, a click on the backdrop, or Esc, so that I can return to the page.
11. As a keyboard user, I want focus to stay in the open modal and return after closing, so that I do not lose my place.
12. As a logged-in user, I want to see my name in the header, so that I know which account is active.
13. As a logged-in user, I want to stay logged in after a refresh, so that I do not log in on every visit.
14. As a logged-in user, I want to log out, so that others on this device cannot use my account.
15. As a logged-in user, I want a Favorites link in the header, so that I can open my private page.
16. As a guest, I want to be sent to Home when I open Favorites by address, so that I do not see a broken page.
17. As a logged-in user, I want a refresh on Favorites to keep me there, so that the page does not send me away by mistake.

## Implementation Decisions

- Firebase Authentication with email and password. The user's name is kept in the Firebase Auth profile, not in the database.
- After registration the name must appear in the header without a refresh.
- The session is kept in the browser between visits.
- The user state has three values: unknown, guest, logged in. While it is unknown, the application does not redirect and does not show guest buttons.
- Favorites is a private route. A guest is redirected to Home. Logging out on Favorites also leads to Home.
- One shared modal component supports closing by cross, backdrop and Esc, locks page scrolling, holds focus, and returns focus after closing. Appointments uses the same component.
- Forms use react-hook-form with yup. All fields are required.

| Form | Field | Rule |
| --- | --- | --- |
| Registration | Name | 2 to 50 characters after trimming |
| Registration, Log In | Email | valid email |
| Registration | Password | at least 6 characters (the Firebase minimum) |
| Log In | Password | not empty |

- A failed login shows one common message for a wrong email and a wrong password. Firebase does not separate them by default.
- Other errors, such as no network, show a general message.
- Modal titles and texts follow the design: "Registration" with "Sign Up", "Log In" with "Log In".

## Testing Decisions

- Tests use the in-memory data access module and check: successful registration and login, the name in the header, validation messages, error messages with kept data, all three ways to close the modal, logout, and the private route for all three user states.
- API checks use the Firebase Authentication REST API and a test account:
  - login with the correct password returns `200` and a token;
  - login with a wrong password returns `400`;
  - a token lookup returns the account's email and name.
- The test account is created through the application's own registration form. Its email and password are kept in environment variables, never in tickets.

## Out of Scope

- Password reset, email confirmation, social login, account editing and deletion.
- Links between the login and registration modals. The design has none.

## Further Notes

- The project owner must enable the email and password provider in the Firebase console.
- A failed login makes the browser itself log the `400` response in the console. Application code cannot prevent this. It is not an application error.
