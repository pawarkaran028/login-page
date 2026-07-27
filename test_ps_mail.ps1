$smtpServer = "smtp.gmail.com"
$port = 587
$username = "pawarkaran028@gmail.com"
$password = "rcfr bjik lmgk czmx"

$otp = Get-Random -Minimum 100000 -Maximum 999999
$subject = "Achievement Management System - Login Verification OTP"
$body = @"
<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; background-color: #f4f8ff; padding: 20px; color: #1e293b;">
    <div style="max-width: 550px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 30px; border: 1px solid #e2e8f0;">
        <div style="background: linear-gradient(135deg, #0a2540 0%, #0d6efd 100%); padding: 20px; border-radius: 8px; text-align: center; color: #ffffff;">
            <h2 style="margin: 0;">Achievement Management System</h2>
            <p style="margin: 5px 0 0 0; font-size: 13px;">Zeal Institute</p>
        </div>
        <p style="font-size: 15px; margin-top: 20px;">Hello <strong>User</strong>,</p>
        <p style="font-size: 14px; color: #475569;">Your One-Time Password (OTP) for logging into the Achievement Management System is:</p>
        <div style="text-align: center; margin: 25px 0;">
            <span style="font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #0d6efd; background: #e8f0fe; padding: 12px 24px; border-radius: 8px; border: 1px dashed #0d6efd;">$otp</span>
        </div>
        <p style="font-size: 13px; color: #64748b;">This OTP is valid for 5 minutes. Do not share this OTP with anyone.</p>
        <p style="font-size: 13px; color: #64748b;">Regards,<br><strong>Achievement Management System</strong><br>Zeal Institute</p>
    </div>
</body>
</html>
"@

try {
    $smtp = New-Object System.Net.Mail.SmtpClient($smtpServer, $port)
    $smtp.EnableSsl = $true
    $smtp.Credentials = New-Object System.Net.NetworkCredential($username, $password)
    
    $mail = New-Object System.Net.Mail.MailMessage
    $mail.From = New-Object System.Net.Mail.MailAddress($username, "Achievement Management System")
    $mail.To.Add("pawarkaran028@gmail.com")
    $mail.Subject = $subject
    $mail.Body = $body
    $mail.IsBodyHtml = $true
    
    $smtp.Send($mail)
    Write-Host "SUCCESS: Gmail SMTP Email sent to pawarkaran028@gmail.com with OTP $otp"
} catch {
    Write-Host "ERROR: $_"
}
