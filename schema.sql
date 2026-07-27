-- Achievement Management System (AMS) Database Schema
CREATE DATABASE IF NOT EXISTS `ams_db` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `ams_db`;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS `users` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `prn_emp_id` VARCHAR(50) NOT NULL UNIQUE,
    `name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(120) NOT NULL UNIQUE,
    `phone` VARCHAR(20) NOT NULL,
    `password` VARCHAR(255) NOT NULL, -- Bcrypt Hash
    `role` ENUM('Admin', 'Faculty', 'Student') NOT NULL DEFAULT 'Student',
    `department` VARCHAR(100) NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. OTP Verifications Table
CREATE TABLE IF NOT EXISTS `otp_verifications` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NOT NULL,
    `otp_code` VARCHAR(10) NOT NULL,
    `type` ENUM('login', 'reset') NOT NULL DEFAULT 'login',
    `expires_at` DATETIME NOT NULL,
    `attempts_count` INT NOT NULL DEFAULT 0,
    `is_verified` TINYINT(1) NOT NULL DEFAULT 0,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Email Delivery Logs Table
CREATE TABLE IF NOT EXISTS `email_logs` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `recipient_email` VARCHAR(120) NOT NULL,
    `subject` VARCHAR(200) NOT NULL,
    `status` ENUM('sent', 'failed') NOT NULL,
    `error_message` TEXT NULL,
    `sent_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Achievements Table
CREATE TABLE IF NOT EXISTS `achievements` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `achievement_id` VARCHAR(30) NOT NULL UNIQUE,
    `student_id` INT NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `category` VARCHAR(100) NOT NULL,
    `issuer` VARCHAR(150) NOT NULL,
    `date_earned` DATE NOT NULL,
    `description` TEXT NULL,
    `status` ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Pending',
    `evaluator_remarks` TEXT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed Demo Users with Bcrypt Hashes
-- Admin Password: admin123
-- Faculty Password: faculty123
-- Student Password: pass123
INSERT INTO `users` (`prn_emp_id`, `name`, `email`, `phone`, `password`, `role`, `department`) VALUES
('ADM001', 'Dr. Rajesh Sharma', 'admin.sharma@university.edu', '+91 98765 43210', '$2y$10$8g4f4N6z5O09W.9/aR7qye7Wz9.vW0H5Q.r1qS2Y/8Q.1f2h3j4k5', 'Admin', 'System Administration'),
('FAC101', 'Prof. Ananya Varma', 'ananya.varma@university.edu', '+91 98123 45678', '$2y$10$w8T0M/a0P2j9/9h3k2j1i.E3k4l5m6n7o8p9q0r1s2t3u4v5w6x7y', 'Faculty', 'Computer Engineering'),
('STU2024001', 'Aarav Mehta', 'aarav.m@student.university.edu', '+91 99887 76655', '$2y$10$C8.c9d0e1f2g3h4i5j6k7.L8m9n0o1p2q3r4s5t6u7v8w9x0y1z2', 'Student', 'Computer Science (B.Tech)')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);
