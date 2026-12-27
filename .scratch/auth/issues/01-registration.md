# 01: Registration

**What to build:** A guest registers in a modal, is logged in immediately, sees their name in the header, and is still logged in after a refresh.

**Blocked by:** nannies-catalog/01 (it creates the Firebase project)

**Status:** ready-for-agent

**Spec:** `.scratch/auth/spec.md`

- [ ] Registration opens a modal with name, email and password
- [ ] The modal closes by the cross, a backdrop click and Esc; it holds focus, returns it after closing, and locks page scrolling
- [ ] Validation follows the spec, with a message next to each field
- [ ] The password can be shown and hidden
- [ ] After success the modal closes, and the header shows the name and Log out instead of the guest buttons
- [ ] An email already in use and a general failure show clear messages, and entered data stays
- [ ] The submit button is disabled during the request
- [ ] After a refresh the user is still logged in, and guest buttons do not flash
- [ ] Log out works, so that registration can be tested again
- [ ] Tests cover success, validation, a used email, the closing methods and a restored session

## Owner steps

- Enable the email and password provider; register the test account through the form (`Anton.md`, step 4)

## Verify

```sh
jq -n '{email:env.TEST_EMAIL,password:env.TEST_PASSWORD,returnSecureToken:true}' |
  curl -s -H 'Content-Type: application/json' -d @- \
  "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=$FIREBASE_API_KEY" |
  jq '{email, displayName, hasToken: (.idToken != null)}'
```

Expected: the test email, the name entered in the form, and `hasToken: true`. The token itself is not printed.

Browser: register, refresh, log out. Try the same email again.
