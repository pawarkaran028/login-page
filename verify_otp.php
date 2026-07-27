<?php
/**
 * AMS OTP Verification API Endpoint (5-Min Expiry & Max 3 Attempt Limit)
 */
header('Content-Type: application/json');
session_start();

require_once __DIR__ . '/../config/db.php';

$input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
$otpInput = trim($input['otp'] ?? '');

if (empty($_SESSION['pending_otp'])) {
    echo json_encode(['success' => false, 'message' => 'No active OTP session found. Please log in again.']);
    exit;
}

$pending = &$_SESSION['pending_otp'];

// 1. Check 5-minute Expiry
if (time() > $pending['expires_at']) {
    echo json_encode(['success' => false, 'message' => 'OTP has expired after 5 minutes. Click "Resend OTP" for a new code.']);
    exit;
}

// 2. Check 3 Attempt Limit
if ($pending['attempts_left'] <= 0) {
    echo json_encode(['success' => false, 'message' => 'Maximum verification attempts exceeded (3/3). Account locked for 15 minutes.']);
    exit;
}

if (strlen($otpInput) !== 6 || !ctype_digit($otpInput)) {
    echo json_encode(['success' => false, 'message' => 'Please enter a valid 6-digit numeric OTP code.']);
    exit;
}

// 3. Compare OTP
if ($otpInput === $pending['otp']) {
    // SUCCESSFUL VERIFICATION
    $_SESSION['ams_user'] = $pending['user'];
    unset($_SESSION['pending_otp']);

    // Update Database if active
    $pdo = getDbConnection();
    if ($pdo && isset($pending['user']['id'])) {
        $stmt = $pdo->prepare("UPDATE otp_verifications SET is_verified = 1 WHERE user_id = ? AND otp_code = ? AND type = 'login'");
        $stmt->execute([$pending['user']['id'], $otpInput]);
    }

    echo json_encode([
        'success' => true,
        'message' => 'OTP verified successfully!',
        'user' => $_SESSION['ams_user']
    ]);
} else {
    // FAILED VERIFICATION -> Decrement Attempts Counter
    $pending['attempts_left']--;
    $attemptsRemaining = $pending['attempts_left'];

    echo json_encode([
        'success' => false,
        'message' => ($attemptsRemaining <= 0)
            ? 'Maximum verification attempts exceeded (3/3). Security lockout enforced.'
            : "Incorrect OTP code. {$attemptsRemaining} attempt(s) remaining.",
        'attempts_left' => $attemptsRemaining
    ]);
}
