# UniPortal — High-Concurrency Institutional Enrollment & Fee Platform

**Live Deployment (Render):** https://tekknights-cite-uniportal-2.onrender.com  
**Repository:** https://github.com/Ahad-Khan25/TekKnights-CITE-UniPortal

## Architecture Overview

A single-service full-stack web portal designed for registration-day concurrency, verifiable fee records, clash-free examination scheduling, timed MCQ assessments, and credit-weighted CGPA tracking:

- **Backend:** Node.js 20 + Express (`helmet`, `compression`, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, `pg`) serving `/api/*` and the production SPA bundle from `frontend/dist`.
- **Database:** Supabase PostgreSQL connected directly via `pg.Pool` over the **Transaction Pooler (port 6543, IPv4)**. Every table has `ROW LEVEL SECURITY` enabled with zero public policies so Supabase's public REST API exposes nothing.
- **Frontend:** React 18 + Vite + React Router v6 + Tailwind CSS (`@tailwindcss/vite`), responsive down to `375px` mobile viewports with a global React Error Boundary, toast notifications, loading skeletons, and role-based route guards.

---

## Local Setup & Run Commands

1. **Configure environment variables:**
   Copy [`.env.example`](.env.example) to `backend/.env` and fill in your Supabase Transaction Pooler URL and a random `JWT_SECRET`:
   ```env
   DATABASE_URL=postgresql://postgres.<project-ref>:<password>@<region>.pooler.supabase.com:6543/postgres
   JWT_SECRET=<long-random-string>
   PORT=5000
   ```

2. **Install all dependencies (backend + frontend):**
   ```bash
   npm run install:all
   ```

3. **Initialize & seed the database (repeatable / idempotent):**
   ```bash
   npm run seed
   ```
   *(Alternative without local CLI access: paste [`backend/supabase_seed.sql`](backend/supabase_seed.sql) — or the 3 split files in [`backend/sql/`](backend/sql/) — directly into the Supabase SQL Editor and click **Run**.)*

4. **Start development servers (Backend `:5000` + Vite Frontend `:5173`):**
   ```bash
   npm run dev
   ```
   Or start them separately:
   ```bash
   npm run dev --prefix backend
   npm run dev --prefix frontend
   ```

5. **Production build & single-service start:**
   ```bash
   npm run build
   npm start
   ```

---

## Demo Accounts

Log in using **either** the roll number or email address:

| Account | Roll Number | Password | Role | Built-in Demo Scenario |
|---|---|---|---|---|
| Dr. Admin Officer | `ADMIN-001` | `Admin@123` | `admin` | Full administration access |
| Faculty Teacher | `TCH-001` | `Teacher@123` | `teacher` | Creates timed online MCQ exams |
| Ayesha Malik | `FA24-BCS-001` | `Student@123` | `student` | Sem 6, **paid**, in `CSC361` + `CSC362`; can take the live `CSC361` quiz |
| Hamza Qureshi | `FA24-BCS-002` | `Student@123` | `student` | Sem 6, **paid**; races Ayesha for the last `CSC363` seat |
| Sana Iqbal | `FA24-BCS-003` | `Student@123` | `student` | Sem 6, **unpaid**; registration and exam entry blocked (`FEE_UNPAID`) |
| Usman Tariq | `FA24-BSE-001` | `Student@123` | `student` | Sem 6, paid, already in `CSC363` (duplicate registration check) |
| Zara Khan | `FA24-BAI-001` | `Student@123` | `student` | Sem 6, paid, already in `CSC363` |
| Bilal Ahmed | `FA24-BAI-002` | `Student@123` | `student` | Sem 6, paid, **17 credit hours**; adding `CSC363` (3 cr) fails 18-cr limit |
| Maryam Aslam | `FA25-BCS-001` | `Student@123` | `student` | Sem 4, paid, **semester 4 window closed** (`WINDOW_CLOSED`) |
| Noor Fatima | `FA25-BCS-002` | `Student@123` | `student` | Sem 4, **unpaid + fee defaulter** |
| Daniyal Raza | `FA23-BCS-001` | `Student@123` | `student` | Sem 8, paid, CGPA `3.68` |
| Iqra Shah | `FA26-BCS-001` | `Student@123` | `student` | Sem 2, paid, semester 1 history |

---

## Registration-Day Load Test & Seat Fairness

### Running the Load Test

