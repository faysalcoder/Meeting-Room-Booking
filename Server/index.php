<?php
header("Content-Type: application/json");

$allowedOrigins = [
    "http://localhost:5173",   // React dev server (HTTP)
    "https://localhost:5173",  // React dev server (HTTPS)
    "http://localhost",        // PHP local
    "https://localhost"        // PHP local (HTTPS)
];

// Get the origin of the request
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

// Set CORS headers if origin is allowed
if (in_array($origin, $allowedOrigins)) {
    header("Access-Control-Allow-Origin: $origin");
    header("Access-Control-Allow-Credentials: true");
    header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type, Authorization");
}

// Handle preflight request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

$path = $_GET['path'] ?? '';

switch ($path) {
    case '':
        echo json_encode(["ok" => true, "message" => "Meeting backend running"]);
        break;
    case 'login':
        include "login.php";
        break;
    case 'meetings':
        include "meetings.php";
        break;
    case 'active_users':
        include "active_users.php";
        break;
    case 'me':
        include "me.php";
        break;
    default:
        http_response_code(404);
        echo json_encode(["message" => "Not found"]);
}
