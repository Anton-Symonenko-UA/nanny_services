# Appointments

**Status:** ready-for-agent
**Parent:** `.scratch/nanny-services/spec.md`

## Problem Statement

A parent who has chosen a nanny has no way to ask for a personal meeting.

## Solution

"Make an appointment" on an expanded card opens a modal form for that nanny. A valid request is saved in the database, and the parent sees a confirmation.

## User Stories

1. As a parent, I want to open the request form from a nanny's card, so that I do not search for the nanny again.
2. As a parent, I want to see the nanny's photo and name in the form, so that I know whom I am asking.
3. As a parent, I want to enter my address, phone, child's age, meeting time, email, name and a comment, so that the nanny has the necessary information.
4. As a parent, I want to choose a time from a list, so that I do not type it.
5. As a parent, I want a message next to each incorrect field, so that I can correct it.
6. As a parent, I want a confirmation after sending, so that I know the request was accepted.
7. As a parent, I want my data to stay in the form if sending fails, so that I can try again.
8. As a parent, I want the button disabled while sending, so that I do not send two requests.
9. As a parent, I want to close the form with the cross, a click on the backdrop, or Esc, so that I can return to the list.
10. As a guest, I want to send a request without an account, so that I can contact a nanny quickly.
11. As a parent, I want nobody to read my contact data through the site, so that it stays private.
12. As a parent on a phone, I want the form to fit and scroll on my screen, so that I can complete it.
13. As a keyboard user, I want to choose the time with the keyboard, so that I can complete the form.

## Implementation Decisions

- The form is available to guests and logged-in users. It uses the shared modal from Auth.
- Forms use react-hook-form with yup. All fields are required.

| Field | Stored as | Rule |
| --- | --- | --- |
| Address | `address` | 3 to 200 characters |
| Phone | `phone` | `+380` and 9 digits |
| Child's age | `childAge` | 1 to 30 characters, free text, so that months are possible |
| Meeting time | `meetingTime` | a value from the time list, `HH:MM` |
| Email | `email` | valid email, up to 254 characters |
| Father's or mother's name | `parentName` | 2 to 50 characters |
| Comment | `comment` | 1 to 1000 characters |

- `nannyId` and `createdAt` (server time) are added to every record.
- Times are every 30 minutes from 08:00 to 20:00. The design shows only the 30-minute step, so the range is our choice.
- There is no date field, because the design has none.
- Rules: anyone can create a record; nobody can read, change or delete one through the API; all fields above must be present and within limits; `nannyId` must exist; `createdAt` must equal server time; other fields are rejected.
- Email in the rules is checked for basic shape and length only. The form has the stricter check.
- After success the modal closes and a push notification appears. After an error the modal stays open with the data.

## Testing Decisions

- Tests use the in-memory data access module and check: the nanny shown in the form, required fields and formats, a successful request with the correct data, a failed request with kept data, prevention of a double send, and closing the modal.
- API checks:
  - creating a valid record without a token returns `200` and a new ID;
  - a record with a missing field, an extra field or an unknown nanny is denied;
  - reading `appointments` is denied;
  - changing the created record is denied.
- API checks use invented contact data. Each successful check leaves one record, which the project owner can delete in the Firebase console.

## Out of Scope

- A date field, availability of nannies and prevention of double booking.
- A list of the parent's own requests.
- Email or SMS notifications.
- Spam protection.

## Further Notes

- The project owner reads requests in the Firebase console.
