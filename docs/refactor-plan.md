# Refactor plan

Move the server to the layered layout, one feature at a time. The API stays as it is: same URLs, field
names, status codes and response shapes. Stored typos (`phanmacyReg`, `referenceHealhtHubID`,
`panding`) stay. Each feature: tests on the old code, move, commit, then fix its security holes in a
second commit.

Layout: `src/{routes, api/v1/<f>/controllers, lib/<f>, model, types/<f>, validations/<f>}`. Old code
is in `src/legacy/` and shrinks with each step.

| # | Feature | Depends on | Problems to fix | Status |
|---|---|---|---|---|
| 1 | Foundation | - | - | done |
| 2 | auth | - | anyone can register as admin; any patient can set any password; cron deletes all unverified users; OTP from `Math.random`, no rate limit; query objects such as `{"$ne": null}` are accepted as `credential` | todo |
| 3 | payment and booking | doctor, appointment models | fail/cancel need no login and delete the health hub; success is not verified; fee comes from the client; free booking gives 500 without `referenceHealhtHubID` | todo |
| 4 | medicalRecord | appointment | no login on read or write | todo |
| 5 | user | - | one database query per doctor | todo |
| 6 | patient | - | no owner check | todo |
| 7 | doctor | - | public list shows patient details; doctor can set own `isValid`; no owner check; monthly check never fails | todo |
| 8 | appointment, applyForAppointment | doctor, patient | no owner check | todo |
| 9 | prescription, medicinInstruction | appointment | no owner check | todo |
| 10 | testRecommendation | appointment | no owner check | todo |
| 11 | blog | - | upload errors crash the handler | todo |
| 12 | healthHub | appointment | public list shows NID and payment number; update sets `pharmacyImage` twice and rejects a hub's own NID as taken; `refAppointments` filters in memory | todo |
| 13 | promoCode | user | `promoCodeValidate` returns the author's password hash; handlers respond twice | todo |
| 14 | Hardening | all | CORS, helmet, upload limits, shutdown, health check, unused code and packages, Mongoose 9, README, `npm audit` | todo |

## Behaviour changes waiting for a decision
- Tokens never expire. Adding an expiry logs users out.
- Error responses with status 500 show internal messages. Proposed: a generic message.
- A bad token gives 500. Proposed: 401. Check the frontend first.

## Changed in step 1
- Express 5: an error in an async handler now answers 500. Before, it stopped the whole server.
- `npm start` runs the build in `dist/`, so run `npm run build` first.
