$port = 8085
$prefix = "http://localhost:$port/"
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)

try {
    $listener.Start()
    Write-Host "Server started at $prefix with Gmail SMTP Support"
} catch {
    Write-Host "Failed to start listener: $_"
    exit 1
}

$root = $PSScriptRoot
$globalOtpSession = @{
    Otp = ""
    ExpiresAt = (Get-Date)
    AttemptsLeft = 3
    User = $null
}

function Send-GmailOtpEmail($recipientEmail, $userName, $otpCode, $type="Login") {
    $smtpServer = "smtp.gmail.com"
    $smtpPort = 587
    $username = "pawarkaran028@gmail.com"
    $password = "rcfr bjik lmgk czmx"

    $subject = if ($type -eq "Reset") { "Achievement Management System - Password Reset OTP" } else { "Achievement Management System - Login Verification OTP" }
    
    $body = @"
<!DOCTYPE html>
<html>
<head>
    <meta charset='UTF-8'>
</head>
<body style='font-family: Arial, sans-serif; background-color: #f4f8ff; padding: 20px; color: #1e293b;'>
    <div style='max-width: 550px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 30px; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.05);'>
        <div style='background: linear-gradient(135deg, #0a2540 0%, #0d6efd 100%); padding: 20px; border-radius: 8px; text-align: center; color: #ffffff;'>
            <h2 style='margin: 0; font-size: 22px;'>Achievement Management System</h2>
            <p style='margin: 5px 0 0 0; font-size: 13px; opacity: 0.8;'>Zeal Institute</p>
        </div>
        
        <p style='font-size: 15px; margin-top: 20px;'>Hello <strong>$userName</strong>,</p>
        
        <p style='font-size: 14px; color: #475569;'>Your One-Time Password (OTP) for logging into the Achievement Management System is:</p>
        
        <div style='text-align: center; margin: 25px 0;'>
            <span style='font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #0d6efd; background: #e8f0fe; padding: 12px 24px; border-radius: 8px; border: 1px dashed #0d6efd;'>$otpCode</span>
        </div>
        
        <div style='background: #fff3cd; color: #664d03; padding: 12px 15px; border-radius: 6px; font-size: 13px; margin-bottom: 20px;'>
            ⚠️ <strong>This OTP is valid for 5 minutes.</strong> Do not share this OTP with anyone.
        </div>
        
        <p style='font-size: 13px; color: #64748b;'>If you did not request this login, please ignore this email.</p>
        
        <div style='border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; text-align: center; padding-top: 15px; margin-top: 20px;'>
            Regards,<br>
            <strong>Achievement Management System</strong><br>
            Zeal Institute
        </div>
    </div>
</body>
</html>
"@

    try {
        $smtp = New-Object System.Net.Mail.SmtpClient($smtpServer, $smtpPort)
        $smtp.EnableSsl = $true
        $smtp.Credentials = New-Object System.Net.NetworkCredential($username, $password)
        
        $mail = New-Object System.Net.Mail.MailMessage
        $mail.From = New-Object System.Net.Mail.MailAddress($username, "Achievement Management System")
        $mail.To.Add($recipientEmail)
        $mail.Subject = $subject
        $mail.Body = $body
        $mail.IsBodyHtml = $true
        
        $smtp.Send($mail)
        Write-Host "[GMAIL SMTP SUCCESS] OTP $otpCode sent to $recipientEmail"
        return $true
    } catch {
        Write-Host "[GMAIL SMTP ERROR] $_"
        return $false
    }
}

