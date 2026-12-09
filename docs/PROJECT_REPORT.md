# WAD Mini-Project Report — Digital Notice Board (MGMCEN)

**Institution:** MGM's College of Engineering, Nanded  
**Department:** Department of Computer Science and Engineering  
**Course:** B.Tech Second Year — Web Application Development (WAD)  
**Academic Year:** 2026–27

---

## 1. Abstract
The **MGMCEN Digital Notice Board** is a web application built to display college notices, manage student registrations, and handle online event registrations. Students can browse notices by category, create an account with their PRN and branch, and register for college events. Admins can publish or delete notices and manage events from an Admin Panel connected to a MySQL database.

---

## 2. Database Schema (5 Tables)

```mermaid
erDiagram
    USERS ||--o{ EVENT_REGISTRATIONS : submits
    EVENTS ||--o{ EVENT_REGISTRATIONS : receives
```

1. **`users`**: Stores registered students and admin (`id`, `full_name`, `email`, `prn_number`, `phone`, `branch`, `academic_year`, `role`, `password_hash`).
2. **`notices`**: Stores college notices (`id`, `title`, `summary`, `content`, `category`, `branch`, `notice_date`, `posted_by_name`).
3. **`events`**: Stores campus events (`id`, `title`, `description`, `event_date`, `event_time`, `venue`, `organizer`, `max_seats`).
4. **`event_registrations`**: Stores student event registrations (`id`, `ticket_code`, `event_id`, `user_id`, `full_name`, `prn_number`, `email`, `phone`, `branch`, `academic_year`).
5. **`contact_messages`**: Stores inquiries submitted on the Contact page (`id`, `name`, `email`, `subject`, `message`).

---

## 3. Technology Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`fetch` API)
- **Backend:** Node.js, Express.js (`cookie-parser`, `dotenv`)
- **Database:** MySQL 8.4 (`mysql2/promise`) with local JSON fallback (`data/store.json`)

---

## 4. Key API Endpoints
- `POST /api/auth/register` — Register a new student
- `POST /api/auth/login` — Login with Email or PRN
- `GET /api/auth/me` — Get logged-in user and registered events
- `GET /api/notices`, `GET /api/notices/:id`, `POST /api/notices`, `DELETE /api/notices/:id` — Notice CRUD
- `GET /api/events`, `POST /api/events`, `DELETE /api/events/:id` — Event CRUD
- `POST /api/events/:id/register`, `GET /api/events/:id/registrations` — Event registration & participant list
- `POST /api/contact` — Submit contact message
- `GET /api/admin/overview` — Admin dashboard data
