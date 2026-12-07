# Build JWT Protected Routes

An Express API that demonstrates email and password authentication with JSON Web Tokens (JWTs). It hashes passwords with bcrypt, protects routes with bearer tokens, and uses roles to restrict access to the admin endpoint.

## Run locally

Use Node.js 22 or later and npm. From the repository root, install the dependencies and initialize the JSON user store:

```sh
npm ci
mkdir -p data
test -f data/users.json || printf '[]\n' > data/users.json
```

Create a `.env` file in the repository root with these settings:

```dotenv
PORT=3000
JWT_SECRET=replace-with-a-generated-secret
```

Generate a secret with `node -p "require('node:crypto').randomBytes(32).toString('hex')"` and use the output as `JWT_SECRET`. Keep `.env` out of commits.

Start the API and check that it is running:

```sh
npm start
```

In another terminal, run:

```sh
curl http://localhost:3000/
```

## API routes

| Method | Path | Access | Result |
| --- | --- | --- | --- |
| `GET` | `/` | Public | `200` with a status message |
| `POST` | `/api/auth/register` | Public | `201` with a JWT for the new user |
| `POST` | `/api/auth/login` | Public | `200` with a JWT for valid credentials |
| `GET` | `/api/auth/profile` | Bearer token | `200` with the decoded JWT claims under `user` |
| `POST` | `/api/auth/logout` | Bearer token | `200` and invalidates the supplied token for the running process |
| `GET` | `/api/admin/users` | Bearer token with the `admin` role | `200` with the user list, excluding password hashes |

Registration and login accept a JSON body with `email` and `password`. Missing fields return `400`, a duplicate registration returns `409`, and invalid login credentials return `401`. Protected routes return `401` for missing, invalid, expired, or revoked tokens. The admin route returns `403` when a valid token lacks the `admin` role.

## Try a protected route

Register a local test account:

```sh
curl -X POST http://localhost:3000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@example.com","password":"local-demo-password"}'
```

For an existing account, send the same JSON body to `/api/auth/login`. Copy the `token` from the response and use it to fetch your profile:

```sh
TOKEN='paste-token-here'
curl http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer $TOKEN"
```

Log out, then repeat the profile request with the same token to see the `401` response:

```sh
curl -X POST http://localhost:3000/api/auth/logout \
  -H "Authorization: Bearer $TOKEN"
```

## Try the admin route

Every new account starts with the `user` role. For local testing, edit the registered account in `data/users.json` and set its `role` to `admin`. Log in again to get a JWT with the updated role, then use that token:

```sh
ADMIN_TOKEN='paste-admin-token-here'
curl http://localhost:3000/api/admin/users \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

JWTs expire after one day. Account data persists in `data/users.json`. The logout list lives in memory and clears on restart.
