<?php
// meeting-api.php
// Single-file API: meetings + pending_meetings + active_user
// - Preserves original behavior
// - Uses prepared statements & transactions where needed
// - Adds server-side conflict check when creating pending booking
// - Sends email via Mailgun HTTP API (fallback to mail())

// -------------------- CORS --------------------
$allowedOrigins = [
    "http://localhost:5173",
    "http://localhost",
    "https://your-live-domain.com" // <-- adapt to your real domain(s)
];
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: $origin");
    header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type, Authorization");
    header("Access-Control-Max-Age: 86400");
}

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

header("Content-Type: application/json; charset=utf-8");

// -------------------- Database --------------------
// Provide $meetingDB (mysqli) from config.php
require_once "config.php"; // ensure this sets $meetingDB (mysqli) and handles errors
if (!isset($meetingDB) || !($meetingDB instanceof mysqli)) {
    http_response_code(500);
    echo json_encode(["message" => "Database not configured. Ensure config.php defines \$meetingDB (mysqli)."]);
    exit;
}

// -------------------- Email provider config (Mailgun primary, mail() fallback) --------------------
// Set these values in server environment variables for security
// -------------------- Email (direct Mailgun config) --------------------
// NOTE: Replace the placeholders below with your real Mailgun values.
// For production, prefer environment variables instead.
$mailConfig = [
    'provider' => 'mailgun',
    'mailgun' => [
        // example: "mg.yourdomain.com" or "yourdomain.com" depending on Mailgun setup
        'domain' => '',

        // full API key from Mailgun (starts with "key-...")
        // <<< REPLACE THIS WITH YOUR MAILGUN API KEY >>>
        'api_key' => '',

        // 'us' or 'eu' depending on your Mailgun account region
        'region'  => 'us',

        // the From address that will appear to recipients
        'from_email' => '',

        // the display name for the From
        'from_name' => '',
    ],

    // fallback to PHP mail() if Mailgun fails
    'php_mail' => [
        'from_email' => 'system@swish.international',
        'from_name' => 'Swish Global',
    ],

    // Try Mailgun first, then PHP mail() if Mailgun fails.
    'fallback_order' => ['mailgun', 'php_mail'],
];

// Admins to notify on new pending meetings (direct)
$adminEmails = [
    'sikder@swish.international'
];


// -------------------- Helpers --------------------
function json_exit($data, $status = 200)
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function log_error($msg)
{
    error_log($msg);
}

// Convert array to references for bind_param using call_user_func_array
function refValues(array $arr)
{
    $refs = [];
    foreach ($arr as $key => $value) {
        $refs[$key] = &$arr[$key];
    }
    return $refs;
}

/* -------------------------
   Mailgun HTTP API sender
   - Uses curl
   - Returns true on success, false on failure
------------------------- */
function send_via_mailgun($to, $subject, $html, $cfg)
{
    if (empty($cfg) || empty($cfg['domain']) || empty($cfg['api_key']) || empty($cfg['from_email'])) {
        error_log("Mailgun config incomplete");
        return false;
    }

    $domain = $cfg['domain'];
    $apiKey = $cfg['api_key'];
    $fromEmail = $cfg['from_email'];
    $fromName = $cfg['from_name'] ?? '';

    $region = $cfg['region'] ?? 'us';
    $endpoint = ($region === 'eu')
        ? "https://api.eu.mailgun.net/v3/{$domain}/messages"
        : "https://api.mailgun.net/v3/{$domain}/messages";

    $post = [
        'from' => ($fromName ? "{$fromName} <{$fromEmail}>" : $fromEmail),
        'to' => $to,
        'subject' => $subject,
        'html' => $html
    ];

    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $endpoint);
    curl_setopt($ch, CURLOPT_USERPWD, "api:{$apiKey}");
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $post);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 15);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);
    $resp = curl_exec($ch);
    $errNo = curl_errno($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($errNo) {
        error_log("Mailgun curl error: {$errNo} - resp: {$resp}");
        return false;
    }
    if ($httpCode >= 200 && $httpCode < 300) return true;

    error_log("Mailgun HTTP {$httpCode}: {$resp}");
    return false;
}

