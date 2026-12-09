-- Digital Notice Board - MGMCEN (MGM College of Engineering, Nanded)
-- MySQL Database Schema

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
  branch VARCHAR(30) NOT NULL DEFAULT 'CSE',
  academic_year VARCHAR(20) NOT NULL DEFAULT 'SY',
  role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  summary VARCHAR(350) NOT NULL,
  content TEXT NOT NULL,
  category ENUM('Academic', 'Examination', 'Events', 'General') NOT NULL DEFAULT 'General',
  branch VARCHAR(30) NOT NULL DEFAULT 'ALL',
  notice_date DATE NOT NULL,
  posted_by_name VARCHAR(120) NOT NULL DEFAULT 'Admin',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  event_date DATE NOT NULL,
  event_time VARCHAR(40) NOT NULL,
  venue VARCHAR(160) NOT NULL,
  organizer VARCHAR(150) NOT NULL,
  max_seats INT NOT NULL DEFAULT 100,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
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
  branch VARCHAR(30) NOT NULL,
  academic_year VARCHAR(20) NOT NULL,
  registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_event_prn (event_id, prn_number),
  CONSTRAINT fk_event_reg_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  CONSTRAINT fk_event_reg_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
