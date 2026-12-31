# Refactor plan

Move the server to the layered layout, one feature at a time. The API stays as it is: same URLs, field
names, status codes and response shapes. Stored typos (`phanmacyReg`, `referenceHealhtHubID`,
`panding`) stay. Each feature: tests on the old code, move, commit, then fix its security holes in a
second commit.

Layout: `src/{routes, api/v1/<f>/controllers, lib/<f>, model, types/<f>, validations/<f>, jobs}`. `auth` and
`payment` are the examples to copy. `src/legacy/` holds the routes not yet moved and shrinks with each step. Moved files
with `// @ts-nocheck` are typed when their feature is moved.

| # | Feature | Depends on | Problems to fix | Status |
|---|---|---|---|---|
| 1 | Foundation | - | - | done |
| 2 | auth | - | anyone can register as admin; any patient can set any password; cron deletes all unverified users; OTP from `Math.random`, no rate limit; query objects such as `{"$ne": null}` are accepted as `credential` | done |
| 3 | payment and booking | doctor, appointment models | fail/cancel need no login and delete the health hub; success is not verified; fee comes from the client; free booking gives 500 without `referenceHealhtHubID` | done |
| 4 | medicalRecord | appointment | no login on read or write | done |
| 5 | user | - | one database query per doctor | done |
| 6 | patient | - | no owner check | done |
| 7 | doctor | - | public list shows patient details; doctor can set own `isValid`; no owner check; monthly check never fails | done |
| 8 | appointment, applyForAppointment | doctor, patient | no owner check | done |
| 9 | prescription, medicinInstruction | appointment | no owner check | done |
| 10 | testRecommendation | appointment | no owner check | done |
| 11 | blog | - | upload errors crash the handler | done |
| 12 | healthHub | appointment | public list shows NID and payment number; update sets `pharmacyImage` twice and rejects a hub's own NID as taken; `refAppointments` filters in memory | done |
| 13 | promoCode | user | handlers respond twice | done |
| 14 | Hardening | all | CORS, helmet, upload limits, shutdown, health check, unused code and packages, Mongoose 9, README, `npm audit` | done |

## Still open
- `GET /api/doctors/:id` shows NID, phone and bookings to anyone. First fix `getDoctorById` in the frontend (`store/index.js`) to read the current token, then limit private data to the doctor and admins.
- The frontend does not log out when a login expires (401). Add an axios interceptor that clears the stored user and token.
- Appointment and record responses still include the doctor's private fields.
- Deleting an appointment (admin, unused by the frontend) leaves its medical record with only the old id.
- A forced password reset works for patients only; an admin can set a temporary password on anyone.
- Verification codes are stored unhashed.
- `npm audit`: see the last run for advisories without a safe fix.

## Changed in step 1
- Express 5: an error in an async handler now answers 500. Before, it stopped the whole server.
- `npm start` runs the build in `dist/`, so run `npm run build` first.

## Changed in step 2
- `register` accepts only patient, doctor and healthHub. A health hub always starts as pending.
- A forced reset changes the logged-in user, and only when an admin asked for it. No password hash in the answer.
- Registering again replaces an unverified attempt. Unverified accounts are removed after 1 hour.
- Login, registration, verification and reset routes are rate limited. Behind a proxy, set `TRUST_PROXY`.
- Asking for a password reset by phone answers 400 (before, no answer at all).
- Health hubs can choose "Bank" as payment service (before, their profile was not saved).
- Invalid input answers `{ message, field }`.

## Changed in step 3
- The server sets the fee from the doctor. A discount needs the promo code applied through `promoCodeValidate`.
- A slot that is not available cannot be booked. A gateway failure answers 502.
- A payment counts only after SSLCommerz validates it. `/ipn` added. `SSLCOMMERZ_LIVE=true` for live.
- Fail and cancel remove only unpaid bookings, found by transaction id. No health hub is deleted.
- `promoCodeValidate` no longer sends the code owner's password hash.
- New fields: `Appointment.scheduleID`, `Appointment.slotID`, `Patient.appliedPromoCode`.
- A payment started before this deploy is confirmed, but its slot is not marked booked.

## Changed in step 4
- `/api/medicalRecord` needs a login. Patients and doctors read their own, admins all, health hubs get 403.
- Only an admin adds a record by hand, for an appointment that exists.

## Changed in step 5
- An admin cannot delete their own account. Deleting a user removes all their promo codes.
- The user list asks for approved doctors in one query. A malformed id answers 400.

## Changed in step 6
- A patient can only read and change their own profile (403 otherwise).
- Removing an appointment keeps a record only if it was on your list.
- Image upload answers 400 without a file and 502 when the upload fails.

## Changed in step 7
- A doctor only changes their own profile, schedule, slots, appointment list and photo (403). Only an admin sets `isValid`.
- The public doctor list has no identity or contact fields and empty appointment lists.
- The monthly schedule check compares month and year. A missing slot answers 404. A missing `schedule` answers 400.
- Doctor photo upload answers 400 without a file and 502 when the upload fails.

## Changed in step 8
- Appointments are visible to their patient, doctor and referring health hub; admins see all.
- Only the appointment's doctor accepts, completes or turns down.
- Removed: `POST /api/appointment`, `POST` and `PATCH /api/applyForAppointments` (bookings without payment).

## Changed in step 9
- Only the appointment's doctor writes prescriptions and medicines; the people in the appointment read them.
- An update takes only the prescription's fields. A refused second prescription leaves nothing behind.

## Changed in step 10
- Only the appointment's doctor adds or deletes a test; only the patient or referring hub uploads its result.
- An upload without a file answers 400, a failed upload 502.

## Changed in step 11
- A missing blog answers 404 once. A missing image answers 400, a failed upload 502.
- Only blog fields are accepted. An update without an image keeps the old one.

## Changed in step 12
- The public list has no NID, payment account or referral list.
- A hub reads and changes only itself, and can no longer set its own `status`.
- Saving your own NID or registration number is no longer refused.

## Changed in step 13
- A hub reads and renames only its own code; the percentage is the admin's. An admin edit no longer moves the code to the admin.
- `promoCodeValidate` uses the logged-in user. Each request gets one answer; an empty list answers `[]`.
- `src/legacy/` is gone.

## Changed in step 14
- Security headers. Browsers may call the API only from `FRONT_END_BASE_URL` and `CORS_ORIGINS`.
- Logins expire after 7 days (`JWT_EXPIRES_IN`); tokens issued earlier do not expire. A bad token answers 401.
- A 500 no longer shows internal messages.
- Uploads: images up to 10 MB; test results may be PDF.
- `DELETE /api/patients/:id` and `DELETE /api/doctors/:id` are removed.
- `/health` answers 503 without a database. SIGTERM finishes open requests.
- Upgraded Mongoose 9, bcrypt 6, nodemailer, node-cron 4. Needs Node 20.19.
