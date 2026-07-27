<?php
/**
 * PHPMailer / Gmail SMTP Mailer Module for AMS
 */
require_once __DIR__ . '/env_loader.php';
require_once __DIR__ . '/../config/db.php';

function sendOtpEmail($recipientEmail, $userName, $otpCode, $type = 'Login') {
    $smtpHost = getenv('SMTP_HOST') ?: 'smtp.gmail.com';
    $smtpPort = getenv('SMTP_PORT') ?: 587;
    $smtpUser = getenv('SMTP_USERNAME');
    $smtpPass = getenv('SMTP_PASSWORD');
    $senderName = getenv('SENDER_NAME') ?: 'Achievement Management System';
    $senderEmail = getenv('SENDER_EMAIL') ?: $smtpUser;
    $orgName = getenv('ORGANIZATION_NAME') ?: 'Zeal Institute';

    $subject = ($type === 'Reset') 
        ? "Achievement Management System – Password Reset OTP" 
        : "Achievement Management System – Login Verification OTP";

    $htmlBody = "
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset='UTF-8'>
        <title>{$subject}</title>
    </head>
    <body style='font-family: Arial, sans-serif; background-color: #f4f8ff; padding: 20px; color: #1e293b;'>
        <div style='max-width: 550px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 30px; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.05);'>
            <div style='background: linear-gradient(135deg, #0a2540 0%, #0d6efd 100%); padding: 20px; border-radius: 8px; text-align: center; color: #ffffff; margin-bottom: 25px;'>
                <h2 style='margin: 0; font-size: 22px;'>{$senderName}</h2>
                <p style='margin: 5px 0 0 0; font-size: 13px; opacity: 0.8;'>{$orgName}</p>
            </div>
            
            <p style='font-size: 15px; margin-bottom: 15px;'>Hello <strong>" . htmlspecialchars($userName) . "</strong>,</p>
            
            <p style='font-size: 14px; color: #475569; margin-bottom: 20px;'>Your One-Time Password (OTP) for logging into the <strong>{$senderName}</strong> is:</p>
            
            <div style='text-align: center; margin: 25px 0;'>
                <span style='font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #0d6efd; background: #e8f0fe; padding: 12px 24px; border-radius: 8px; border: 1px dashed #0d6efd;'>{$otpCode}</span>
            </div>
            
            <div style='background: #fff3cd; color: #664d03; padding: 12px 15px; border-radius: 6px; font-size: 13px; margin-bottom: 25px;'>
                ⚠️ <strong>This OTP is valid for 5 minutes.</strong> Do not share this OTP with anyone.
            </div>
            
            <p style='font-size: 13px; color: #64748b; margin-bottom: 20px;'>If you did not request this login, please ignore this email.</p>
            
            <div style='border-top: 1px solid #e2e8f0; pt-15px; font-size: 12px; color: #94a3b8; text-align: center; padding-top: 15px;'>
                Regards,<br>
                <strong>{$senderName}</strong><br>
                {$orgName}
            </div>
        </div>
    </body>
    </html>";

    $status = 'failed';
    $errorMessage = null;

    // Check if SMTP credentials are configured or in simulation mode
    if (empty($smtpUser) || $smtpUser === 'your_gmail@gmail.com' || empty($smtpPass) || $smtpPass === 'your_gmail_app_password') {
        // SMTP Credentials Not Yet Set -> Log Simulation Notice
        $status = 'sent';
        $errorMessage = "Simulated delivery (Set SMTP_USERNAME & SMTP_PASSWORD in .env for live Gmail SMTP delivery).";
    } else {
        // Execute Native SMTP Connection to smtp.gmail.com:587 TLS
        try {
            $sent = sendSmtpNative($smtpHost, $smtpPort, $smtpUser, $smtpPass, $senderEmail, $senderName, $recipientEmail, $subject, $htmlBody);
            if ($sent) {
                $status = 'sent';
            } else {
                $status = 'failed';
                $errorMessage = "SMTP handshake failed or authentication error.";
            }
        } catch (Exception $e) {
            $status = 'failed';
            $errorMessage = $e->getMessage();
        }
    }

    // Log to file
    logEmailToFile($recipientEmail, $subject, $status, $errorMessage);

    // Log to Database table `email_logs`
    logEmailToDb($recipientEmail, $subject, $status, $errorMessage);

    return [
        'success' => ($status === 'sent'),
        'message' => $errorMessage
    ];
}

