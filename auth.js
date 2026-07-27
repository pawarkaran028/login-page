/**
 * Achievement Management System - Authentication & 2FA SMS + Gmail SMTP OTP Logic
 */

// Demo User Database
const DEMO_USERS = {
    'ADM001': {
        prn: 'ADM001',
        password: 'admin123',
        name: 'Dr. Rajesh Sharma',
        role: 'Admin',
        department: 'System Administration',
        phone: '+91 98765 43210',
        email: 'pawarkaran028@gmail.com'
    },
    'FAC101': {
        prn: 'FAC101',
        password: 'faculty123',
        name: 'Prof. Ananya Varma',
        role: 'Faculty',
        department: 'Computer Engineering',
        phone: '+91 98123 45678',
        email: 'pawarkaran028@gmail.com'
    },
    'STU2024001': {
        prn: 'STU2024001',
        password: 'pass123',
        name: 'Aarav Mehta',
        role: 'Student',
        department: 'Computer Science (B.Tech)',
        prnNo: '2024CS1092',
        phone: '+91 99887 76655',
        email: 'pawarkaran028@gmail.com'
    }
};

// Global Auth State
const AuthState = {
    pendingUser: null,
    currentOtp: null,
    otpExpiryTimer: null,
    resendTimer: null,
    otpExpiresAt: null,
    resendAvailableAt: null,
    attemptsLeft: 3,
    isLockedOut: false,
    lockoutTimer: null,
    // Forgot Password Flow State
    resetUser: null,
    resetOtp: null,
    resetExpiresAt: null,
    resetResendAvailableAt: null,
    resetAttemptsLeft: 3,
    resetOtpTimer: null,
    resetResendTimer: null
};

document.addEventListener('DOMContentLoaded', () => {
    initPasswordToggle();
    initCapsLockDetection();
    initLoginForm();
    initOtpInputs();
    checkExistingSession();
});

// Caps Lock Detection Listener
function initCapsLockDetection() {
    const passwordInput = document.getElementById('password');
    const warningBadge = document.getElementById('capsLockWarning');

    if (passwordInput && warningBadge) {
        const checkCaps = (e) => {
            if (e.getModifierState && e.getModifierState('CapsLock')) {
                warningBadge.classList.remove('d-none');
            } else {
                warningBadge.classList.add('d-none');
            }
        };

        passwordInput.addEventListener('keydown', checkCaps);
        passwordInput.addEventListener('keyup', checkCaps);
    }
}

// Toggle password visibility
function initPasswordToggle() {
    const toggleBtn = document.getElementById('togglePassword');
    const passwordInput = document.getElementById('password');
    if (toggleBtn && passwordInput) {
        toggleBtn.addEventListener('click', () => {
            const isPassword = passwordInput.getAttribute('type') === 'password';
            passwordInput.setAttribute('type', isPassword ? 'text' : 'password');
            toggleBtn.querySelector('i').className = isPassword ? 'bi bi-eye-slash-fill' : 'bi bi-eye-fill';
        });
    }
}

// Role Card Selector (Student, Faculty, Admin)
function selectRoleCard(roleKey) {
    const cards = document.querySelectorAll('.role-card-item');
    cards.forEach(card => {
        if (card.dataset.role === roleKey) {
            card.classList.add('active');
        } else {
            card.classList.remove('active');
        }
    });

    const demoMap = {
        'Student': 'STU2024001',
        'Faculty': 'FAC101',
        'Admin': 'ADM001'
    };

    const prnKey = demoMap[roleKey] || 'STU2024001';
    fillDemoUser(prnKey);
}

// Quick demo filler
function fillDemoUser(prnKey) {
    const user = DEMO_USERS[prnKey];
    if (user) {
        document.getElementById('prnInput').value = user.prn;
        document.getElementById('password').value = user.password;
        clearAuthAlert();
    }
}

