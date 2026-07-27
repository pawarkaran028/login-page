<?php
/**
 * AMS Reset Password API Endpoint (Encrypts New Password using Bcrypt)
 */
header('Content-Type: application/json');
session_start();

require_once __DIR__ . '/../config/db.php';

$input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
$otpInput = trim($input['otp'] ?? '');
$newPass = trim($input['new_password'] ?? '');

if (empty($_SESSION['pending_reset'])) {
    echo json_encode(['success' => false, 'message' => 'No active password reset session found. Please start again.']);
    exit;
}

$resetState = &$_SESSION['pending_reset'];

if (time() > $resetState['expires_at']) {
    echo json_encode(['success' => false, 'message' => 'Reset OTP has expired. Please request a new code.']);
    exit;
}

if ($resetState['attempts_left'] <= 0) {
    echo json_encode(['success' => false, 'message' => 'Maximum verification attempts exceeded (3/3). Reset session terminated.']);
    exit;
}

if ($otpInput !== $resetState['otp']) {
    $resetState['attempts_left']--;
    echo json_encode([
        'success' => false,
        'message' => ($resetState['attempts_left'] <= 0) 
            ? 'Maximum attempts exceeded (3/3).' 
            : "Incorrect OTP code. {$resetState['attempts_left']} attempt(s) remaining."
    ]);
    exit;
}

if (strlen($newPass) < 8) {
    echo json_encode(['success' => false, 'message' => 'Password must be at least 8 characters long.']);
    exit;
}

// Encrypt password using Bcrypt
$hashedPassword = password_hash($newPass, PASSWORD_BCRYPT);
$user = $resetState['user'];

// Update Database if active
$pdo = getDbConnection();
if ($pdo && isset($user['id'])) {
    $stmt = $pdo->prepare("UPDATE users SET password = ? WHERE id = ?");
    $stmt->execute([$hashedPassword, $user['id']]);
}

unset($_SESSION['pending_reset']);

echo json_encode([
    'success' => true,
    'message' => 'Password reset successfully! You can now log in with your new password.'
]);
