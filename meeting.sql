-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Oct 08, 2025 at 05:40 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `meeting`
--

-- --------------------------------------------------------

--
-- Table structure for table `active_user`
--

CREATE TABLE `active_user` (
  `user_id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `employee_id` varchar(100) NOT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `designation` varchar(255) DEFAULT NULL,
  `profile_img` varchar(255) DEFAULT NULL,
  `role` int(11) NOT NULL,
  `password` varchar(255) NOT NULL,
  `log` timestamp NOT NULL DEFAULT current_timestamp(),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `active_user`
--

INSERT INTO `active_user` (`user_id`, `name`, `email`, `employee_id`, `phone`, `designation`, `profile_img`, `role`, `password`, `log`, `created_at`) VALUES
(68, 'Md. Mhutashin Billa', 'mhutashim@swish.international', '10114', '', 'Junior Web Executive', '', 0, '$2y$10$Qzjcub.haH5vKJjPD9FCquFgfQN12ATLF4Hv42T02t5DVVF5GBVUW', '2025-10-07 12:51:44', '2025-10-07 12:51:44'),
(371, 'Md Faysal Sikder', 'sikder.swish@gmail.com', '10173', '01331757437', 'Senior Web Analyst', 'http://sop.swish.global/admin/img/Image_20250910173746_4_24.jpg', 1, '$2y$10$1bLjjN7vxp6okJ0KS9AI4.pj2ZSikWNtGTjB6OX67.U0rsNyH8uvy', '2025-10-07 09:51:49', '2025-10-07 09:51:49');

-- --------------------------------------------------------

--
-- Table structure for table `meetings`
--

CREATE TABLE `meetings` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `start` datetime NOT NULL,
  `end` datetime DEFAULT NULL,
  `userId` int(11) NOT NULL,
  `roomId` int(11) DEFAULT NULL,
  `team` varchar(255) DEFAULT NULL,
  `department` varchar(255) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `employee_id` varchar(50) DEFAULT NULL,
  `designation` varchar(100) DEFAULT NULL,
  `name` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `meetings`
--

INSERT INTO `meetings` (`id`, `title`, `start`, `end`, `userId`, `roomId`, `team`, `department`, `created_at`, `employee_id`, `designation`, `name`) VALUES
(90, 'Test', '2025-10-07 13:00:00', '2025-10-07 14:00:00', 0, 4, 'Web Team', 'Marketing, Brand & Communication', '2025-10-07 12:23:12', '10173', 'Senior Web Analyst', 'Md Faysal Sikder'),
(102, 'Test', '2025-10-07 14:00:00', '2025-10-07 15:00:00', 0, 3, 'Web Team', 'Marketing, Brand & Communication', '2025-10-07 15:14:27', '10173', 'Senior Web Analyst', 'Md Faysal Sikder'),
(104, 'Hello', '2025-10-07 17:00:00', '2025-10-07 18:00:00', 0, 1, 'Web Team', 'Marketing, Brand & Communication', '2025-10-07 16:05:44', '10173', 'Senior Web Analyst', 'Md Faysal Sikder');

-- --------------------------------------------------------

--
-- Table structure for table `pending_meetings`
--

CREATE TABLE `pending_meetings` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `start` datetime NOT NULL,
  `end` datetime NOT NULL,
  `roomId` int(11) NOT NULL,
  `team` varchar(100) DEFAULT NULL,
  `department` varchar(100) DEFAULT NULL,
  `employee_id` varchar(50) NOT NULL,
  `designation` varchar(100) DEFAULT NULL,
  `name` varchar(255) DEFAULT NULL,
  `status` enum('pending','declined') NOT NULL DEFAULT 'pending',
  `decline_reason` text DEFAULT NULL,
  `declined_by` varchar(100) DEFAULT NULL,
  `declined_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `pending_meetings`
--

INSERT INTO `pending_meetings` (`id`, `title`, `start`, `end`, `roomId`, `team`, `department`, `employee_id`, `designation`, `name`, `status`, `decline_reason`, `declined_by`, `declined_at`, `created_at`) VALUES
(10, 'Test', '2025-10-07 14:00:00', '2025-10-07 15:00:00', 2, 'Web Team', 'Marketing, Brand & Communication', '10173', 'Senior Web Analyst', 'Md Faysal Sikder', 'declined', '', 'Admin', '2025-10-07 15:14:19', '2025-10-07 13:36:35'),
(13, 'Test', '2025-10-07 14:00:00', '2025-10-07 15:00:00', 1, 'Web Team', 'Marketing, Brand & Communication', '10173', 'Senior Web Analyst', 'Md Faysal Sikder', 'pending', NULL, NULL, NULL, '2025-10-07 13:47:01'),
(35, 'Test', '2025-10-07 17:00:00', '2025-10-07 18:00:00', 4, 'Web Team', 'Marketing, Brand & Communication', '10173', 'Senior Web Analyst', 'Md Faysal Sikder', 'pending', NULL, NULL, NULL, '2025-10-07 16:05:27'),
(36, 'Test', '2025-10-07 18:00:00', '2025-10-07 19:00:00', 2, 'Web Team', 'Brand & Communications', '10173', 'Senior Web Analyst', 'Md Faysal Sikder', 'declined', '', 'Admin', '2025-10-07 16:31:41', '2025-10-07 16:31:30');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `active_user`
--
ALTER TABLE `active_user`
  ADD PRIMARY KEY (`user_id`);

--
-- Indexes for table `meetings`
--
ALTER TABLE `meetings`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `pending_meetings`
--
ALTER TABLE `pending_meetings`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_room_start_end` (`roomId`,`start`,`end`),
  ADD KEY `idx_status` (`status`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `meetings`
--
ALTER TABLE `meetings`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=105;

--
-- AUTO_INCREMENT for table `pending_meetings`
--
ALTER TABLE `pending_meetings`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=37;

DELIMITER $$
--
-- Events
--
CREATE DEFINER=`root`@`localhost` EVENT `remove_old_active_users` ON SCHEDULE EVERY 5 MINUTE STARTS '2025-10-04 16:10:22' ON COMPLETION NOT PRESERVE ENABLE DO DELETE FROM active_user WHERE created_at < (NOW() - INTERVAL 1 HOUR)$$

DELIMITER ;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