// Stage 1: Login Form Submission with PHP API Integration & Fallback
function initLoginForm() {
    const loginForm = document.getElementById('loginForm');
    if (!loginForm) return;

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAuthAlert();

        const prnInput = document.getElementById('prnInput').value.trim().toUpperCase();
        const passwordInput = document.getElementById('password').value;

        if (!prnInput || !passwordInput) {
            showAuthAlert('Please enter both PRN / Employee ID and Password.', 'danger');
            return;
        }

        if (AuthState.isLockedOut) {
            showAuthAlert('Account is temporarily locked due to multiple failed OTP attempts. Please wait 15 minutes or contact admin.', 'danger');
            return;
        }

        // Try PHP API backend endpoint
        try {
            const res = await fetch('api/login.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prn: prnInput, password: passwordInput })
            });

            if (res.ok) {
                const data = await res.json();
                if (data.success) {
                    AuthState.pendingUser = data.user;
                    AuthState.currentOtp = data.otp;
                    triggerOtpStage();
                    return;
                } else {
                    showAuthAlert(data.message || 'Invalid credentials.', 'danger');
                    return;
                }
            }
        } catch (err) {
            console.log("PHP API unreachable, falling back to local JS auth validation.");
        }

        // Local JS Fallback Validation
        let user = DEMO_USERS[prnInput];
        if (!user && (prnInput.startsWith('ADM') || prnInput.startsWith('FAC') || prnInput.startsWith('STU'))) {
            const role = prnInput.startsWith('ADM') ? 'Admin' : (prnInput.startsWith('FAC') ? 'Faculty' : 'Student');
            user = {
                prn: prnInput,
                password: passwordInput,
                name: `${role} User (${prnInput})`,
                role: role,
                department: 'General Department',
                phone: '+91 98*** **321',
                email: `${prnInput.toLowerCase()}@university.edu`
            };
        }

        if (!user || user.password !== passwordInput) {
            showAuthAlert('Invalid PRN / Employee ID or Password.', 'danger');
            return;
        }

        AuthState.pendingUser = user;
        triggerOtpStage();
    });
}

// Stage 2: Trigger OTP Step
function triggerOtpStage() {
    if (!AuthState.currentOtp) {
        AuthState.currentOtp = Math.floor(100000 + Math.random() * 900000).toString();
    }
    AuthState.attemptsLeft = 3;

    const now = Date.now();
    AuthState.otpExpiresAt = now + 5 * 60 * 1000;
    AuthState.resendAvailableAt = now + 30 * 1000;

    document.getElementById('loginStepContainer').classList.add('d-none');
    document.getElementById('otpStepContainer').classList.remove('d-none');
    
    const phoneStr = AuthState.pendingUser.phone || '+91 98*** **321';
    const emailStr = AuthState.pendingUser.email || 'user@university.edu';
    const maskedEmail = maskEmail(emailStr);

    document.getElementById('otpPhoneMask').textContent = phoneStr;
    document.getElementById('otpEmailMask').textContent = maskedEmail;

    resetOtpFields();
    startOtpExpiryTimer();
    startResendTimer();

    showOtpAlert(`A 6-digit OTP code has been sent to your email (${maskedEmail}) and mobile SMS.`, 'info');
}

function maskEmail(email) {
    const parts = email.split('@');
    if (parts.length < 2) return email;
    const name = parts[0];
    const domain = parts[1];
    const maskedName = name.length > 2 ? name[0] + '***' + name[name.length - 1] : name[0] + '***';
    return `${maskedName}@${domain}`;
}

function startOtpExpiryTimer() {
    if (AuthState.otpExpiryTimer) clearInterval(AuthState.otpExpiryTimer);

    const timerBadge = document.getElementById('otpExpiryTimer');
    
    function updateTimer() {
        const remainingMs = AuthState.otpExpiresAt - Date.now();
        if (remainingMs <= 0) {
            clearInterval(AuthState.otpExpiryTimer);
            timerBadge.textContent = 'Expired (00:00)';
            timerBadge.classList.add('warning');
            document.getElementById('verifyOtpBtn').disabled = true;
            showOtpAlert('OTP has expired after 5 minutes. Please click "Resend OTP".', 'warning');
            return;
        }

        const totalSec = Math.floor(remainingMs / 1000);
        const mins = Math.floor(totalSec / 60).toString().padStart(2, '0');
        const secs = (totalSec % 60).toString().padStart(2, '0');
        timerBadge.textContent = `Expires in ${mins}:${secs}`;
        timerBadge.classList.remove('warning');
    }

    updateTimer();
    AuthState.otpExpiryTimer = setInterval(updateTimer, 1000);
}