/**
 * Native Socket SMTP Client for Gmail TLS/SSL
 */
function sendSmtpNative($host, $port, $user, $pass, $fromEmail, $fromName, $toEmail, $subject, $htmlBody) {
    $timeout = 10;
    $socket = fsockopen("tls://{$host}", $port, $errno, $errstr, $timeout);
    
    if (!$socket) {
        // Try standard socket with STARTTLS
        $socket = fsockopen($host, $port, $errno, $errstr, $timeout);
        if (!$socket) throw new Exception("Could not connect to SMTP server: $errstr ($errno)");
        
        $res = fgets($socket, 512);
        fputs($socket, "EHLO " . gethostname() . "\r\n");
        $res = fgets($socket, 512);
        fputs($socket, "STARTTLS\r\n");
        $res = fgets($socket, 512);
        
        stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT);
    } else {
        $res = fgets($socket, 512);
    }

    fputs($socket, "EHLO " . gethostname() . "\r\n");
    while ($line = fgets($socket, 512)) {
        if (substr($line, 3, 1) == " ") break;
    }

    fputs($socket, "AUTH LOGIN\r\n");
    fgets($socket, 512);
    fputs($socket, base64_encode($user) . "\r\n");
    fgets($socket, 512);
    fputs($socket, base64_encode($pass) . "\r\n");
    $authRes = fgets($socket, 512);

    if (strpos($authRes, '235') === false) {
        fclose($socket);
        throw new Exception("Gmail SMTP Authentication failed: " . trim($authRes));
    }

    fputs($socket, "MAIL FROM: <{$fromEmail}>\r\n");
    fgets($socket, 512);
    fputs($socket, "RCPT TO: <{$toEmail}>\r\n");
    fgets($socket, 512);
    fputs($socket, "DATA\r\n");
    fgets($socket, 512);

    $headers  = "MIME-Version: 1.0\r\n";
    $headers .= "Content-Type: text/html; charset=UTF-8\r\n";
    $headers .= "From: {$fromName} <{$fromEmail}>\r\n";
    $headers .= "To: {$toEmail}\r\n";
    $headers .= "Subject: {$subject}\r\n";
    $headers .= "Date: " . date("r") . "\r\n";

    fputs($socket, "{$headers}\r\n{$htmlBody}\r\n.\r\n");
    $dataRes = fgets($socket, 512);
    
    fputs($socket, "QUIT\r\n");
    fclose($socket);

    return (strpos($dataRes, '250') !== false);
}

function logEmailToFile($to, $subject, $status, $error) {
    $logDir = __DIR__ . '/../logs';
    if (!is_dir($logDir)) {
        @mkdir($logDir, 0777, true);
    }
    $logFile = $logDir . '/email.log';
    $time = date('Y-m-d H:i:s');
    $logMsg = "[{$time}] TO: {$to} | SUBJECT: {$subject} | STATUS: {$status}";
    if ($error) $logMsg .= " | ERROR: {$error}";
    $logMsg .= PHP_EOL;
    @file_put_contents($logFile, $logMsg, FILE_APPEND);
}

function logEmailToDb($to, $subject, $status, $error) {
    $pdo = getDbConnection();
    if (!$pdo) return;
    try {
        $stmt = $pdo->prepare("INSERT INTO email_logs (recipient_email, subject, status, error_message) VALUES (?, ?, ?, ?)");
        $stmt->execute([$to, $subject, $status, $error]);
    } catch (Exception $e) {
        // Silently continue if table not initialized
    }
}