while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response
    $response.Headers.Add("Access-Control-Allow-Origin", "*")
    $response.Headers.Add("Access-Control-Allow-Headers", "Content-Type")

    $localPath = $request.Url.LocalPath

    if ($localPath -eq "/api/login.php") {
        $reader = New-Object System.IO.StreamReader($request.InputStream)
        $jsonStr = $reader.ReadToEnd()
        $data = ConvertFrom-Json $jsonStr -ErrorAction SilentlyContinue

        $prn = if ($data.prn) { $data.prn } else { "STU2024001" }
        $otp = (Get-Random -Minimum 100000 -Maximum 999999).ToString()

        $globalOtpSession.Otp = $otp
        $globalOtpSession.ExpiresAt = (Get-Date).AddMinutes(5)
        $globalOtpSession.AttemptsLeft = 3
        $globalOtpSession.User = @{
            prn = $prn
            name = "Aarav Mehta"
            role = "Student"
            phone = "+91 99887 76655"
            email = "pawarkaran028@gmail.com"
        }

        # Send Real Gmail SMTP Email
        [void](Send-GmailOtpEmail "pawarkaran028@gmail.com" "Aarav Mehta" $otp "Login")

        $resObj = @{
            success = $true
            message = "OTP generated and sent to pawarkaran028@gmail.com"
            otp = $otp
            user = $globalOtpSession.User
        } | ConvertTo-Json

        $buffer = [System.Text.Encoding]::UTF8.GetBytes($resObj)
        $response.ContentType = "application/json"
        $response.ContentLength64 = $buffer.Length
        $response.OutputStream.Write($buffer, 0, $buffer.Length)
        $response.Close()
        continue
    }

    if ($localPath -eq "/api/verify_otp.php") {
        $reader = New-Object System.IO.StreamReader($request.InputStream)
        $jsonStr = $reader.ReadToEnd()
        $data = ConvertFrom-Json $jsonStr -ErrorAction SilentlyContinue

        $enteredOtp = if ($data.otp) { $data.otp } else { "" }

        if ($enteredOtp -eq $globalOtpSession.Otp) {
            $resObj = @{
                success = $true
                message = "OTP Verification Successful!"
                user = $globalOtpSession.User
            } | ConvertTo-Json
        } else {
            $globalOtpSession.AttemptsLeft--
            $resObj = @{
                success = $false
                message = "Incorrect OTP. " + $globalOtpSession.AttemptsLeft + " attempts left."
            } | ConvertTo-Json
        }

        $buffer = [System.Text.Encoding]::UTF8.GetBytes($resObj)
        $response.ContentType = "application/json"
        $response.ContentLength64 = $buffer.Length
        $response.OutputStream.Write($buffer, 0, $buffer.Length)
        $response.Close()
        continue
    }

    if ($localPath -eq "/api/forgot_password.php" -or $localPath -eq "/api/resend_otp.php") {
        $reader = New-Object System.IO.StreamReader($request.InputStream)
        $jsonStr = $reader.ReadToEnd()
        $data = ConvertFrom-Json $jsonStr -ErrorAction SilentlyContinue

        $otp = (Get-Random -Minimum 100000 -Maximum 999999).ToString()
        $globalOtpSession.Otp = $otp
        $globalOtpSession.ExpiresAt = (Get-Date).AddMinutes(5)
        $globalOtpSession.AttemptsLeft = 3

        # Send Real Gmail SMTP Email
        [void](Send-GmailOtpEmail "pawarkaran028@gmail.com" "User" $otp "Reset")

        $resObj = @{
            success = $true
            message = "Reset OTP sent to pawarkaran028@gmail.com"
            otp = $otp
        } | ConvertTo-Json

        $buffer = [System.Text.Encoding]::UTF8.GetBytes($resObj)
        $response.ContentType = "application/json"
        $response.ContentLength64 = $buffer.Length
        $response.OutputStream.Write($buffer, 0, $buffer.Length)
        $response.Close()
        continue
    }

    if ($localPath -eq "/") { $localPath = "/index.html" }
    
    $filePath = Join-Path $root $localPath.TrimStart('/')
    
    if (Test-Path $filePath -PathType Leaf) {
        $bytes = [System.IO.File]::ReadAllBytes($filePath)
        $response.ContentLength64 = $bytes.Length
        
        $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
        switch ($ext) {
            ".html" { $response.ContentType = "text/html" }
            ".css"  { $response.ContentType = "text/css" }
            ".js"   { $response.ContentType = "text/javascript" }
            ".json" { $response.ContentType = "application/json" }
            ".png"  { $response.ContentType = "image/png" }
            ".jpg"  { $response.ContentType = "image/jpeg" }
            default { $response.ContentType = "application/octet-stream" }
        }
        
        $response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
        $response.StatusCode = 404
        $buffer = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
        $response.ContentLength64 = $buffer.Length
        $response.OutputStream.Write($buffer, 0, $buffer.Length)
    }
    
    $response.Close()
}