/* -------------------------
   PHP mail() fallback
------------------------- */
function send_via_php_mail($to, $subject, $html, $cfg)
{
    $fromEmail = $cfg['from_email'] ?? 'no-reply@localhost';
    $fromName = $cfg['from_name'] ?? '';
    $headers = "MIME-Version: 1.0\r\n";
    $headers .= "Content-type: text/html; charset=utf-8\r\n";
    $headers .= "From: " . ($fromName ? "{$fromName} <{$fromEmail}>" : $fromEmail) . "\r\n";
    $ok = @mail($to, $subject, $html, $headers);
    if (!$ok) error_log("PHP mail() failed for {$to}");
    return $ok;
}

/* -------------------------
   Unified send_email() — tries provider then fallback(s)
------------------------- */
function send_email($to, $subject, $html, $globalConfig)
{
    if (!is_array($globalConfig) || empty($globalConfig['provider'])) {
        error_log("send_email: mailConfig not set properly");
        return false;
    }

    $provider = $globalConfig['provider'];
    $order = $globalConfig['fallback_order'] ?? [$provider];

    foreach ($order as $p) {
        if ($p === 'mailgun' && isset($globalConfig['mailgun'])) {
            $ok = send_via_mailgun($to, $subject, $html, $globalConfig['mailgun']);
            if ($ok) return true;
        } elseif ($p === 'php_mail' && isset($globalConfig['php_mail'])) {
            $ok = send_via_php_mail($to, $subject, $html, $globalConfig['php_mail']);
            if ($ok) return true;
        } else {
            // unknown provider entry - skip
            continue;
        }
        // attempt failed, continue to next fallback
    }

    error_log("send_email: All configured providers failed for recipient {$to}");
    return false;
}

/* -------------------------
   Fetch active_user by employee_id(s)
   Returns first matched row or null
------------------------- */
function fetch_active_user_by_ids($db, array $empIds)
{
    if (count($empIds) === 0) return null;

    $placeholders = implode(',', array_fill(0, count($empIds), '?'));
    $types = str_repeat('s', count($empIds));
    $sql = "SELECT employee_id, designation, name, email FROM active_user WHERE employee_id IN ($placeholders) LIMIT 1";

    $stmt = $db->prepare($sql);
    if ($stmt === false) {
        log_error("Prepare failed: " . $db->error);
        return null;
    }

    // bind params dynamically
    $bindParams = array_merge([$types], $empIds);
    call_user_func_array([$stmt, 'bind_param'], refValues($bindParams));
    $stmt->execute();
    $res = $stmt->get_result();
    $row = $res->fetch_assoc();
    $stmt->close();
    return $row ?: null;
}

/* -------------------------
   Admin check stub (replace with real auth)
------------------------- */
function require_admin_or_exit()
{
    // implement your auth (session/JWT) here
    return true;
}

/* -------------------------
   Route handling
------------------------- */
$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? intval($_GET['id']) : null;
$action = $_GET['action'] ?? null;

/* -------------------------
   GET: Active users
------------------------- */
if ($method === 'GET' && $action === 'active_users') {
    $result = $meetingDB->query("SELECT employee_id, name, designation, role, email FROM active_user ORDER BY name");
    if ($result === false) {
        json_exit(["message" => "DB error", "error" => $meetingDB->error], 500);
    }
    $users = [];
    while ($row = $result->fetch_assoc()) $users[] = $row;
    json_exit($users);
}

/* -------------------------
   GET: Pending (includes declined)
------------------------- */
if ($method === 'GET' && $action === 'pending') {
    $result = $meetingDB->query("SELECT * FROM pending_meetings ORDER BY created_at DESC");
    if ($result === false) {
        json_exit(["message" => "DB error", "error" => $meetingDB->error], 500);
    }
    $rows = [];
    while ($row = $result->fetch_assoc()) $rows[] = $row;
    json_exit($rows);
}

/* -------------------------
   GET: All approved meetings
------------------------- */
if ($method === 'GET' && $action === null) {
    $result = $meetingDB->query("SELECT * FROM meetings ORDER BY start");
    if ($result === false) {
        json_exit(["message" => "DB error", "error" => $meetingDB->error], 500);
    }
    $meetings = [];
    while ($row = $result->fetch_assoc()) $meetings[] = $row;
    json_exit($meetings);
}

