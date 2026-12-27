# 01: Add and remove a favorite with the heart

**What to build:** A logged-in user clicks the heart on a nanny card to save or remove the nanny, and the state remains after a refresh. A guest sees a message that Favorites is for authorized users only.

**Blocked by:** nannies-catalog/01, auth/02

**Status:** ready-for-agent

**Spec:** `.scratch/favorites/spec.md`

- [ ] A click saves the nanny and fills the heart; a second click removes it
- [ ] The state remains after a refresh and after a new login
- [ ] The heart is inactive while favorites load
- [ ] If the write is rejected, the heart returns to its earlier state and a message appears
- [ ] A guest's click shows a push notification and writes nothing
- [ ] Hearts are cleared after logout
- [ ] The heart has an accessible name and a pressed state
- [ ] Rules allow only the owner to read and write, only the value `true`, only existing nannies, and no other user data
- [ ] Tests cover add, remove, restored state, rejected write, guest and logout

## Owner steps

- Publish the updated rules (`Anton.md`, step 5)

## Verify

Save `nanny-01` in the browser first.

```sh
AUTH=$(jq -n '{email:env.TEST_EMAIL,password:env.TEST_PASSWORD,returnSecureToken:true}' |
  curl -s -H 'Content-Type: application/json' -d @- \
  "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=$FIREBASE_API_KEY")
TOKEN=$(jq -r .idToken <<<"$AUTH"); USER_ID=$(jq -r .localId <<<"$AUTH")
F="$FIREBASE_DB_URL/users/$USER_ID/favorites"
code(){ curl -s -o /dev/null -w "%{http_code}\n" "$@"; }
curl -s "$F.json?auth=$TOKEN"; echo
code "$F.json"
code "$FIREBASE_DB_URL/users/someone-else/favorites.json?auth=$TOKEN"
code -X PUT -d true "$F/nanny-99.json?auth=$TOKEN"
code -X PUT -d '"yes"' "$F/nanny-02.json?auth=$TOKEN"
```

Expected: an object with `"nanny-01":true`, then `401` four times.

Browser: save, refresh, remove, refresh. Click a heart as a guest.