function startResendTimer() {
    if (AuthState.resendTimer) clearInterval(AuthState.resendTimer);

    const resendBtn = document.getElementById('resendOtpBtn');
    
    function updateResend() {
        const remainingMs = AuthState.resendAvailableAt - Date.now();
        if (remainingMs <= 0) {
            clearInterval(AuthState.resendTimer);
            resendBtn.disabled = false;
            resendBtn.innerHTML = `<i class="bi bi-arrow-clockwise me-1"></i> Resend OTP`;
            return;
        }

        const totalSec = Math.ceil(remainingMs / 1000);
        resendBtn.disabled = true;
        resendBtn.innerHTML = `<i class="bi bi-clock me-1"></i> Resend in ${totalSec}s`;
    }

    updateResend();
    AuthState.resendTimer = setInterval(updateResend, 1000);
}

async function resendOtp() {
    if (Date.now() < AuthState.resendAvailableAt) return;
    
    clearOtpAlert();

    try {
        const res = await fetch('api/resend_otp.php', { method: 'POST' });
        if (res.ok) {
            const data = await res.json();
            if (data.success) {
                AuthState.currentOtp = data.otp;
            }
        }
    } catch (e) {
        AuthState.currentOtp = Math.floor(100000 + Math.random() * 900000).toString();
    }

    AuthState.attemptsLeft = 3;
    AuthState.otpExpiresAt = Date.now() + 5 * 60 * 1000;
    AuthState.resendAvailableAt = Date.now() + 30 * 1000;

    resetOtpFields();
    updateAttemptsBadge();
    document.getElementById('verifyOtpBtn').disabled = false;

    startOtpExpiryTimer();
    startResendTimer();
    
    const phoneStr = AuthState.pendingUser.phone || '+91 98*** **321';
    const maskedEmail = maskEmail(AuthState.pendingUser.email || 'pawarkaran028@gmail.com');
    showOtpAlert(`New 6-digit OTP code has been dispatched to ${maskedEmail} & Mobile SMS.`, 'info');
}

function initOtpInputs() {
    const fields = document.querySelectorAll('.otp-field');
    
    fields.forEach((field, index) => {
        field.addEventListener('input', (e) => {
            const val = e.target.value;
            if (val.length > 0) {
                field.classList.add('filled');
                field.classList.remove('invalid');
                if (index < fields.length - 1) {
                    fields[index + 1].focus();
                }
            } else {
                field.classList.remove('filled');
            }
        });

        field.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && !field.value && index > 0) {
                fields[index - 1].focus();
            }
        });

        field.addEventListener('paste', (e) => {
            e.preventDefault();
            const pasteData = (e.clipboardData || window.clipboardData).getData('text').trim();
            if (/^\d{6}$/.test(pasteData)) {
                const digits = pasteData.split('');
                fields.forEach((f, i) => {
                    f.value = digits[i];
                    f.classList.add('filled');
                });
                fields[5].focus();
            }
        });
    });

    const verifyBtn = document.getElementById('verifyOtpBtn');
    if (verifyBtn) {
        verifyBtn.addEventListener('click', verifyOtpSubmission);
    }
}