/* -------------------------
   POST: Create Pending Meeting
   - server-side conflict check against approved meetings
   - insert pending row, notify admins (best-effort)
------------------------- */
elseif ($method === 'POST' && $action === null) {
    global $mailConfig, $meetingDB, $adminEmails;

    $data = json_decode(file_get_contents("php://input"), true);
    if (!is_array($data)) json_exit(["message" => "Invalid JSON body"], 400);

    $title = trim($data['title'] ?? '');
    $start = trim($data['start'] ?? '');
    $end = trim($data['end'] ?? '');
    $roomId = isset($data['roomId']) ? intval($data['roomId']) : null;
    $team = $data['team'] ?? null;
    $department = $data['department'] ?? null;
    $employeeIdFromForm = $data['employee_id'] ?? null;

    if (!$title || !$start || !$end || !$roomId || !$employeeIdFromForm) {
        json_exit(["message" => "title, start, end, roomId, and employee_id are required"], 400);
    }

    $empIds = is_array($employeeIdFromForm) ? $employeeIdFromForm : [$employeeIdFromForm];

    // Validate employee_id exists
    $user = fetch_active_user_by_ids($meetingDB, $empIds);
    if (!$user) {
        json_exit(["message" => "Not correct your employee id , Please loggin again."], 400);
    }

    $employee_id = $meetingDB->real_escape_string($user['employee_id']); // safe copy
    $designation = $user['designation'];
    $name = $user['name'];

    // SERVER-SIDE CONFLICT CHECK: ensure no approved meeting already overlaps
    $confStmt = $meetingDB->prepare("SELECT * FROM meetings WHERE roomId = ? AND start < ? AND end > ? LIMIT 1");
    if ($confStmt === false) {
        json_exit(["message" => "DB prepare failed (conflict check)", "error" => $meetingDB->error], 500);
    }
    $confStmt->bind_param("iss", $roomId, $end, $start);
    $confStmt->execute();
    $confRes = $confStmt->get_result();
    if ($confRes && $confRes->num_rows > 0) {
        $conflict = $confRes->fetch_assoc();
        $confStmt->close();
        json_exit(["message" => "Conflict with existing approved meeting", "conflict" => $conflict], 409);
    }
    $confStmt->close();

    // Insert into pending_meetings
    $stmt = $meetingDB->prepare("INSERT INTO pending_meetings (title, start, end, roomId, team, department, employee_id, designation, name, created_at, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), 'pending')");
    if ($stmt === false) {
        json_exit(["message" => "DB prepare failed (insert pending)", "error" => $meetingDB->error], 500);
    }
    $stmt->bind_param("sssisssss", $title, $start, $end, $roomId, $team, $department, $employee_id, $designation, $name);
    $ok = $stmt->execute();
    if (!$ok) {
        $err = $stmt->error;
        $stmt->close();
        json_exit(["message" => "Failed to create pending meeting", "error" => $err], 500);
    }
    $insertId = $stmt->insert_id;
    $stmt->close();

    // Email to admin notifying new pending meeting (best-effort)
    $subject = "New Pending Meeting Request";
    $body = "
        <p>Dear Admin,</p>
        <p>A new meeting request is pending approval.</p>
        <ul>
            <li><b>Title:</b> {$title}</li>
            <li><b>Employee:</b> {$name} ({$employee_id})</li>
            <li><b>Start:</b> {$start}</li>
            <li><b>End:</b> {$end}</li>
            <li><b>Room:</b> {$roomId}</li>
        </ul>
        <p>Please visit the admin panel to approve or decline.</p>
    ";

    foreach ($adminEmails as $adminEmail) {
        if (filter_var($adminEmail, FILTER_VALIDATE_EMAIL)) {
            // Fire-and-forget; don't block or fail API if email fails
            send_email($adminEmail, $subject, $body, $mailConfig);
        } else {
            error_log("Invalid admin email configured: {$adminEmail}");
        }
    }

    $stmt2 = $meetingDB->prepare("SELECT * FROM pending_meetings WHERE id=?");
    if ($stmt2 === false) {
        json_exit(["message" => "DB prepare failed (fetch inserted)", "error" => $meetingDB->error], 500);
    }
    $stmt2->bind_param("i", $insertId);
    $stmt2->execute();
    $res = $stmt2->get_result();
    $row = $res->fetch_assoc();
    $stmt2->close();

    json_exit($row, 201);
}

