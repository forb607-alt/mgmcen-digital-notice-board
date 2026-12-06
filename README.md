# Digital Notice Board — MGM College of Engineering, Nanded (WAD B.Tech 2nd Year Project)

A full-stack **Digital Notice Board & Campus Portal** built for **MGM College of Engineering, Nanded (MGMCEN)** using **HTML5, CSS3, Vanilla JavaScript, Node.js, Express.js, and MySQL 8.0** (with automatic local JSON fallback).

---

## Features Implemented

1. **Dynamic Home Page (`index.html`)**
   - Live urgent notice ticker & pinned "Important Notice" card
   - Latest notices fetched from backend API with branch quick-filter (`<select>` / `<option>`)
   - Live notice counts per category (`Academic`, `Examination`, `Events`, `Placements`, `General`) and Total Active Notices

2. **Full Notice Board (`notices.html`)**
   - Search by keyword, filter by Category, Branch (`CSE`, `CS_AIML`, `IT`, `ENTC`, `MECH`, `CIVIL`), and Academic Year (`FY`, `SY`, `TY`, `FINAL`)
   - Modal detail view with view counter, attachment download, printable circular, and student bookmarking

3. **Student & Faculty Registration + Authentication (`register.html`, `login.html`, `profile.html`)**
   - Student registration with PRN, mobile validation, engineering branch `<select>` dropdown, academic year, and division
   - Faculty registration with optional invite code (`MGMCEN-FAC-2026`) or Admin approval workflow
   - Login using Email or PRN number
   - Salted `crypto.scryptSync` password hashing and HMAC-SHA256 `HttpOnly` cookie sessions
   - Profile page showing bookmarked notices, registered event passes, and placement applications

4. **Events & Online Event Registration (`events.html`)**
   - Live seat availability counter & deadline info
   - Event registration form preventing duplicate PRN registrations
   - Instant printable **Digital Event Registration Pass** (e.g., `MGMCEN-EVT-2026-1001`)

5. **Examinations, Departments & Placements (`examinations.html`, `departments.html`, `placements.html`)**
   - Branch & year-wise examination timetable with print support
   - Department directory with live notice counts
   - Placement drives with CGPA eligibility validation and online application

6. **Admin & Faculty Dashboard (`admin.html`) & Helpdesk (`contact.html`)**
   - Publish notices (with PDF/Image file upload), pin/unpin, and delete
   - Create/delete events and **export event registrations to CSV**
   - Manage examination timetables and placement drives
   - View registered students, approve pending faculty accounts, and resolve student inquiries

---

## Demo Accounts

| Role    | Email / Login         | Password       |
|---------|-----------------------|----------------|
| Admin   | `admin@mgmcen.ac.in`  | `Admin@2026`   |
| Faculty | `faculty@mgmcen.ac.in`| `Faculty@2026` |
| Student | `student@mgmcen.ac.in`| `Student@2026` |

---

## Setup & Running Locally

### 1. Install Node.js (if not installed)
Download Node.js LTS from https://nodejs.org/ or run in PowerShell:
```powershell
winget install OpenJS.NodeJS.LTS
```

### 2. Install Dependencies & Start Server
```powershell
cd "D:\WAD PROJECT"
npm install
npm start
```
Then open **http://localhost:3000** in your browser (or double-click `start.bat`).

### 3. Connect to MySQL Server 8.0 (Optional — Automatic Fallback Enabled)
By default, `STORAGE_MODE=auto` in `.env`:
- If MySQL 8.0 is running and credentials in `.env` match (`DB_USER`, `DB_PASSWORD`, `DB_PORT`), the server **automatically creates `mgmcen_notice_board` from `database/schema.sql`, seeds sample data, and uses MySQL**!
- If MySQL is not started or credentials are not set yet, it smoothly uses `data/store.json` so every feature still works immediately.
- To test/initialize MySQL explicitly:
  ```powershell
  npm run init-db
  ```
