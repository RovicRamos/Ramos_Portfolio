-- Portfolio schema and seed data (MySQL / MariaDB / TiDB)

CREATE DATABASE IF NOT EXISTS `rovic_portfolio`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `rovic_portfolio`;

DROP TABLE IF EXISTS `messages`;
DROP TABLE IF EXISTS `certifications`;
DROP TABLE IF EXISTS `experience`;
DROP TABLE IF EXISTS `education`;
DROP TABLE IF EXISTS `projects`;
DROP TABLE IF EXISTS `skills`;
DROP TABLE IF EXISTS `profile`;

CREATE TABLE `profile` (
  `id` TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  `full_name` VARCHAR(120) NOT NULL,
  `title` VARCHAR(160) NOT NULL,
  `headline` VARCHAR(220) NOT NULL,
  `summary` TEXT NOT NULL,
  `about_title` VARCHAR(220) NOT NULL,
  `about_text` TEXT NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(40) DEFAULT '',
  `location` VARCHAR(150) NOT NULL,
  `github` VARCHAR(255) DEFAULT '',
  `linkedin` VARCHAR(255) DEFAULT '',
  `profile_image` VARCHAR(255) DEFAULT '/uploads/profile-rovic.jpg',
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `skills` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `skill_name` VARCHAR(100) NOT NULL,
  `category` VARCHAR(80) NOT NULL DEFAULT 'Languages',
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `projects` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `project_title` VARCHAR(160) NOT NULL,
  `role` VARCHAR(120) NOT NULL DEFAULT 'Developer',
  `status` VARCHAR(40) NOT NULL DEFAULT 'completed',
  `period` VARCHAR(80) DEFAULT '',
  `description` TEXT NOT NULL,
  `tools` VARCHAR(255) NOT NULL,
  `project_link` VARCHAR(255) DEFAULT '',
  `repo_link` VARCHAR(255) DEFAULT '',
  `is_featured` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `education` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `school` VARCHAR(160) NOT NULL,
  `degree` VARCHAR(180) NOT NULL,
  `period` VARCHAR(80) NOT NULL,
  `location` VARCHAR(120) DEFAULT '',
  `description` TEXT,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `experience` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `job_title` VARCHAR(160) NOT NULL,
  `company` VARCHAR(160) NOT NULL,
  `period` VARCHAR(80) NOT NULL,
  `location` VARCHAR(120) DEFAULT '',
  `description` TEXT,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `certifications` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(180) NOT NULL,
  `issuer` VARCHAR(160) NOT NULL,
  `period` VARCHAR(80) NOT NULL,
  `details` TEXT,
  `credential_url` VARCHAR(255) DEFAULT '',
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `sender_name` VARCHAR(120) NOT NULL,
  `sender_email` VARCHAR(150) NOT NULL,
  `subject` VARCHAR(160) DEFAULT '',
  `message` TEXT NOT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `profile` (
  `id`, `full_name`, `title`, `headline`, `summary`, `about_title`, `about_text`,
  `email`, `phone`, `location`, `github`, `linkedin`, `profile_image`
) VALUES (
  1,
  'Rovic Fermin Ramos',
  'BS Computer Science Student',
  'Full-stack web, Android development, and database design.',
  '3rd-year Computer Science student at Western Mindanao State University. I build web apps, Android games, and structured databases, and like tinkering with low-level systems and machine learning.',
  'A bit about what I build',
  'I am a 3rd-year BS Computer Science student at Western Mindanao State University in Zamboanga City. Most of my work focuses on full-stack web development, Android apps in Kotlin, and relational database design.\n\nOutside of class projects, I enjoy exploring low-level systems like x86-64 assembly, game modding, and machine learning.',
  'rovicramosfermin@gmail.com',
  '09663258424',
  'Zamboanga City, Philippines',
  'https://github.com/RovicRamos',
  '',
  '/uploads/profile-rovic.jpg'
);

INSERT INTO `skills` (`skill_name`, `category`, `sort_order`) VALUES
('PHP', 'Languages', 1),
('Python', 'Languages', 2),
('JavaScript', 'Languages', 3),
('C++', 'Languages', 4),
('Kotlin', 'Languages', 5),
('Java', 'Languages', 6),
('SQL', 'Languages', 7),
('HTML', 'Languages', 8),
('CSS', 'Languages', 9),
('XML', 'Languages', 10),
('Assembly (x86-64)', 'Languages', 11),
('Laravel', 'Frameworks & Libraries', 1),
('Django', 'Frameworks & Libraries', 2),
('Bootstrap', 'Frameworks & Libraries', 3),
('Visual Studio Code', 'Tools & Environments', 1),
('Android Studio', 'Tools & Environments', 2),
('Gradle', 'Tools & Environments', 3),
('XAMPP (Apache & MySQL)', 'Tools & Environments', 4),
('phpMyAdmin', 'Tools & Environments', 5),
('Postman', 'Tools & Environments', 6),
('Git / GitHub', 'Tools & Environments', 7),
('MinGW-w64 GCC', 'Tools & Environments', 8),
('Cheat Engine', 'Tools & Environments', 9),
('PowerShell', 'Tools & Environments', 10);

INSERT INTO `projects` (`project_title`, `role`, `status`, `period`, `description`, `tools`, `project_link`, `repo_link`, `is_featured`, `sort_order`) VALUES
('Lex', 'Android Developer', 'completed', 'Android App',
 'Android word puzzle game inspired by Bookworm with multiple game modes, 10-level progression, timers, and custom character artwork.',
 'Kotlin, Android SDK, XML, Gradle', '', 'https://github.com/RovicRamos/Lex', 1, 1),
('Seoul Bike Sharing Demand Prediction', 'ML & Web Developer', 'completed', 'CC105 Project',
 'Machine learning project covering EDA, feature engineering, and regression modeling, deployed with an interactive Django web interface.',
 'Python, Jupyter, Django', '', '', 1, 2),
('Training Management System (TMS)', 'Full-Stack Developer', 'completed', 'Web App',
 'Web platform with user authentication, role-based middleware access control, and an admin dashboard for managing trainings.',
 'Laravel, PHP, MySQL', '', '', 1, 3),
('Employee Management Web Application', 'Full-Stack Developer', 'completed', 'REST API',
 'Full-stack employee management web app backed by a core PHP REST API, tested and validated with Postman.',
 'Core PHP, MySQL/PDO, Vanilla JavaScript, Pure CSS', '', '', 1, 4),
('WMSU Garments Online Reservation & Inventory System', 'Database Designer', 'completed', 'Database Design',
 'Database scoping and Enhanced Entity-Relationship (EER) modeling for a garments reservation and inventory management platform.',
 'Database Design, EER Modeling, SQL', '', '', 1, 5),
('Pokedex Web App', 'Front-End Developer', 'completed', 'Web App',
 'Responsive Pokedex web app for browsing and looking up Pokemon details on desktop and mobile screens.',
 'HTML, CSS, Bootstrap, JavaScript', '', 'https://github.com/RovicRamos/Pokedex', 1, 6);

INSERT INTO `education` (`school`, `degree`, `period`, `location`, `description`, `sort_order`) VALUES
('Western Mindanao State University (WMSU)', 'Bachelor of Science in Computer Science (3rd Year)', 'Present', 'Zamboanga City, Philippines',
 'Coursework focused on web development, Android development, database systems, algorithms, and machine learning.', 1);

INSERT INTO `experience` (`job_title`, `company`, `period`, `location`, `description`, `sort_order`) VALUES
('On-the-Job Trainee (OJT)', 'OJT Practicum', 'April 2026', 'Zamboanga City, Philippines',
 'Completed a 28-hour weekly schedule in April 2026 toward a 252-hour OJT requirement.', 1),
('Student Participant (Nexus Data Solutions)', 'Wadhwani Entrepreneurship Ignite Full - Philippines Cohort', 'September 2026', 'Philippines',
 'Developed venture concepts including Nexus Data Solutions as part of the Philippines cohort.', 2);

INSERT INTO `certifications` (`title`, `issuer`, `period`, `details`, `credential_url`, `sort_order`) VALUES
('Wadhwani Entrepreneurship Ignite Full - Philippines Cohort', 'Wadhwani Foundation', 'September 2026',
 'Developed venture concepts including Nexus Data Solutions.', '', 1),
('PhiCSS Part 1 & Part 2: Women in Tech Community Session', 'PhiCSS', 'March 2026',
 'Attended Parts 1 and 2 of the Women in Tech community sessions.', '', 2);