/* -------------------------
   PUT: Approve Pending Meeting
------------------------- */
elseif ($method === 'PUT' && $action === 'approve') {
    global $mailConfig, $meetingDB;

    // require admin - implement your auth here
    // if (!require_admin_or_exit()) json_exit(["message"=>"Forbidden"],403);

    if (!$id) json_exit(["message" => "id is required"], 400);

    $meetingDB->begin_transaction();
    try {
        // Lock pending row
        $stmt = $meetingDB->prepare("SELECT * FROM pending_meetings WHERE id=? FOR UPDATE");
        if ($stmt === false) {
            $meetingDB->rollback();
            json_exit(["message" => "DB prepare failed (select pending)", "error" => $meetingDB->error], 500);
        }
        $stmt->bind_param("i", $id);
        $stmt->execute();
        $res = $stmt->get_result();
        if ($res->num_rows === 0) {
            $stmt->close();
            $meetingDB->rollback();
            json_exit(["message" => "Pending booking not found"], 404);
        }
        $pending = $res->fetch_assoc();
        $stmt->close();

        if ($pending['status'] !== 'pending') {
            $meetingDB->rollback();
            json_exit(["message" => "Only pending items can be approved", "status" => $pending['status']], 400);
        }

        $p_start = $pending['start'];
        $p_end   = $pending['end'];
        $p_room  = $pending['roomId'];

        // Conflict check against approved meetings
        $stmt = $meetingDB->prepare("SELECT * FROM meetings WHERE roomId = ? AND start < ? AND end > ? LIMIT 1");
        if ($stmt === false) {
            $meetingDB->rollback();
            json_exit(["message" => "DB prepare failed (conflict check)", "error" => $meetingDB->error], 500);
        }
        $stmt->bind_param("iss", $p_room, $p_end, $p_start);
        $stmt->execute();
        $confRes = $stmt->get_result();
        if ($confRes->num_rows > 0) {
            $conflict = $confRes->fetch_assoc();
            $stmt->close();
            $meetingDB->rollback();
            json_exit(["message" => "Conflict with existing approved meeting", "conflict" => $conflict], 409);
        }
        $stmt->close();

        // Insert into meetings
        $stmt = $meetingDB->prepare("INSERT INTO meetings (title, start, end, roomId, team, department, employee_id, designation, name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())");
        if ($stmt === false) {
            $meetingDB->rollback();
            json_exit(["message" => "DB prepare failed (insert meeting)", "error" => $meetingDB->error], 500);
        }
        $stmt->bind_param(
            "sssisssss",
            $pending['title'],
            $pending['start'],
            $pending['end'],
            $pending['roomId'],
            $pending['team'],
            $pending['department'],
            $pending['employee_id'],
            $pending['designation'],
            $pending['name']
        );
        $stmt->execute();
        if ($stmt->errno) {
            $err = $stmt->error;
            $stmt->close();
            $meetingDB->rollback();
            json_exit(["message" => "Failed to insert approved meeting", "error" => $err], 500);
        }
        $newMeetingId = $stmt->insert_id;
        $stmt->close();

        // Delete pending row
        $stmt = $meetingDB->prepare("DELETE FROM pending_meetings WHERE id = ?");
        if ($stmt === false) {
            $meetingDB->rollback();
            json_exit(["message" => "DB prepare failed (delete pending)", "error" => $meetingDB->error], 500);
        }
        $stmt->bind_param("i", $id);
        $stmt->execute();
        if ($stmt->errno) {
            $err = $stmt->error;
            $stmt->close();
            $meetingDB->rollback();
            json_exit(["message" => "Failed to remove pending row", "error" => $err], 500);
        }
        $stmt->close();

        $meetingDB->commit();

        // Send approval email to meeting owner (if email exists)
        $stmt = $meetingDB->prepare("SELECT email FROM active_user WHERE employee_id=? LIMIT 1");
        if ($stmt) {
            $stmt->bind_param("s", $pending['employee_id']);
            $stmt->execute();
            $res = $stmt->get_result();
            $emailRow = $res->fetch_assoc();
            $stmt->close();
            $email = $emailRow['email'] ?? null;

            if ($email && filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $subject = "Meeting Approved";
                $body = "
                    <p>Dear {$pending['name']},</p>
                    <p>Your meeting titled <b>{$pending['title']}</b> has been approved.</p>
                    <ul>
                        <li><b>Start:</b> {$pending['start']}</li>
                        <li><b>End:</b> {$pending['end']}</li>
                        <li><b>Room:</b> {$pending['roomId']}</li>
                    </ul>
                    <p>Thank you.</p>
                ";
                send_email($email, $subject, $body, $mailConfig);
            }
        }

        // Return newly inserted meeting row
        $stmt = $meetingDB->prepare("SELECT * FROM meetings WHERE id=?");
        if ($stmt === false) {
            json_exit(["message" => "DB prepare failed (fetch meeting)", "error" => $meetingDB->error], 500);
        }
        $stmt->bind_param("i", $newMeetingId);
        $stmt->execute();
        $res = $stmt->get_result();
        $out = $res->fetch_assoc();
        $stmt->close();

        json_exit($out, 200);
    } catch (Exception $e) {
        $meetingDB->rollback();
        json_exit(["message" => "Server error when approving", "error" => $e->getMessage()], 500);
    }
}

