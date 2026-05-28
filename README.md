# Woliba Mock Backend

Node + Express mock API that mirrors the Woliba registration flow endpoints exactly (same paths, same request/response shape, same validation, same error codes).

> **No database, no external services** — all data lives in memory and OTPs are printed to the terminal.

---

## Quick start

```bash
cd backend
npm install
npm run dev        # nodemon (auto-restart)
# or
npm start          # plain node
```

Server starts at **http://localhost:4000** by default.

---

## Environment variables

Copy `.env.example` to `.env` and adjust if needed:

| Variable | Default | Description |
|---|---|---|
| `PORT` | `4000` | Listening port |
| `AES_SECRET` | (built-in) | 32-char key for token encryption |
| `JWT_SECRET` | (built-in) | HMAC key for auth tokens |

---

## Endpoints

Base URL: `http://localhost:4000/v1`

### 1. Verify Company
`POST /v1/verify-by-company-name-and-password`
```json
{ "company_name": "woliba", "password": "Woliba@123!" }
```

### 2. Save User & Send OTP
`POST /v1/save-user-details-and-send-otp`
```json
{ "company_id": 1, "mail": "user@example.com", "fname": "John", "lname": "Doe" }
```
→ Returns an AES-encrypted `token` (print to console: OTP code).

### 3. Verify OTP
`POST /v1/verify-otp-for-user-registration`
```json
{ "otp": "123456", "token": "<token from step 2>" }
```

### 4. Complete Registration
`POST /v1/user-registration`
```json
{
  "fname": "John", "lname": "Doe", "password": "secure123",
  "time_zone": "America/New_York", "token": "<verified token>",
  "areas_of_interest": [1, 2, 3],
  "wellbeing_pillars": [1, 2, 3],
  "accepted_privacy_policy": true,
  "birthday": "1990-01-15",
  "phone_number": "+1234567890",
  "user_type": 0
}
```
→ Returns auth `token` + `user` object.

### 5. Get Wellbeing Pillars
`GET /v1/get-wellbeing-pillars/1`

### 6. Get Wellness Interests
`GET /v1/viewWellnessInterest`

### 7. Re-send OTP (standalone)
`POST /v1/send-otp-for-user-registration`
```json
{ "email": "user@example.com" }
```

### Health check
`GET /health`

---

## Error codes

| Code | Meaning |
|---|---|
| `-102` | Email already registered |
| `-419` | Invalid OTP |
| `-420` | OTP expired |
| `-430` | Failed to send OTP |
| `-431` | Session expired |
| `-500` | Internal server error |

---

## Mock companies

| Name | Password |
|---|---|
| `woliba` | `Woliba@123!` |
| `Alpine Intel` | `AlpineWellness` |

---

## Notes

- OTPs are **printed to the terminal** (no real email is sent).
- All in-memory data is **reset on server restart**.
- The AES token embeds a UUID session ID — re-sending OTP issues a fresh token.
- `wellbeing_pillars` must contain **exactly 3** IDs.
- Registration token must be **verified via OTP step** before `/user-registration` is accepted.
