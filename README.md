# eSeba Care: Doctor Consultation from Home

**A digital hospital for rural people. Talk to a doctor by video, get advice and a prescription, without travelling to a hospital for a minor health problem.**

> Our goal: solve the healthcare problems of rural people and bring e-seba (e-service) to their door.

## The problem

When we have a minor illness, we often need only three things: a doctor's advice, primary treatment and the right medicine. To get them, we usually have to visit a hospital or a chamber.

For many rural people this is difficult:

- **Distance.** Qualified doctors and hospitals are often far from the village.
- **Cost and time.** A short consultation can take a whole day, plus travel costs and lost income.
- **Delay.** People ignore a small problem until it becomes a serious one.
- **Unsafe shortcuts.** Some buy medicine without any advice from a doctor.
- **Access to technology.** Not everyone has a smartphone or knows how to book online.

## Our solution

eSeba Care connects patients with doctors online. The patient books a time, joins a video consultation from home, and receives a digital prescription.

People who cannot use the platform themselves can visit a **Health Hub**, a registered local pharmacy that books the appointment for them.

## How it works

1. The patient, or a Health Hub on their behalf, chooses a doctor and a free time slot.
2. The patient pays online through SSLCommerz. Free appointments are also supported.
3. The doctor accepts the request and shares a Google Meet link.
4. The patient and doctor talk by video.
5. The doctor writes a prescription with advice, medicine instructions and a follow-up note.
6. If tests are needed, the doctor recommends them, and the result can be uploaded to the appointment.

## Benefits

| Who                  | Benefit                                                                                   |
| -------------------- | ----------------------------------------------------------------------------------------- |
| **Patients**         | Advice from home, less travel and hassle, saved time and money, prescriptions kept online |
| **Rural families**   | Help through a nearby Health Hub, even without a smartphone of their own                  |
| **Doctors**          | Reach more patients and manage their own schedule                                         |
| **Local pharmacies** | Become a Health Hub, serve their community and earn from referrals                        |
| **Community**        | Earlier advice for small problems, and less crowding at hospitals                         |

## Features

- Accounts for patients, doctors, Health Hubs and admins
- Account verification by email or SMS code
- Admin approval for doctors, with BMDC registration details on their profile
- Doctor schedules and time slot booking
- Online payment in BDT through SSLCommerz
- Promo codes for discounts and Health Hub referrals
- Digital prescriptions and medicine instructions
- Test recommendations and result upload
- Health blog

## Important: not for emergencies

Online consultation is for minor and non-urgent health problems. For chest pain, difficulty breathing, heavy bleeding, unconsciousness, a serious injury or any other emergency, **go to the nearest hospital immediately or call 999** (Bangladesh).

The doctor decides whether a problem can be treated online or needs an in-person visit.

## Roadmap

These are planned and **not built yet**:

- Medicine delivery to the patient's door, through Health Hubs or partner pharmacies
- Bangla language support
- Video calls inside the platform
- A mobile app
- Appointment reminders by SMS

## For investors

The platform is built, and we are looking for investors to help us launch it.

**Investment will help us to:**

- Run a pilot in selected rural areas
- Onboard qualified doctors and Health Hubs
- Train Health Hub operators and raise awareness in villages
- Pay for servers, SMS and other running costs
- Meet legal, medical and data protection requirements
- Build the roadmap features

**Possible revenue sources (proposed):** a service fee on each paid appointment, partnerships with Health Hubs and pharmacies, and partnerships with diagnostic centres.

**Contact:** Sahadat Hosen, [sahadathosen.dev@gmail.com]

---

## For developers

This repository is the server (REST API) of eSeba Care.

**Built with:** Node.js (20.19 or newer), Express 5, TypeScript, MongoDB (Mongoose), Zod, Docker and GitHub Actions. It uses SSLCommerz, Cloudinary, SMTP email and Twilio SMS.

### Run

```bash
npm install
cp .env.example .env   # fill in the values
npm run dev            # development
npm run build && npm start   # production
```

API docs: `/docs`. Health check: `/health` (503 when the database is down).

### Check

```bash
npm run typecheck
npm test               # in-memory database, never reads .env
```

### Layout

```
src/routes/<f>.ts               authenticate -> authorize -> validate -> controller
src/api/v1/<f>/controllers/     one file per action
src/lib/<f>/                    rules and database access
src/model, types, validations
src/infra                       Cloudinary, mail, SMS, SSLCommerz, logger
```

### Deploy

- `FRONT_END_BASE_URL` is the only browser origin allowed; add others in `CORS_ORIGINS`.
- `API_BASE_URL` must be public: SSLCommerz calls `/ipn` and the `/payment/*` routes.
- Behind a reverse proxy set `TRUST_PROXY=1`. Set `SSLCOMMERZ_LIVE=true` for real payments.
- The `uploads/` folder must be writable. Deploy while no payments are in progress.