/* -------------------------
   PUT: Decline Pending Meeting
------------------------- */
elseif ($method === 'PUT' && $action === 'decline') {
    global $mailConfig, $meetingDB;

    // require admin - implement your auth here
    // if (!require_admin_or_exit()) json_exit(["message"=>"Forbidden"],403);

    if (!$id) json_exit(["message" => "id is required"], 400);

    $data = json_decode(file_get_contents("php://input"), true);
    $reason = trim($data['reason'] ?? 'No reason provided');
    $declined_by = trim($data['declined_by'] ?? 'Admin');

    $stmt = $meetingDB->prepare("SELECT * FROM pending_meetings WHERE id=?");
    if ($stmt === false) json_exit(["message" => "DB prepare failed", "error" => $meetingDB->error], 500);
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $res = $stmt->get_result();
    if ($res->num_rows === 0) {
        $stmt->close();
        json_exit(["message" => "Pending booking not found"], 404);
    }
    $pending = $res->fetch_assoc();
    $stmt->close();

    if ($pending['status'] === 'declined') {
        json_exit(["message" => "Already declined", "row" => $pending], 400);
    }

    $stmt2 = $meetingDB->prepare("UPDATE pending_meetings SET status='declined', decline_reason=?, declined_by=?, declined_at=NOW() WHERE id=?");
    if ($stmt2 === false) json_exit(["message" => "DB prepare failed (update decline)", "error" => $meetingDB->error], 500);
    $stmt2->bind_param("ssi", $reason, $declined_by, $id);
    $stmt2->execute();
    if ($stmt2->errno) {
        $err = $stmt2->error;
        $stmt2->close();
        json_exit(["message" => "Failed to decline", "error" => $err], 500);
    }
    $stmt2->close();

    // Send decline email to owner
    $stmt = $meetingDB->prepare("SELECT email FROM active_user WHERE employee_id=? LIMIT 1");
    if ($stmt) {
        $stmt->bind_param("s", $pending['employee_id']);
        $stmt->execute();
        $res = $stmt->get_result();
        $emailRow = $res->fetch_assoc();
        $stmt->close();
        $email = $emailRow['email'] ?? null;

        if ($email && filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $subject = "Meeting Declined";
            $body = "
                <p>Dear {$pending['name']},</p>
                <p>Your meeting titled <b>{$pending['title']}</b> has been declined.</p>
                <p><b>Reason:</b> {$reason}</p>
                <p>Regards,<br/>{$declined_by}</p>
            ";
            send_email($email, $subject, $body, $mailConfig);
        }
    }

    // Return updated pending row
    $stmt3 = $meetingDB->prepare("SELECT * FROM pending_meetings WHERE id=?");
    if ($stmt3 === false) json_exit(["message" => "DB prepare failed (fetch declined)", "error" => $meetingDB->error], 500);
    $stmt3->bind_param("i", $id);
    $stmt3->execute();
    $res = $stmt3->get_result();
    $out = $res->fetch_assoc();
    $stmt3->close();

    json_exit($out, 200);
}

