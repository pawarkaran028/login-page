<?php
/**
 * AMS Resend OTP API Endpoint (30-Second Cooldown & New 6-Digit Code Dispatch)
 */
header('Content-Type: application/json');
session_start();

require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../includes/mailer.php';

if (empty($_SESSION['pending_otp'])) {
    echo json_encode(['success' => false, 'message' => 'No active session. Please log in again.']);
    exit;
}

$pending = &$_SESSION['pending_otp'];

// Check 30-second cooldown
if (time() < $pending['resend_available_at']) {
    $waitSec = $pending['resend_available_at'] - time();
    echo json_encode(['success' => false, 'message' => "Please wait {$waitSec}s before requesting a new OTP."]);
    exit;
}

// Generate New 6-Digit OTP
$newOtp = (string)rand(100000, 999999);
$pending['otp'] = $newOtp;
$pending['expires_at'] = time() + (5 * 60); // Reset to 5 minutes
$pending['resend_available_at'] = time() + 30; // 30-second cooldown
$pending['attempts_left'] = 3; // Reset attempts to 3

$user = $pending['user'];

// Store in DB if active
$pdo = getDbConnection();
if ($pdo && isset($user['id'])) {
    $expiresAtStr = date('Y-m-d H:i:s', $pending['expires_at']);
    $stmt = $pdo->prepare("INSERT INTO otp_verifications (user_id, otp_code, type, expires_at, attempts_count, is_verified) VALUES (?, ?, 'login', ?, 0, 0)");
    $stmt->execute([$user['id'], $newOtp, $expiresAtStr]);
}

// Send via SMTP Email & SMS
sendOtpEmail($user['email'], $user['name'], $newOtp, 'Login');

echo json_encode([
    'success' => true,
    'message' => 'New 6-digit OTP code generated and dispatched via Mobile SMS & SMTP Email.',
    'otp' => $newOtp,
    'expires_in' => 300,
    'resend_in' => 30
]);
