# WAD Mini-Project Report — Digital Notice Board & Campus Portal (MGMCEN)

**Institution:** MGM's College of Engineering, Nanded  
**Department:** Department of Computer Science and Engineering  
**Course:** B.Tech Second Year — Web Application Development (WAD)  
**Academic Year:** 2026–27

---

## 1. Abstract
The **MGMCEN Digital Notice Board** is a full-stack web application designed to replace manual notice boards with a centralized, searchable, role-based campus portal. Students and faculty can view department-filtered circulars, download attachments, register online for campus events with instant digital passes, track examination timetables, apply to placement drives, and submit inquiries. Faculty and administrators manage all content through a protected control center backed by a MySQL 8.0 relational database.

---

## 2. Problem Statement & Objectives
- **Problem:** Physical notice boards are restricted by location, lack branch/year filtering, and provide no mechanism for online event registration or placement tracking.
- **Objectives:**
  1. Provide real-time access to academic, exam, event, and placement notices from any device.
  2. Support student & faculty registration with branch (`CSE`, `CS_AIML`, `IT`, `ENTC`, `MECH`, `CIVIL`) and academic year (`FY`, `SY`, `TY`, `FINAL`) targeting.
  3. Enable online event registration with duplicate PRN prevention, seat limits, and digital pass generation.
  4. Build a secure REST API backend with MySQL 8.0 persistence and role-based access control.

---

## 3. System Architecture & ER Diagram

```mermaid
erDiagram
    USERS ||--o{ NOTICES : publishes
    USERS ||--o{ BOOKMARKS : saves
    NOTICES ||--o{ BOOKMARKS : bookmarked_in
    USERS ||--o{ EVENTS : organizes
    EVENTS ||--o{ EVENT_REGISTRATIONS : receives
    USERS ||--o{ EVENT_REGISTRATIONS : submits
    PLACEMENTS ||--o{ PLACEMENT_APPLICATIONS : receives
    USERS ||--o{ PLACEMENT_APPLICATIONS : applies
```

---

## 4. Technology Stack
| Layer | Technology |
|-------|------------|
| Frontend | HTML5, CSS3 (Grid, Flexbox, CSS Variables), Vanilla JS (`fetch` API) |
| Backend | Node.js, Express.js |
| Database | MySQL 8.0 (`mysql2/promise`) + automatic JSON fallback (`data/store.json`) |
| Security | `crypto.scryptSync` salted password hashing, HMAC-SHA256 `HttpOnly` cookies, parameterized SQL queries |
| File Uploads | `multer` (`uploads/` directory) |

---

## 5. Key REST API Endpoints
- `POST /api/auth/register` — Student / Faculty registration
- `POST /api/auth/login` — Login using Email or PRN
- `GET /api/auth/me` — Session profile, bookmarks, event passes & placement applications
- `PUT /api/auth/profile` & `PUT /api/auth/password` — Update profile & change password
- `GET /api/notices` — Search & filter notices by category, branch, year, priority
- `POST /api/notices`, `PUT /api/notices/:id`, `DELETE /api/notices/:id` — Staff notice CRUD
- `POST /api/notices/:id/bookmark` — Toggle student bookmark
- `GET /api/events`, `POST /api/events/:id/register`, `GET /api/events/:id/registrations?format=csv` — Event registration & CSV export
- `GET /api/exams`, `POST /api/exams`, `DELETE /api/exams/:id` — Exam timetables
- `GET /api/placements`, `POST /api/placements/:id/apply`, `GET /api/placements/:id/applications` — Placement drives
- `POST /api/contact`, `GET /api/contact`, `PATCH /api/contact/:id/resolve` — Student inquiries

---

## 6. Viva Questions & Answers (Quick Prep)
1. **Why use `crypto.scryptSync` with a salt instead of storing plain passwords?**  
   Salted `scrypt` ensures identical passwords produce different hashes and protects against rainbow-table and brute-force attacks.
2. **How do you prevent SQL Injection?**  
   All MySQL queries use parameterized placeholders (`?`) via `mysql2`, separating SQL commands from user data.
3. **How does Event Registration prevent duplicate entries?**  
   At both the database level (`UNIQUE KEY uq_event_prn (event_id, prn_number)`) and application logic, registering the same PRN twice for an event returns HTTP `409 Conflict`.
4. **Why are cookies marked `HttpOnly`?**  
   `HttpOnly` cookies cannot be read by client-side JavaScript (`document.cookie`), protecting session tokens from XSS attacks.
