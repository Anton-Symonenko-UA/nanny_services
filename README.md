# Nanny Services

A web application for parents who need a nanny. A parent compares nannies by price, rating and reviews, saves favorites, and requests a personal meeting.

- [Live site](https://nanny-services-green.vercel.app)
- [Design in Figma](https://www.figma.com/design/McY7fNRzMosHxwc0lPoZVo/Nanny-Sevices--Copy-)
- [Technical specification](https://docs.google.com/document/d/19ugM1gvOw81nCyALr4EZs3dmv6OfJm94VjupcytbnJY/edit) (in Ukrainian)
- [Repository](https://github.com/Anton-Symonenko-UA/nanny_services)

## Features

- **Home**: a short introduction and a link to the nannies.
- **Nannies**: three cards at first, and three more with each "Load more". The list can be sorted by name or rating, and filtered by price. "Read more" shows the reviews.
- **Accounts**: registration, login and logout with email and password. The user stays logged in after a refresh.
- **Favorites**: the heart on a card saves or removes a nanny. The list belongs to the account and remains after a refresh. The Favorites page is private: a guest is sent to Home.
- **Appointments**: a form in an expanded card sends a request for a meeting. No account is needed.
- Forms are validated. Modals close with the cross, a click on the backdrop, or Esc.
- The layout works from 320px, and all controls work with the keyboard.

## Technologies

- React, TypeScript, Vite, React Router
- Firebase Authentication and Realtime Database, without a custom backend
- React Hook Form and Yup
- CSS Modules
- Vitest and Testing Library, ESLint, Prettier
- Vercel for hosting

## Local setup

You need Git and Node.js 24.15 or later in version 24, or version 26 and later.

1. Get the code and install the packages:

   ```sh
   git clone https://github.com/Anton-Symonenko-UA/nanny_services.git
   cd nanny_services
   npm ci
   cp .env.example .env.local
   ```

2. Fill in `.env.local`. Git ignores this file.

   | Variable                     | Where to find it in the Firebase console |
   | ---------------------------- | ---------------------------------------- |
   | `VITE_FIREBASE_API_KEY`      | Project settings, your web app, `apiKey` |
   | `VITE_FIREBASE_DATABASE_URL` | Realtime Database, Data tab              |

3. Start the application, and open the address that it prints:

   ```sh
   npm run dev
   ```

To use your own Firebase project, first follow [Firebase setup](#firebase-setup).

Other commands:

| Command                | Purpose                          |
| ---------------------- | -------------------------------- |
| `npm test`             | Run all tests                    |
| `npm run lint`         | Check the code with ESLint       |
| `npm run typecheck`    | Check the types                  |
| `npm run format:check` | Check the formatting             |
| `npm run build`        | Build for production into `dist` |
| `npm run preview`      | Serve the production build       |

## Database

| Path                              | Content                   | Read       | Write                              |
| --------------------------------- | ------------------------- | ---------- | ---------------------------------- |
| `nannies/{nannyId}`               | One nanny with reviews    | Everyone   | Nobody                             |
| `users/{uid}/favorites/{nannyId}` | `true` for a saved nanny  | Owner only | Owner only                         |
| `appointments/{appointmentId}`    | One request for a meeting | Nobody     | Everyone, only to create a new one |

- The IDs are `nanny-01` to `nanny-28`.
- A favorite can only be `true`, for a nanny that exists.
- An appointment has exactly these fields: `nannyId`, `address`, `phone`, `childAge`, `meetingTime`, `email`, `parentName`, `comment`, `createdAt`. The rules check each of them, and `createdAt` must be the server time.
- Everything else is denied. The project owner can still see and change all data in the Firebase console.

The data is in [`database/nannies.json`](database/nannies.json), and the rules are in [`database/rules.json`](database/rules.json).

### Firebase setup

1. In the [Firebase console](https://console.firebase.google.com), create a project, a web app in it, and a Realtime Database in locked mode.
2. In Authentication, enable the Email/Password sign-in method.
3. In Realtime Database, Data tab, add a node `nannies` with any value.
4. Open the `nannies` node and import `database/nannies.json` into it. **Do not import into the root: this replaces the whole database.**
5. In the Rules tab, replace the text with the content of `database/rules.json` and select Publish. Do this again after every change of the file.

## API checks

These commands check the deployed routes and the database rules. They need `curl`, `jq`, and `bash` or `zsh`. Run the blocks in order, in one terminal.

### 1. Prepare

Create a file `.env.checks` in the project folder and fill in the values. Git ignores this file. Write the URLs without `/` at the end, and the password in single quotes.

```sh
SITE_URL=
FIREBASE_DB_URL=
FIREBASE_API_KEY=
TEST_EMAIL=
TEST_PASSWORD=
```

`FIREBASE_DB_URL` and `FIREBASE_API_KEY` have the same values as in `.env.local`. The test account is one that you registered on the site. Steps 2, 3 and 6 work without the key and the account.

```sh
set -a; source ./.env.checks; set +a
code(){ curl -s -o /dev/null -w "%{http_code}\n" "$@"; }
q(){ curl -s "$FIREBASE_DB_URL/nannies.json?orderBy=%22$1%22&$2" | jq -c 'keys'; }
login(){ jq -n --arg p "$1" '{email:env.TEST_EMAIL,password:$p,returnSecureToken:true}' |
  curl -s -H 'Content-Type: application/json' -d @- \
  "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=$FIREBASE_API_KEY"; }
```

### 2. Routes

```sh
for p in / /nannies /favorites; do code "$SITE_URL$p"; done
```

Expected: `200` three times. This proves only that the server answers. The redirect of a guest from `/favorites` runs in the browser.

### 3. Nannies

```sh
curl -s "$FIREBASE_DB_URL/nannies.json?shallow=true" | jq length
q name limitToFirst=3
q '$key' 'startAt=%22nanny-04%22&limitToFirst=3'
q name limitToLast=3
q rating limitToFirst=3
q rating limitToLast=3
q price_per_hour limitToFirst=3
q price_per_hour endAt=10
curl -s "$FIREBASE_DB_URL/nannies/nanny-01/reviews.json" | jq -r '.[].reviewer'
code -X PUT -d '{"name":"x"}' "$FIREBASE_DB_URL/nannies/nanny-99.json"
code "$FIREBASE_DB_URL/.json"
```

Expected:

```text
28
["nanny-01","nanny-15","nanny-25"]
["nanny-04","nanny-05","nanny-06"]
["nanny-06","nanny-16","nanny-21"]
["nanny-01","nanny-02","nanny-05"]
["nanny-21","nanny-22","nanny-28"]
["nanny-01","nanny-02","nanny-04"]
[]
Olga K.
Petr S.
401
401
```

The IDs in each line are a set: the database does not return them in the sorted order.

### 4. Login

```sh
AUTH=$(login "$TEST_PASSWORD")
jq '{email, displayName, hasToken: (.idToken != null)}' <<<"$AUTH"
login "wrong-password" | jq .error.code
```

Expected: the test email, the name from the registration and `"hasToken": true`, then `400`.

### 5. Favorites

First log in on the site with the test account, and save only `nanny-01`, `nanny-02`, `nanny-15`, `nanny-25` and `nanny-28`: Anna Shevchenko, Maria Kovalenko, Anastasiia Zinchenko, Anastasiia Dziuba and Tetyana Marchenko.

```sh
TOKEN=$(jq -r .idToken <<<"$AUTH"); USER_ID=$(jq -r .localId <<<"$AUTH")
F="$FIREBASE_DB_URL/users/$USER_ID/favorites"
curl -s "$F.json?auth=$TOKEN" | jq -c .
code "$F.json"
code "$FIREBASE_DB_URL/users/someone-else/favorites.json?auth=$TOKEN"
code -X PUT -d true "$F/nanny-99.json?auth=$TOKEN"
code -X PUT -d '"yes"' "$F/nanny-02.json?auth=$TOKEN"
```

Expected:

```text
{"nanny-01":true,"nanny-02":true,"nanny-15":true,"nanny-25":true,"nanny-28":true}
401
401
401
401
```

Remove one of these nannies on the Favorites page, and read the list again:

```sh
curl -s "$F.json?auth=$TOKEN" | jq -c 'keys? // []'
```

Expected: the other four IDs. The token works for one hour. After that, run steps 4 and 5 again.

### 6. Appointments

**Warning:** the first request creates one real record in the database. The rules do not let anyone read, change or delete it. Only the project owner can delete it, in the Firebase console. Do not repeat this step without need.

```sh
A="$FIREBASE_DB_URL/appointments"
B='{"nannyId":"nanny-01","address":"Test street 1","phone":"+380000000000","childAge":"3 years","meetingTime":"09:30","email":"test@example.com","parentName":"Test Parent","comment":"API check","createdAt":{".sv":"timestamp"}}'
ID=$(curl -s -X POST -d "$B" "$A.json" | jq -r .name); echo "$ID"
code -X POST -d "$(jq -c 'del(.phone)' <<<"$B")" "$A.json"
code -X POST -d "$(jq -c '.extra="x"' <<<"$B")" "$A.json"
code -X POST -d "$(jq -c '.nannyId="nanny-99"' <<<"$B")" "$A.json"
code "$A.json"
code -X PUT -d "$B" "$A/$ID.json"
code -X DELETE "$A/$ID.json"
```

Expected: the ID of the new record, then `401` six times. Use this ID to find the record in the console.
