<?php
require "auth.php";
$user = authenticate();
echo json_encode(["user" => $user]);