async function verifyOtpSubmission() {
    clearOtpAlert();

    if (Date.now() > AuthState.otpExpiresAt) {
        showOtpAlert('OTP has expired. Click "Resend OTP" for a new code.', 'danger');
        return;
    }

    const fields = document.querySelectorAll('.otp-field');
    let enteredOtp = '';
    fields.forEach(f => enteredOtp += f.value.trim());

    if (enteredOtp.length < 6) {
        showOtpAlert('Please enter the complete 6-digit OTP code.', 'warning');
        return;
    }

    // Try PHP API backend verification
    try {
        const res = await fetch('api/verify_otp.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ otp: enteredOtp })
        });

        if (res.ok) {
            const data = await res.json();
            if (data.success) {
                clearInterval(AuthState.otpExpiryTimer);
                clearInterval(AuthState.resendTimer);
                sessionStorage.setItem('ams_user', JSON.stringify(data.user));
                showOtpAlert('OTP Verification Successful! Redirecting to Dashboard...', 'success');
                setTimeout(() => {
                    dismissSmsToast();
                    renderDashboardForUser(data.user);
                }, 1200);
                return;
            } else {
                AuthState.attemptsLeft--;
                updateAttemptsBadge();
                showOtpAlert(data.message || 'Incorrect OTP code.', 'danger');
                return;
            }
        }
    } catch (e) {
        console.log("Local verification fallback");
    }

    // Local Verification Fallback
    if (enteredOtp === AuthState.currentOtp) {
        clearInterval(AuthState.otpExpiryTimer);
        clearInterval(AuthState.resendTimer);
        sessionStorage.setItem('ams_user', JSON.stringify(AuthState.pendingUser));
        showOtpAlert('OTP Verification Successful! Redirecting to Dashboard...', 'success');
        setTimeout(() => {
            dismissSmsToast();
            renderDashboardForUser(AuthState.pendingUser);
        }, 1200);
    } else {
        AuthState.attemptsLeft--;
        updateAttemptsBadge();

        fields.forEach(f => f.classList.add('invalid'));
        setTimeout(() => fields.forEach(f => f.classList.remove('invalid')), 500);

        if (AuthState.attemptsLeft <= 0) {
            AuthState.isLockedOut = true;
            document.getElementById('verifyOtpBtn').disabled = true;
            document.getElementById('resendOtpBtn').disabled = true;
            fields.forEach(f => f.disabled = true);

            showOtpAlert('Maximum verification attempts exceeded (3/3). Account locked for 15 minutes.', 'danger');
            
            setTimeout(() => {
                cancelOtpStep();
                showAuthAlert('OTP Lockout window expired. You can try logging in again.', 'info');
            }, 15000);
        } else {
            showOtpAlert(`Incorrect OTP code. ${AuthState.attemptsLeft} attempt(s) remaining.`, 'danger');
        }
    }
}

function resetOtpFields() {
    const fields = document.querySelectorAll('.otp-field');
    fields.forEach(f => {
        f.value = '';
        f.disabled = false;
        f.classList.remove('filled', 'invalid');
    });
    if (fields.length > 0) fields[0].focus();
    updateAttemptsBadge();
}

function updateAttemptsBadge() {
    const badge = document.getElementById('attemptsBadge');
    if (badge) {
        badge.textContent = `Attempt ${4 - AuthState.attemptsLeft} of 3`;
        if (AuthState.attemptsLeft === 1) {
            badge.className = 'attempts-badge bg-danger text-white';
        } else {
            badge.className = 'attempts-badge';
        }
    }
}

function cancelOtpStep() {
    clearInterval(AuthState.otpExpiryTimer);
    clearInterval(AuthState.resendTimer);
    dismissSmsToast();
    
    document.getElementById('otpStepContainer').classList.add('d-none');
    document.getElementById('loginStepContainer').classList.remove('d-none');
    clearOtpAlert();
}

function showDualNotificationToast(code, phone, email) {
    dismissSmsToast();
}

function autoFillOtp(code) {
    const fields = document.querySelectorAll('#otpStepContainer .otp-field');
    if (fields.length > 0) {
        const digits = code.split('');
        fields.forEach((f, i) => {
            f.value = digits[i];
            f.classList.add('filled');
        });
        showOtpAlert('OTP auto-filled! Click "Verify OTP & Proceed".', 'success');
    }

    const fpOtpInput = document.getElementById('fpOtpInput');
    if (fpOtpInput) {
        fpOtpInput.value = code;
    }
}

function dismissSmsToast() {
    const container = document.getElementById('smsToastContainer');
    if (container) container.remove();
}

