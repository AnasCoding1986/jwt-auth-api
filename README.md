# JWT Auth API

[![Tests](https://github.com/AnasCoding1986/jwt-auth-api/actions/workflows/test.yml/badge.svg)](https://github.com/AnasCoding1986/jwt-auth-api/actions/workflows/test.yml)

A small sign-in backend you can read in ten minutes: register, log in, and read your own profile. Node.js, Express 5, MongoDB.

**[Live API](https://git-backend-swart.vercel.app)**

## Where to look

| File | What it does |
|---|---|
| [`src/models/User.js`](src/models/User.js) | Hashes the password with bcrypt before saving, and leaves it out of queries by default |
| [`src/controllers/authController.js`](src/controllers/authController.js) | Register, login and profile. Accepts only plain strings, so a query object cannot reach the database |
| [`src/middleware/authMiddleware.js`](src/middleware/authMiddleware.js) | Checks the token and loads the user |
| [`src/middleware/errorMiddleware.js`](src/middleware/errorMiddleware.js) | One place for errors, with no stack traces in production |

## API

| Method | Path | Body or header | Returns |
|---|---|---|---|
| `POST` | `/api/auth/register` | `name`, `email`, `password` | The user and a token |
| `POST` | `/api/auth/login` | `email`, `password` | The user and a token |
| `GET` | `/api/auth/me` | `Authorization: Bearer <token>` | Your profile |

## Run it

```bash
npm install
npm test               # no database needed
cp .env.example .env   # then add your MongoDB address and a secret
npm run dev
```

## Before using it for real

This is a learning project. A real product would also need limits on login attempts, shorter tokens with a refresh step, and email confirmation.
