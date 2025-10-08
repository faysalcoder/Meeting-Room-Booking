<?php
// Include Composer autoload first
require __DIR__ . "/vendor/autoload.php"; 
require "config.php";

use Firebase\JWT\JWT;
use Firebase\JWT\Key;

// Read input
$data = json_decode(file_get_contents("php://input"), true);
$email = $data['email'] ?? null;
$password = $data['password'] ?? null;

if (!$email || !$password) {
    http_response_code(400);
    echo json_encode(["message" => "Email and password required"]);
    exit;
}

// Fetch user from database
$stmt = $userDB->prepare("SELECT user_id, email, password, name, role FROM users WHERE email=? LIMIT 1");
$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();
$user = $result->fetch_assoc();

if (!$user) {
    http_response_code(401);
    echo json_encode(["message" => "Invalid email or password"]);
    exit;
}

$valid = false;

// bcrypt
if (substr($user['password'], 0, 2) === '$2') {
    $valid = password_verify($password, $user['password']);
}
// MD5 fallback
elseif (strlen($user['password']) === 32) {
    $valid = md5($password) === $user['password'];
}
// plaintext fallback
else {
    $valid = $password === $user['password'];
}

if (!$valid) {
    http_response_code(401);
    echo json_encode(["message" => "Invalid email or password"]);
    exit;
}

// Create JWT
$payload = [
    "id" => $user['user_id'],
    "email" => $user['email'],
    "name" => $user['name'],
    "role" => $user['role'] ?? "user",
    "exp" => time() + $JWT_EXPIRES_IN
];

$token = JWT::encode($payload, $JWT_SECRET, 'HS256');

// Return token + user info
echo json_encode(["token" => $token, "user" => $payload]);
