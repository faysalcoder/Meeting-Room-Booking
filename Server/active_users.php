<?php
require "config.php";

// Step 1: Remove users who have been active for more than 1 hour
if (!$meetingDB->query("DELETE FROM active_user WHERE created_at < (NOW() - INTERVAL 1 HOUR)")) {
    error_log("Failed to delete old users: " . $meetingDB->error);
}

// Step 2: Fetch all currently active users
$result = $meetingDB->query("SELECT employee_id, name, designation, role FROM active_user ORDER BY name");

// Step 3: Prepare array of users
$users = [];
while ($row = $result->fetch_assoc()) {
    $users[] = $row;
}

// Step 4: Send JSON response
header('Content-Type: application/json');
echo json_encode($users);
?>
