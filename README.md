# Digital Notice Board — MGM College of Engineering, Nanded (WAD B.Tech 2nd Year Project)

A full-stack **Digital Notice Board** web application built for **MGM College of Engineering, Nanded (MGMCEN)** using **HTML5, CSS3, JavaScript, Node.js, Express.js, and MySQL 8.4**.

---

## Features

1. **Home Page (`index.html`)**
   - Latest college notices with category counts (`Academic`, `Examination`, `Events`, `General`) and Total Notices counter
   - Quick Links section (`All Notices`)
2. **All Notices (`notices.html`)**
   - Category tabs (`All Notices`, `Academic`, `Examination`, `Events`, `General`) and click-to-read modal
3. **Events & Registration (`events.html`)**
   - Upcoming events list with seat counts and online registration form (`Branch` `<select>` dropdown, duplicate PRN check, instant Pass ID)
4. **Student Registration & Login (`register.html`, `login.html`, `profile.html`)**
   - Student registration with PRN, branch `<select>`, academic year `<select>`, and salted `scrypt` password hashing
   - Login with Email or PRN and student profile page showing registered event passes
5. **Admin Panel (`admin.html`) & Contact (`contact.html`)**
   - Add and delete notices, add/delete events, view event participants, and view registered users & contact messages

---

## Setup & Running Locally

1. Copy `.env.example` to `.env` and set your MySQL credentials (`DB_USER`, `DB_PASSWORD`).
2. Install packages and initialize MySQL:
   ```powershell
   cd "D:\WAD PROJECT"
   npm install
   npm run init-db
   npm start
   ```
3. Open **`http://localhost:3000`** (or double-click `start.bat`).