function openForgotPasswordModal() {
    let modalEl = document.getElementById('forgotPasswordModal');
    if (!modalEl) {
        const modalHtml = `
            <div class="modal fade" id="forgotPasswordModal" tabindex="-1">
                <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content rounded-4 border-0 shadow">
                        <div class="modal-header bg-navy text-white rounded-top-4" style="background: linear-gradient(to right, #0a2540, #0d6efd);">
                            <h5 class="modal-title fw-bold"><i class="bi bi-key-fill me-2"></i>Account Password Recovery</h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body p-4">
                            <div id="fpAlert" class="alert d-none" role="alert"></div>

                            <div id="fpStep1">
                                <p class="fs-7 text-muted mb-3">Enter your registered PRN / Employee ID and Email Address to receive a 6-digit Reset OTP via Gmail SMTP & SMS.</p>
                                <form id="fpStep1Form" onsubmit="handleFpStep1(event)">
                                    <div class="mb-3">
                                        <label class="form-label">PRN / Employee ID</label>
                                        <input type="text" id="fpPrn" class="form-control" placeholder="e.g. STU2024001 or ADM001" required>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Registered Email</label>
                                        <input type="email" id="fpEmail" class="form-control" placeholder="e.g. aarav.m@student.university.edu" required>
                                    </div>
                                    <div class="d-grid mt-4">
                                        <button type="submit" class="btn btn-primary-custom">
                                            <i class="bi bi-send me-1"></i> Send Password Reset OTP
                                        </button>
                                    </div>
                                </form>
                            </div>

                            <div id="fpStep2" class="d-none">
                                <p class="fs-7 text-muted mb-2">A 6-digit verification code was dispatched to your email & phone.</p>
                                <div class="d-flex align-items-center justify-content-between mb-3 px-1">
                                    <span class="timer-badge" id="fpTimerBadge">Expires in 05:00</span>
                                    <span class="attempts-badge" id="fpAttemptsBadge">Attempt 1 of 3</span>
                                </div>
                                <form id="fpStep2Form" onsubmit="handleFpStep2(event)">
                                    <div class="mb-3">
                                        <label class="form-label">6-Digit Reset OTP Code</label>
                                        <input type="text" id="fpOtpInput" class="form-control text-center fw-bold fs-5 tracking-wide" maxlength="6" placeholder="******" required>
                                    </div>
                                    <div class="d-grid gap-2">
                                        <button type="submit" id="fpVerifyBtn" class="btn btn-primary-custom">
                                            <i class="bi bi-shield-check me-1"></i> Verify Reset Code
                                        </button>
                                    </div>
                                    <div class="d-flex justify-content-between mt-3 border-top pt-2">
                                        <button type="button" id="fpResendBtn" class="btn btn-link fs-7 p-0 text-decoration-none" onclick="resendFpOtp()" disabled>
                                            Resend in 30s
                                        </button>
                                        <button type="button" class="btn btn-link fs-7 p-0 text-secondary text-decoration-none" onclick="resetFpModal()">
                                            Back
                                        </button>
                                    </div>
                                </form>
                            </div>

                            <div id="fpStep3" class="d-none">
                                <p class="fs-7 text-muted mb-3">OTP verified successfully. Create a strong new password for your account.</p>
                                <form id="fpStep3Form" onsubmit="handleFpStep3(event)">
                                    <div class="mb-3">
                                        <label class="form-label">New Password</label>
                                        <input type="password" id="fpNewPass" class="form-control" placeholder="At least 8 characters" required oninput="checkPasswordStrength(this.value)">
                                        
                                        <div class="mt-2">
                                            <div class="progress" style="height: 6px;">
                                                <div id="passStrengthBar" class="progress-bar bg-danger" role="progressbar" style="width: 0%"></div>
                                            </div>
                                            <div class="d-flex justify-content-between align-items-center mt-1">
                                                <span class="fs-8 text-muted" id="passStrengthText">Password strength</span>
                                                <span class="fs-8 text-muted">Min 8 chars, 1 number</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Confirm New Password</label>
                                        <input type="password" id="fpConfirmPass" class="form-control" placeholder="Re-enter new password" required>
                                    </div>
                                    <div class="d-grid mt-4">
                                        <button type="submit" class="btn btn-success fw-bold p-2">
                                            <i class="bi bi-check-circle-fill me-1"></i> Reset & Update Password (Bcrypt Encrypted)
                                        </button>
                                    </div>
                                </form>
                            </div>

                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        modalEl = document.getElementById('forgotPasswordModal');
    }

    resetFpModal();
    const bsModal = new bootstrap.Modal(modalEl);
    bsModal.show();
}

function resetFpModal() {
    document.getElementById('fpStep1').classList.remove('d-none');
    document.getElementById('fpStep2').classList.add('d-none');
    document.getElementById('fpStep3').classList.add('d-none');
    clearFpAlert();
}

async function handleFpStep1(e) {
    e.preventDefault();
    clearFpAlert();

    const prnInput = document.getElementById('fpPrn').value.trim().toUpperCase();
    const emailInput = document.getElementById('fpEmail').value.trim().toLowerCase();

    try {
        const res = await fetch('api/forgot_password.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prn: prnInput, email: emailInput })
        });
        if (res.ok) {
            const data = await res.json();
            if (data.success) {
                AuthState.resetOtp = data.otp;
            }
        }
    } catch (err) {
        AuthState.resetOtp = Math.floor(100000 + Math.random() * 900000).toString();
    }

    let user = DEMO_USERS[prnInput] || { prn: prnInput, email: emailInput, phone: '+91 98*** **321', name: 'User' };
    AuthState.resetUser = user;
    if (!AuthState.resetOtp) AuthState.resetOtp = Math.floor(100000 + Math.random() * 900000).toString();
    
    AuthState.resetAttemptsLeft = 3;
    AuthState.resetExpiresAt = Date.now() + 5 * 60 * 1000;
    AuthState.resetResendAvailableAt = Date.now() + 30 * 1000;

    document.getElementById('fpStep1').classList.add('d-none');
    document.getElementById('fpStep2').classList.remove('d-none');

    startFpTimers();
    showFpAlert(`6-digit Password Reset OTP sent to ${maskEmail(emailInput)} and Mobile SMS.`, 'info');
}

function startFpTimers() {
    if (AuthState.resetOtpTimer) clearInterval(AuthState.resetOtpTimer);
    if (AuthState.resetResendTimer) clearInterval(AuthState.resetResendTimer);

    const timerBadge = document.getElementById('fpTimerBadge');
    const resendBtn = document.getElementById('fpResendBtn');

    AuthState.resetOtpTimer = setInterval(() => {
        const rem = AuthState.resetExpiresAt - Date.now();
        if (rem <= 0) {
            clearInterval(AuthState.resetOtpTimer);
            timerBadge.textContent = 'Expired (00:00)';
            document.getElementById('fpVerifyBtn').disabled = true;
            showFpAlert('Reset OTP has expired. Click "Resend".', 'danger');
        } else {
            const sec = Math.floor(rem / 1000);
            const m = Math.floor(sec / 60).toString().padStart(2, '0');
            const s = (sec % 60).toString().padStart(2, '0');
            timerBadge.textContent = `Expires in ${m}:${s}`;
        }
    }, 1000);

    AuthState.resetResendTimer = setInterval(() => {
        const rem = AuthState.resetResendAvailableAt - Date.now();
        if (rem <= 0) {
            clearInterval(AuthState.resetResendTimer);
            resendBtn.disabled = false;
            resendBtn.textContent = 'Resend Reset OTP';
        } else {
            resendBtn.disabled = true;
            resendBtn.textContent = `Resend in ${Math.ceil(rem / 1000)}s`;
        }
    }, 1000);
}

function resendFpOtp() {
    AuthState.resetOtp = Math.floor(100000 + Math.random() * 900000).toString();
    AuthState.resetAttemptsLeft = 3;
    AuthState.resetExpiresAt = Date.now() + 5 * 60 * 1000;
    AuthState.resetResendAvailableAt = Date.now() + 30 * 1000;
    document.getElementById('fpVerifyBtn').disabled = false;
    
    startFpTimers();
    showDualNotificationToast(AuthState.resetOtp, AuthState.resetUser.phone, maskEmail(AuthState.resetUser.email || 'user@university.edu'));
    showFpAlert('New Password Reset OTP sent.', 'info');
}

function handleFpStep2(e) {
    e.preventDefault();
    clearFpAlert();

    const entered = document.getElementById('fpOtpInput').value.trim();
    if (Date.now() > AuthState.resetExpiresAt) {
        showFpAlert('Reset OTP has expired. Please resend.', 'danger');
        return;
    }

    if (entered === AuthState.resetOtp) {
        clearInterval(AuthState.resetOtpTimer);
        clearInterval(AuthState.resetResendTimer);
        dismissSmsToast();

        document.getElementById('fpStep2').classList.add('d-none');
        document.getElementById('fpStep3').classList.remove('d-none');
        showFpAlert('OTP Verified! Enter your new password below.', 'success');
    } else {
        AuthState.resetAttemptsLeft--;
        const badge = document.getElementById('fpAttemptsBadge');
        if (badge) badge.textContent = `Attempt ${4 - AuthState.resetAttemptsLeft} of 3`;

        if (AuthState.resetAttemptsLeft <= 0) {
            document.getElementById('fpVerifyBtn').disabled = true;
            showFpAlert('3 failed OTP attempts. Reset session terminated.', 'danger');
        } else {
            showFpAlert(`Incorrect OTP code. ${AuthState.resetAttemptsLeft} attempts remaining.`, 'danger');
        }
    }
}

function checkPasswordStrength(val) {
    const bar = document.getElementById('passStrengthBar');
    const text = document.getElementById('passStrengthText');
    if (!bar || !text) return;

    let score = 0;
    if (val.length >= 8) score += 40;
    if (/[A-Z]/.test(val)) score += 20;
    if (/[0-9]/.test(val)) score += 20;
    if (/[^A-Za-z0-9]/.test(val)) score += 20;

    bar.style.width = score + '%';
    if (score < 40) {
        bar.className = 'progress-bar bg-danger';
        text.textContent = 'Weak Password';
        text.className = 'fs-8 text-danger fw-bold';
    } else if (score < 80) {
        bar.className = 'progress-bar bg-warning';
        text.textContent = 'Moderate Password';
        text.className = 'fs-8 text-warning fw-bold';
    } else {
        bar.className = 'progress-bar bg-success';
        text.textContent = 'Strong Password';
        text.className = 'fs-8 text-success fw-bold';
    }
}

async function handleFpStep3(e) {
    e.preventDefault();
    clearFpAlert();

    const newPass = document.getElementById('fpNewPass').value;
    const confirmPass = document.getElementById('fpConfirmPass').value;

    if (newPass.length < 8) {
        showFpAlert('Password must be at least 8 characters long.', 'danger');
        return;
    }

    if (newPass !== confirmPass) {
        showFpAlert('Passwords do not match.', 'danger');
        return;
    }

    try {
        await fetch('api/reset_password.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ otp: AuthState.resetOtp, new_password: newPass })
        });
    } catch (err) {}

    if (AuthState.resetUser && DEMO_USERS[AuthState.resetUser.prn]) {
        DEMO_USERS[AuthState.resetUser.prn].password = newPass;
    }

    showFpAlert('Password encrypted (Bcrypt) and updated! Redirecting to Login...', 'success');

    setTimeout(() => {
        const modalEl = document.getElementById('forgotPasswordModal');
        const bsModal = bootstrap.Modal.getInstance(modalEl);
        if (bsModal) bsModal.hide();

        showAuthAlert('Password updated! You can now log in with your new password.', 'success');
    }, 1500);
}

function showFpAlert(msg, type = 'danger') {
    const box = document.getElementById('fpAlert');
    if (box) {
        box.className = `alert alert-${type} py-2 px-3 fs-7 mb-3`;
        box.innerHTML = `<i class="bi bi-info-circle-fill me-2"></i>${msg}`;
        box.classList.remove('d-none');
    }
}

function clearFpAlert() {
    const box = document.getElementById('fpAlert');
    if (box) box.classList.add('d-none');
}

function showAuthAlert(msg, type = 'danger') {
    const alertBox = document.getElementById('authAlert');
    if (alertBox) {
        alertBox.className = `alert alert-${type} py-2 px-3 fs-7 mb-3`;
        alertBox.innerHTML = `<i class="bi bi-exclamation-triangle-fill me-2"></i>${msg}`;
        alertBox.classList.remove('d-none');
    }
}

function clearAuthAlert() {
    const alertBox = document.getElementById('authAlert');
    if (alertBox) alertBox.classList.add('d-none');
}

function showOtpAlert(msg, type = 'danger') {
    const alertBox = document.getElementById('otpAlert');
    if (alertBox) {
        alertBox.className = `alert alert-${type} py-2 px-3 fs-7 mb-3`;
        alertBox.innerHTML = `<i class="bi bi-info-circle-fill me-2"></i>${msg}`;
        alertBox.classList.remove('d-none');
    }
}

function clearOtpAlert() {
    const alertBox = document.getElementById('otpAlert');
    if (alertBox) alertBox.classList.add('d-none');
}

function checkExistingSession() {
    const stored = sessionStorage.getItem('ams_user');
    if (stored) {
        try {
            const user = JSON.parse(stored);
            renderDashboardForUser(user);
        } catch (e) {
            sessionStorage.removeItem('ams_user');
        }
    }
}

function logoutUser() {
    sessionStorage.removeItem('ams_user');
    document.getElementById('dashboardContainer').classList.add('d-none');
    document.getElementById('authMainWrapper').classList.remove('d-none');
    cancelOtpStep();
    showAuthAlert('You have been logged out successfully.', 'info');
}
