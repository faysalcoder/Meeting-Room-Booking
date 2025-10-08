<?php
require __DIR__ . "/vendor/autoload.php"; // autoload Composer libs
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

// --- Users DB ---
$userDBHost = "staging.swish.global";
$userDBUser = "u868821955_userSOP";
$userDBPassword = "Swish@2025";
$userDBName = "u868821955_userSOP";

// --- Meetings DB ---
$meetingDBHost = "staging.swish.global";
$meetingDBUser = "u868821955_meeting";
$meetingDBPassword = "Swish@2025";
$meetingDBName = "u868821955_meeting";

// --- JWT configuration ---
$JWT_SECRET = "b6a0e6e8b29eac3d3b2dd22624065ee718eb87f8b9818f8430d135c48f816643b4d2b07c32c7f908abb403bb09af7800b590f6212e85a6aa1ce558f4accfedcb";
$JWT_EXPIRES_IN = 3600; // seconds

// --- Create DB connections ---
$userDB = new mysqli($userDBHost, $userDBUser, $userDBPassword, $userDBName);
$meetingDB = new mysqli($meetingDBHost, $meetingDBUser, $meetingDBPassword, $meetingDBName);

// --- Check connections ---
if ($userDB->connect_error || $meetingDB->connect_error) {
    die(json_encode(["error" => "Database connection failed"]));
}
