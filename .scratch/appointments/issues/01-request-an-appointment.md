# 01: Request an appointment

**What to build:** A parent, with or without an account, opens "Make an appointment" on an expanded card, completes the form for that nanny, and receives a confirmation. The request is saved in the database and cannot be read through the site.

**Blocked by:** nannies-catalog/04, auth/01 (shared modal)

**Status:** ready-for-agent

**Spec:** `.scratch/appointments/spec.md`

- [ ] The expanded card has "Make an appointment", which opens the shared modal with that nanny's photo and name
- [ ] The form has all fields from the spec table, and each rule shows a message next to its field
- [ ] Meeting time is chosen from 30-minute steps from 08:00 to 20:00, by mouse or keyboard
- [ ] Esc closes an open time list first, and the modal only on the next press
- [ ] After success the modal closes and a notification appears
- [ ] After a failure the modal stays open with the data and a message
- [ ] The submit button is disabled during the request, so one request creates one record
- [ ] The modal fits and scrolls at 320px
- [ ] Rules allow only creation, require every field within limits, check that the nanny exists and that `createdAt` is server time, and reject other fields
- [ ] Tests cover validation, success, failure, double send, the time list and closing

## Owner steps

- Publish the updated rules (`Anton.md`, step 6)

## Verify

```sh
A="$FIREBASE_DB_URL/appointments"
B='{"nannyId":"nanny-01","address":"Test street 1","phone":"+380000000000","childAge":"3 years","meetingTime":"09:30","email":"test@example.com","parentName":"Test Parent","comment":"API check","createdAt":{".sv":"timestamp"}}'
code(){ curl -s -o /dev/null -w "%{http_code}\n" "$@"; }
ID=$(curl -s -X POST -d "$B" "$A.json" | jq -r .name); echo "$ID"
code -X POST -d "$(jq -c 'del(.phone)' <<<"$B")" "$A.json"
code -X POST -d "$(jq -c '.extra="x"' <<<"$B")" "$A.json"
code -X POST -d "$(jq -c '.nannyId="nanny-99"' <<<"$B")" "$A.json"
code "$A.json"
code -X PUT -d "$B" "$A/$ID.json"
code -X DELETE "$A/$ID.json"
```

Expected: a new ID, then `401` six times. One test record stays in the database.

Browser: send a request as a guest and find it in the Firebase console. Go offline and check the failure message.