```bash
# Default: 50 simultaneous requests against CSC366 (5 seats, 1 already taken by Bilal -> 4 remaining)
npm run loadtest

# Against CSC485 (4 seats, 0 taken, semester 8 -> 4 remaining)
COURSE=CSC485 npm run loadtest

# Against the live Render URL
API_URL=https://<app>.onrender.com npm run loadtest
```

**Expected Output:**
- **`CSC366` (5 total seats, 1 seeded registration):** `50` simultaneous requests fired → **`4` succeeded (`201`)**, `46` rejected (`409 COURSE_FULL`), final enrolled **`5/5` (`PASS`)** — zero overbooking.
- **`CSC485` (4 total seats, 0 seeded registrations):** simultaneous requests from all 25 paid semester-8 students → **`4` succeeded (`201`)**, `21` rejected (`409 COURSE_FULL`), final enrolled **`4/4` (`PASS`)** — zero overbooking.

### How Seat Fairness & Zero Overbooking Work
1. **Per-student row lock (`SELECT ... FROM users WHERE id = $1 FOR UPDATE`):** Serializes concurrent clicks from the same student inside one transaction so double-clicks and the 18-credit-hour check cannot race.
2. **Atomic conditional seat claim (no read-then-write):**
   ```sql
   UPDATE courses SET enrolled_count = enrolled_count + 1
   WHERE id = $1 AND enrolled_count < total_seats
   RETURNING enrolled_count, total_seats;
   ```
   Postgres acquires a row-level lock during the `UPDATE` and re-evaluates `enrolled_count < total_seats` atomically; once `enrolled_count` reaches `total_seats`, concurrent writers affect `0` rows and are offered the waitlist.
3. **Partial unique index (`uniq_active_reg`):** `CREATE UNIQUE INDEX ON registrations(student_id, course_id) WHERE status IN ('registered','waitlisted')` prevents duplicate active rows at the storage engine level.
4. **Database `CHECK` constraint (`no_overbooking`):** `CHECK (enrolled_count >= 0 AND enrolled_count <= total_seats)` guarantees `enrolled_count` can never exceed `total_seats` or go negative.
5. **Automatic waitlist promotion (`FOR UPDATE SKIP LOCKED`):** Dropping a `registered` seat locks the course row, decrements `enrolled_count`, promotes the oldest eligible waitlisted student (paid, non-defaulter, within 18 credit hours), and inserts an in-app notification.

---

## Registration-Day Load-Handling Techniques (All 7 Implemented)

1. **Staggered Registration Slots:** Every student has a seeded slot (`registration_slots`) displayed on their dashboard and registration page; when the admin enables `enforce_slots`, early requests receive `403 SLOT_NOT_STARTED`.
2. **Server-Side Pagination & Filtering:** `/api/admin/courses`, `/api/admin/students`, and `/api/admin/challans` enforce bounded `page` and `limit ≤ 50` with indexed `ILIKE` search and status filters.
3. **Targeted Database Indexes:** B-tree and functional indexes on `users(roll_number)`, `lower(email)`, `lower(roll_number)`, `challans(challan_number)`, `challans(student_id)`, `courses(code)`, `courses(semester)`, `registrations(course_id, status, created_at)`, `registrations(student_id)`, `results(student_id)`, `exam_attempts(exam_id)`, and `notifications(student_id)`.
4. **5-Second In-Memory Course Cache:** `GET /api/courses` caches per-semester course seat counts for 5 seconds and merges per-student registration status afterward, invalidating immediately on any register, drop, or admin course update.
5. **Endpoint Rate Limiting (`express-rate-limit`):** Login (`10/min` per `IP + identifier`), Registration (`20/min` per `user.id` so 50 distinct students behind campus NAT are not throttled together), and Public Challan Verify (`30/min` per `IP` against code brute-forcing).
6. **Lightweight Projections & Response Compression:** SQL queries select only required columns (never password hashes or `correctIndex` answer keys) and responses are compressed with `compression`.
7. **Resilient UI States:** Every page renders loading skeletons, disables in-flight action buttons with spinners, surfaces structured error messages with Retry buttons, and is wrapped in a React Error Boundary.

---

## Fee Fraud Prevention & Verification Scripts

- **Unique Challan Numbers & CSPRNG Codes:** Each challan has a `UNIQUE` `challan_number`. Simulated payment uses an atomic conditional `UPDATE challans SET status='paid', paid_at=now(), verification_code=$code WHERE id=$1 AND student_id=$2 AND status='generated'`, generating an 8-character alphanumeric code via `crypto.randomInt`. Double-clicking or refreshing returns `alreadyPaid: true` without creating a second payment.
- **Public Verification (`/verify-challan` & `GET /api/fees/verify/:challanNumber?code=`):** Rate-limited lookup returning `GENUINE_PAID`, `INVALID_CODE`, `UNPAID`, `REJECTED`, or `NOT_FOUND` without ever exposing `verification_code` in the response.

