<?php
require_once __DIR__ . '/includes/mailer.php';

$recipient = 'pawarkaran028@gmail.com';
$testOtp = (string)rand(100000, 999999);

echo "Sending test Gmail SMTP OTP to {$recipient}...\n";
$res = sendOtpEmail($recipient, 'Karan Pawar', $testOtp, 'Login');

if ($res['success']) {
    echo "SUCCESS: OTP email sent via Gmail SMTP! Check inbox at {$recipient}.\n";
} else {
    echo "FAILED: " . ($res['message'] ?? 'Unknown error') . "\n";
}
