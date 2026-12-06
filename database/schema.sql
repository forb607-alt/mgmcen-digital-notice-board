-- Digital Notice Board - MGMCEN (MGM College of Engineering, Nanded)
-- MySQL 8.0 Database Schema

CREATE DATABASE IF NOT EXISTS mgmcen_notice_board
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE mgmcen_notice_board;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  prn_number VARCHAR(40) UNIQUE NULL,
  phone VARCHAR(20) NOT NULL,
  branch ENUM('CSE', 'CS_AIML', 'IT', 'ENTC', 'MECH', 'CIVIL', 'ADMIN') NOT NULL DEFAULT 'CSE',
  academic_year ENUM('FY', 'SY', 'TY', 'FINAL', 'FACULTY') NOT NULL DEFAULT 'SY',
  division VARCHAR(10) NOT NULL DEFAULT 'A',
  role ENUM('student', 'faculty', 'admin') NOT NULL DEFAULT 'student',
  is_approved TINYINT(1) NOT NULL DEFAULT 1,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  summary VARCHAR(350) NOT NULL,
  content TEXT NOT NULL,
  category ENUM('Academic', 'Examination', 'Events', 'Placements', 'General') NOT NULL DEFAULT 'General',
  branch ENUM('ALL', 'CSE', 'CS_AIML', 'IT', 'ENTC', 'MECH', 'CIVIL') NOT NULL DEFAULT 'ALL',
  target_year ENUM('ALL', 'FY', 'SY', 'TY', 'FINAL') NOT NULL DEFAULT 'ALL',
  priority ENUM('normal', 'urgent') NOT NULL DEFAULT 'normal',
  is_pinned TINYINT(1) NOT NULL DEFAULT 0,
  attachment_url VARCHAR(255) NULL,
  attachment_name VARCHAR(200) NULL,
  notice_date DATE NOT NULL,
  posted_by INT NULL,
  posted_by_name VARCHAR(120) NOT NULL,
  views INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notices_user FOREIGN KEY (posted_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS bookmarks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  notice_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_notice (user_id, notice_id),
  CONSTRAINT fk_bookmarks_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_bookmarks_notice FOREIGN KEY (notice_id) REFERENCES notices(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  category ENUM('Technical', 'Cultural', 'Workshop', 'Sports', 'Seminar') NOT NULL DEFAULT 'Technical',
  branch ENUM('ALL', 'CSE', 'CS_AIML', 'IT', 'ENTC', 'MECH', 'CIVIL') NOT NULL DEFAULT 'ALL',
  event_date DATE NOT NULL,
  event_time VARCHAR(40) NOT NULL,
  venue VARCHAR(160) NOT NULL,
  organizer VARCHAR(150) NOT NULL,
  max_seats INT NOT NULL DEFAULT 100,
  registration_deadline DATE NOT NULL,
  team_allowed TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('open', 'closed', 'completed') NOT NULL DEFAULT 'open',
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_events_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS event_registrations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ticket_code VARCHAR(40) NOT NULL UNIQUE,
  event_id INT NOT NULL,
  user_id INT NULL,
  full_name VARCHAR(120) NOT NULL,
  prn_number VARCHAR(40) NOT NULL,
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  branch ENUM('CSE', 'CS_AIML', 'IT', 'ENTC', 'MECH', 'CIVIL') NOT NULL,
  academic_year ENUM('FY', 'SY', 'TY', 'FINAL') NOT NULL,
  team_name VARCHAR(100) NULL,
  remarks VARCHAR(300) NULL,
  registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_event_prn (event_id, prn_number),
  CONSTRAINT fk_event_reg_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  CONSTRAINT fk_event_reg_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS exams (
  id INT AUTO_INCREMENT PRIMARY KEY,
  exam_name VARCHAR(160) NOT NULL,
  subject_code VARCHAR(30) NOT NULL,
  subject_name VARCHAR(160) NOT NULL,
  branch ENUM('CSE', 'CS_AIML', 'IT', 'ENTC', 'MECH', 'CIVIL') NOT NULL,
  academic_year ENUM('FY', 'SY', 'TY', 'FINAL') NOT NULL,
  semester VARCHAR(20) NOT NULL,
  exam_date DATE NOT NULL,
  exam_time VARCHAR(50) NOT NULL,
  room_no VARCHAR(60) NOT NULL,
  instructions VARCHAR(300) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS placements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_name VARCHAR(160) NOT NULL,
  role_title VARCHAR(160) NOT NULL,
  package_lpa VARCHAR(50) NOT NULL,
  eligible_branches VARCHAR(120) NOT NULL,
  min_cgpa DECIMAL(3,2) NOT NULL DEFAULT 6.00,
  drive_date DATE NOT NULL,
  deadline_date DATE NOT NULL,
  location VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  status ENUM('open', 'closed') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS placement_applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  placement_id INT NOT NULL,
  user_id INT NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  prn_number VARCHAR(40) NOT NULL,
  email VARCHAR(160) NOT NULL,
  branch ENUM('CSE', 'CS_AIML', 'IT', 'ENTC', 'MECH', 'CIVIL') NOT NULL,
  cgpa DECIMAL(4,2) NOT NULL,
  skills VARCHAR(250) NULL,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_placement_user (placement_id, user_id),
  CONSTRAINT fk_place_app_drive FOREIGN KEY (placement_id) REFERENCES placements(id) ON DELETE CASCADE,
  CONSTRAINT fk_place_app_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  branch VARCHAR(40) NULL,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('new', 'resolved') NOT NULL DEFAULT 'new',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