Run all automated verification suites:
```bash
npm run verify:challans   # 22/22 organizer challan verification test cases
npm run verify:cgpa       # 200/200 student CGPA verification against expected_cgpa.json
npm run smoke             # Section 11 edge-case & security smoke suite
```

---

## Grading Scale & GPA / CGPA Formula

$$\text{Semester GPA} = \frac{\sum (\text{Grade Points} \times \text{Credit Hours})}{\sum \text{Credit Hours}}, \qquad \text{CGPA} = \frac{\sum_{\text{all published results}} (\text{Grade Points} \times \text{Credit Hours})}{\sum_{\text{all published results}} \text{Credit Hours}}$$

| Percentage | Letter Grade | Grade Points |
|---|---|---|
| ≥ 85% | `A` | `4.00` |
| ≥ 80% | `A-` | `3.67` |
| ≥ 75% | `B+` | `3.33` |
| ≥ 70% | `B` | `3.00` |
| ≥ 65% | `B-` | `2.67` |
| ≥ 60% | `C+` | `2.33` |
| ≥ 55% | `C` | `2.00` |
| ≥ 50% | `D` | `1.00` |
| < 50% | `F` | `0.00` |

GPA and CGPA are computed dynamically on read over all published results (`history` + published `exam` results), so admin mark corrections immediately update both GPA and CGPA. Verified `200/200` against `expected_cgpa.json`.

---

## Known Limitations & Future Improvements

- **Single-instance memory stores:** The 5-second course cache and `express-rate-limit` counters live in Node.js process memory; horizontal scaling across multiple web instances would move both to Redis.
- **Staggered slot toggle:** Because the organizer dataset's `registration_slots` are dated January 2027, slot enforcement is controlled via an admin toggle (`enforce_slots`, default `false`) on `/admin/registration` so judges can test both normal registration and `SLOT_NOT_STARTED` blocking live.
- **Lazy exam auto-submission:** Expired `in_progress` quiz attempts are finalized to `auto_submitted` when touched (by the client timer at `00:00`, on refresh, on late submit, or when the admin publishes results) rather than via a background cron worker.

---

## Screenshots

Application screenshots covering the landing page, public verifier, mobile responsiveness (`375×812`), student portal, and admin portal are stored in [`screenshots/`](screenshots/):

1. [`00-landing-page.png`](screenshots/00-landing-page.png) — Animated landing page & module overview
2. [`01-login.png`](screenshots/01-login.png) — Split-screen student & staff login portal
3. [`02-verify-challan-genuine.png`](screenshots/02-verify-challan-genuine.png) — Public challan verifier (`GENUINE_PAID`)
4. [`03-verify-challan-invalid.png`](screenshots/03-verify-challan-invalid.png) — Public challan verifier (`INVALID_CODE` fraud detection)
5. [`04-student-dashboard.png`](screenshots/04-student-dashboard.png) — Student dashboard (fee status, registration window, staggered slot, credit load, CGPA)
6. [`05-student-fee-challan.png`](screenshots/05-student-fee-challan.png) — Student fee challan & 8-character verification code
7. [`06-student-course-registration.png`](screenshots/06-student-course-registration.png) — Course registration with live seat progress bars (`CSC363` filled to `3/3`)
8. [`07-student-online-exam-timer.png`](screenshots/07-student-online-exam-timer.png) — Online MCQ exam with server-backed countdown timer, Question Navigator, and live autosave
9. [`08-student-results-cgpa.png`](screenshots/08-student-results-cgpa.png) — Semester GPA, running CGPA, total CGPA, and grading scale
10. [`09-admin-dashboard.png`](screenshots/09-admin-dashboard.png) — Admin overview telemetry, nearly-full courses, and paginated student directory
11. [`10-admin-datesheet-clashes.png`](screenshots/10-admin-datesheet-clashes.png) — Admin date sheet highlighting room & student clashes blocking publication
12. [`11-admin-challan-management.png`](screenshots/11-admin-challan-management.png) — Admin challan management with status filtering, search, pagination, CSV export, and rejection
13. [`12-mobile-responsive-student.png`](screenshots/12-mobile-responsive-student.png) — Mobile viewport (`375×812`) responsive layout verification


## License

Released under the [MIT License](./LICENSE).