/* -------------------------
   DELETE: permanently delete pending meeting (admin cleanup)
------------------------- */
elseif ($method === 'DELETE' && $action === 'pending') {
    // require admin
    // if (!require_admin_or_exit()) json_exit(["message"=>"Forbidden"],403);

    if (!$id) json_exit(["message" => "id is required"], 400);

    $stmt = $meetingDB->prepare("DELETE FROM pending_meetings WHERE id=?");
    if ($stmt === false) json_exit(["message" => "DB prepare failed (delete pending)", "error" => $meetingDB->error], 500);
    $stmt->bind_param("i", $id);
    $stmt->execute();
    if ($stmt->errno) {
        $err = $stmt->error;
        $stmt->close();
        json_exit(["message" => "Failed to delete pending", "error" => $err], 500);
    }
    $stmt->close();
    json_exit(["success" => true], 200);
}

/* -------------------------
   PUT: Update approved meeting
------------------------- */
elseif ($method === 'PUT' && $action !== 'approve' && $action !== 'decline') {
    if (!$id) json_exit(["message" => "id is required"], 400);

    $data = json_decode(file_get_contents("php://input"), true);
    if (!is_array($data)) json_exit(["message" => "Invalid JSON body"], 400);

    $title      = $data['title'] ?? null;
    $start      = $data['start'] ?? null;
    $end        = $data['end'] ?? null;
    $roomId     = isset($data['roomId']) ? intval($data['roomId']) : null;
    $team       = $data['team'] ?? null;
    $department = $data['department'] ?? null;
    $employeeIdFromForm = $data['employee_id'] ?? null;

    if (!$employeeIdFromForm) {
        json_exit(["message" => "employee_id is required"], 400);
    }

    $empIds = is_array($employeeIdFromForm) ? $employeeIdFromForm : [$employeeIdFromForm];
    $user = fetch_active_user_by_ids($meetingDB, $empIds);
    if (!$user) {
        json_exit(["message" => "Not correct your employee id , Please loggin again."], 400);
    }

    $employee_id = $user['employee_id'];
    $designation = $user['designation'];
    $name        = $user['name'];

    $stmt = $meetingDB->prepare("UPDATE meetings SET title=?, start=?, end=?, roomId=?, team=?, department=?, employee_id=?, designation=?, name=? WHERE id=?");
    if ($stmt === false) json_exit(["message" => "DB prepare failed (update meeting)", "error" => $meetingDB->error], 500);
    $stmt->bind_param("sssisssssi", $title, $start, $end, $roomId, $team, $department, $employee_id, $designation, $name, $id);
    $stmt->execute();
    if ($stmt->errno) {
        $err = $stmt->error;
        $stmt->close();
        json_exit(["message" => "Failed to update meeting", "error" => $err], 500);
    }
    $stmt->close();

    $stmt2 = $meetingDB->prepare("SELECT * FROM meetings WHERE id=?");
    if ($stmt2 === false) json_exit(["message" => "DB prepare failed (fetch updated)", "error" => $meetingDB->error], 500);
    $stmt2->bind_param("i", $id);
    $stmt2->execute();
    $result = $stmt2->get_result();
    $row = $result->fetch_assoc();
    $stmt2->close();
    json_exit($row, 200);
}

/* -------------------------
   DELETE: Delete approved meeting
------------------------- */
elseif ($method === 'DELETE' && $action === null) {
    if (!$id) json_exit(["message" => "id is required"], 400);

    $stmt = $meetingDB->prepare("DELETE FROM meetings WHERE id=?");
    if ($stmt === false) json_exit(["message" => "DB prepare failed (delete meeting)", "error" => $meetingDB->error], 500);
    $stmt->bind_param("i", $id);
    $stmt->execute();
    if ($stmt->errno) {
        $err = $stmt->error;
        $stmt->close();
        json_exit(["message" => "Failed to delete meeting", "error" => $err], 500);
    }
    $stmt->close();
    json_exit(["success" => true], 200);
}

else {
    http_response_code(405);
    echo json_encode(["message" => "Method not allowed"]);
    exit;
}
