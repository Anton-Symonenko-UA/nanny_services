# 02: Log in and log out

**What to build:** A registered user logs in from the header, receives a clear message if the details are wrong, and logs out.

**Blocked by:** auth/01

**Status:** ready-for-agent

**Spec:** `.scratch/auth/spec.md`

- [ ] Log In opens a modal with email and password, built on the shared modal
- [ ] A successful login closes the modal and shows the user's name
- [ ] A wrong email and a wrong password show the same message, and entered data stays
- [ ] A network failure shows a general message
- [ ] Log out returns the guest buttons; a failed logout shows a message
- [ ] Login and logout are available in the burger menu
- [ ] Tests cover success, wrong details, network failure and logout

## Verify

```sh
login(){ jq -n --arg p "$1" '{email:env.TEST_EMAIL,password:$p,returnSecureToken:true}' |
  curl -s -o /dev/null -w "%{http_code}\n" -H 'Content-Type: application/json' -d @- \
  "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=$FIREBASE_API_KEY"; }
login "$TEST_PASSWORD"
login "wrong-password"
```

Expected: `200`, then `400`.

Browser: log in, refresh, log out. A wrong password makes the browser log a `400` response; this is expected.
