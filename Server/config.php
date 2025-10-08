<?php
require __DIR__ . "/vendor/autoload.php"; // autoload Composer libs

use Dotenv\Dotenv;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

// Load .env variables
$dotenv = Dotenv::createImmutable(__DIR__);
$dotenv->load();

// Users DB
$userDB = new mysqli(
    $_ENV['USER_DB_HOST'],
    $_ENV['USER_DB_USER'],
    $_ENV['USER_DB_PASSWORD'],
    $_ENV['USER_DB_NAME']
);

// Meetings DB
$meetingDB = new mysqli(
    $_ENV['MEETING_DB_HOST'],
    $_ENV['MEETING_DB_USER'],
    $_ENV['MEETING_DB_PASSWORD'],
    $_ENV['MEETING_DB_NAME']
);

// Check connections
if ($userDB->connect_error || $meetingDB->connect_error) {
    die(json_encode(["error" => "Database connection failed"]));
}

// JWT config
$JWT_SECRET = $_ENV['JWT_SECRET'] ?? "change_this_to_something_secure";
$JWT_EXPIRES_IN = $_ENV['JWT_EXPIRES_IN'] ?? 3600; // default 1 hour
