/**
 * Achievement Management System - Dashboard Renderer for Admin, Faculty, and Student Roles
 */

// Initial Mock Database for Achievements
let sampleAchievements = [
    {
        id: 'ACH-901',
        studentName: 'Aarav Mehta',
        prn: 'STU2024001',
        title: '1st Place - Smart India Hackathon 2026',
        category: 'Hackathon / Innovation',
        date: '2026-06-15',
        status: 'Pending',
        department: 'Computer Science (B.Tech)',
        issuer: 'Ministry of Education & AICTE',
        description: 'Developed an AI-driven disaster response system under the Smart Governance theme.'
    },
    {
        id: 'ACH-889',
        studentName: 'Priya Sharma',
        prn: 'STU2024045',
        title: 'IEEE International Conference Paper Publication',
        category: 'Research Paper',
        date: '2026-05-20',
        status: 'Approved',
        department: 'Computer Science (B.Tech)',
        issuer: 'IEEE Computer Society',
        description: 'Published paper on "Optimized Neural Architecture for Edge Devices".'
    },
    {
        id: 'ACH-872',
        studentName: 'Rohan Deshmukh',
        prn: 'STU2024112',
        title: 'Inter-University Basketball Championship Winner',
        category: 'Sports',
        date: '2026-04-10',
        status: 'Approved',
        department: 'Mechanical Engineering',
        issuer: 'State Sports Authority',
        description: 'Captained the university team to secure Gold Medal in West Zone Finals.'
    },
    {
        id: 'ACH-865',
        studentName: 'Aarav Mehta',
        prn: 'STU2024001',
        title: 'NPTEL Deep Learning Certification (Elite + Gold)',
        category: 'Academic Certification',
        date: '2026-03-28',
        status: 'Approved',
        department: 'Computer Science (B.Tech)',
        issuer: 'IIT Madras & NPTEL',
        description: 'Secured 92% top score in 12-week advanced deep learning course.'
    },
    {
        id: 'ACH-840',
        studentName: 'Neha Kulkarni',
        prn: 'STU2024089',
        title: 'National Level Classical Dance Solo Performance',
        category: 'Cultural',
        date: '2026-02-14',
        status: 'Rejected',
        department: 'Information Technology',
        issuer: 'National Youth Festival',
        description: 'Represented state in classical Kathak performance.'
    }
];

function renderDashboardForUser(user) {
    const authWrapper = document.getElementById('authMainWrapper');
    const dashboardContainer = document.getElementById('dashboardContainer');

    authWrapper.classList.add('d-none');
    dashboardContainer.classList.remove('d-none');

    // Update Navbar User Info
    document.getElementById('navUserName').textContent = user.name;
    document.getElementById('navUserRole').textContent = user.role;
    document.getElementById('navUserPrn').textContent = user.prn;

    // Render Content Based on Role
    if (user.role === 'Admin') {
        renderAdminDashboard(user);
    } else if (user.role === 'Faculty') {
        renderFacultyDashboard(user);
    } else {
        renderStudentDashboard(user);
    }
}

// -------------------------------------------------------------
// ADMIN DASHBOARD
// -------------------------------------------------------------
function renderAdminDashboard(user) {
    const mainView = document.getElementById('dashboardMainView');

    const pendingCount = sampleAchievements.filter(a => a.status === 'Pending').length;
    const approvedCount = sampleAchievements.filter(a => a.status === 'Approved').length;

    mainView.innerHTML = `
        <!-- Welcome Header -->
        <div class="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-3">
            <div>
                <h2 class="fw-bold mb-1 text-navy" style="color: #0a2540;">Admin Command Center</h2>
                <p class="text-muted mb-0">System-wide achievement verification, user roles, and security audit logs.</p>
            </div>
            <div class="d-flex gap-2">
                <button class="btn btn-outline-primary btn-sm" onclick="location.reload()"><i class="bi bi-arrow-clockwise me-1"></i> Refresh System</button>
                <button class="btn btn-primary-custom btn-sm" onclick="exportAdminReport()"><i class="bi bi-download me-1"></i> Export Report</button>
            </div>
        </div>

        <!-- Metric Cards Grid -->
        <div class="row g-3 mb-4">
            <div class="col-12 col-sm-6 col-xl-3">
                <div class="metric-card">
                    <div class="d-flex align-items-center justify-content-between mb-2">
                        <span class="text-muted fw-semibold fs-7">Total Students</span>
                        <div class="metric-icon blue"><i class="bi bi-people-fill"></i></div>
                    </div>
                    <h3 class="fw-bold mb-1">1,248</h3>
                    <span class="badge bg-success-subtle text-success fs-8"><i class="bi bi-graph-up me-1"></i>+12% this year</span>
                </div>
            </div>

            <div class="col-12 col-sm-6 col-xl-3">
                <div class="metric-card">
                    <div class="d-flex align-items-center justify-content-between mb-2">
                        <span class="text-muted fw-semibold fs-7">Faculty Approvers</span>
                        <div class="metric-icon purple"><i class="bi bi-person-badge-fill"></i></div>
                    </div>
                    <h3 class="fw-bold mb-1">84</h3>
                    <span class="text-muted fs-8">Across 6 Departments</span>
                </div>
            </div>

            <div class="col-12 col-sm-6 col-xl-3">
                <div class="metric-card">
                    <div class="d-flex align-items-center justify-content-between mb-2">
                        <span class="text-muted fw-semibold fs-7">Pending Approvals</span>
                        <div class="metric-icon warning"><i class="bi bi-hourglass-split"></i></div>
                    </div>
                    <h3 class="fw-bold mb-1">${pendingCount}</h3>
                    <span class="badge bg-warning-subtle text-warning fs-8">Requires Review</span>
                </div>
            </div>

            <div class="col-12 col-sm-6 col-xl-3">
                <div class="metric-card">
                    <div class="d-flex align-items-center justify-content-between mb-2">
                        <span class="text-muted fw-semibold fs-7">Verified Achievements</span>
                        <div class="metric-icon green"><i class="bi bi-patch-check-fill"></i></div>
                    </div>
                    <h3 class="fw-bold mb-1">3,850</h3>
                    <span class="badge bg-primary-subtle text-primary fs-8">100% Authenticated</span>
                </div>
            </div>
        </div>

        <!-- Recent System Achievement Queue -->
        <div class="card border-0 shadow-sm rounded-4 mb-4">
            <div class="card-header bg-white py-3 border-0 d-flex align-items-center justify-content-between flex-wrap gap-2">
                <h5 class="fw-bold mb-0 text-navy"><i class="bi bi-shield-check text-primary me-2"></i>Global Achievement Review Queue</h5>
                <span class="badge bg-primary text-white">Admin Access</span>
            </div>
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-hover table-custom align-middle mb-0">
                        <thead>
                            <tr>
                                <th class="ps-3">ID</th>
                                <th>Student Name</th>
                                <th>PRN</th>
                                <th>Achievement Title</th>
                                <th>Category</th>
                                <th>Status</th>
                                <th class="text-end pe-3">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${sampleAchievements.map(item => `
                                <tr>
                                    <td class="ps-3 fw-bold text-primary">${item.id}</td>
                                    <td class="fw-semibold">${item.studentName}</td>
                                    <td class="text-muted fs-7">${item.prn}</td>
                                    <td>${item.title}</td>
                                    <td><span class="badge bg-light text-dark border">${item.category}</span></td>
                                    <td>
                                        <span class="status-badge ${
                                            item.status === 'Approved' ? 'status-approved' :
                                            (item.status === 'Pending' ? 'status-pending' : 'status-rejected')
                                        }">
                                            ${item.status}
                                        </span>
                                    </td>
                                    <td class="text-end pe-3">
                                        <button class="btn btn-sm btn-outline-primary" onclick="openReviewModal('${item.id}')">
                                            <i class="bi bi-eye-fill me-1"></i> Review
                                        </button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

// -------------------------------------------------------------
// FACULTY DASHBOARD
// -------------------------------------------------------------
function renderFacultyDashboard(user) {
    const mainView = document.getElementById('dashboardMainView');
    const pendingList = sampleAchievements.filter(a => a.status === 'Pending');

    mainView.innerHTML = `
        <div class="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-3">
            <div>
                <h2 class="fw-bold mb-1" style="color: #0a2540;">Faculty Verification Portal</h2>
                <p class="text-muted mb-0">Review, evaluate, and approve student achievement submissions for Computer Science Department.</p>
            </div>
            <span class="badge bg-info-subtle text-info fw-bold p-2 px-3 rounded-pill fs-7">
                <i class="bi bi-building me-1"></i> ${user.department}
            </span>
        </div>

        <div class="row g-3 mb-4">
            <div class="col-12 col-md-4">
                <div class="metric-card">
                    <div class="d-flex align-items-center justify-content-between mb-2">
                        <span class="text-muted fw-semibold">Assigned Department Students</span>
                        <div class="metric-icon blue"><i class="bi bi-people"></i></div>
                    </div>
                    <h3 class="fw-bold mb-0">180</h3>
                </div>
            </div>
            <div class="col-12 col-md-4">
                <div class="metric-card">
                    <div class="d-flex align-items-center justify-content-between mb-2">
                        <span class="text-muted fw-semibold">Pending Verifications</span>
                        <div class="metric-icon warning"><i class="bi bi-clock-history"></i></div>
                    </div>
                    <h3 class="fw-bold mb-0">${pendingList.length}</h3>
                </div>
            </div>
            <div class="col-12 col-md-4">
                <div class="metric-card">
                    <div class="d-flex align-items-center justify-content-between mb-2">
                        <span class="text-muted fw-semibold">Approved This Term</span>
                        <div class="metric-icon green"><i class="bi bi-check-circle"></i></div>
                    </div>
                    <h3 class="fw-bold mb-0">64</h3>
                </div>
            </div>
        </div>

        <div class="card border-0 shadow-sm rounded-4">
            <div class="card-header bg-white py-3 border-0">
                <h5 class="fw-bold mb-0"><i class="bi bi-journal-check text-primary me-2"></i>Department Review Requests</h5>
            </div>
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-hover table-custom align-middle mb-0">
                        <thead>
                            <tr>
                                <th class="ps-3">Student Name</th>
                                <th>PRN</th>
                                <th>Achievement Title</th>
                                <th>Issuer / Organization</th>
                                <th>Submission Date</th>
                                <th>Status</th>
                                <th class="text-end pe-3">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${sampleAchievements.map(item => `
                                <tr>
                                    <td class="ps-3 fw-bold">${item.studentName}</td>
                                    <td class="text-muted fs-7">${item.prn}</td>
                                    <td><strong>${item.title}</strong></td>
                                    <td class="fs-7 text-muted">${item.issuer}</td>
                                    <td class="fs-7">${item.date}</td>
                                    <td>
                                        <span class="status-badge ${
                                            item.status === 'Approved' ? 'status-approved' :
                                            (item.status === 'Pending' ? 'status-pending' : 'status-rejected')
                                        }">
                                            ${item.status}
                                        </span>
                                    </td>
                                    <td class="text-end pe-3">
                                        <button class="btn btn-sm ${item.status === 'Pending' ? 'btn-primary' : 'btn-outline-secondary'}" onclick="openReviewModal('${item.id}')">
                                            <i class="bi bi-check2-square me-1"></i> Evaluate
                                        </button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

// -------------------------------------------------------------
// STUDENT DASHBOARD
// -------------------------------------------------------------
function renderStudentDashboard(user) {
    const mainView = document.getElementById('dashboardMainView');
    
    // Filter student's own achievements
    const studentList = sampleAchievements.filter(a => a.prn === user.prn || a.studentName === user.name);

    mainView.innerHTML = `
        <div class="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-3">
            <div>
                <h2 class="fw-bold mb-1" style="color: #0a2540;">Student Achievement Portfolio</h2>
                <p class="text-muted mb-0">Welcome back, <strong>${user.name}</strong> (${user.prnNo || user.prn}). Manage and track your verified certificates.</p>
            </div>
            <button class="btn btn-primary-custom" onclick="openNewAchievementModal()">
                <i class="bi bi-plus-lg me-1"></i> Add New Achievement
            </button>
        </div>

        <div class="row g-3 mb-4">
            <div class="col-12 col-sm-6 col-xl-3">
                <div class="metric-card">
                    <div class="d-flex align-items-center justify-content-between mb-2">
                        <span class="text-muted fw-semibold fs-7">Total Submissions</span>
                        <div class="metric-icon blue"><i class="bi bi-trophy-fill"></i></div>
                    </div>
                    <h3 class="fw-bold mb-0">${studentList.length}</h3>
                </div>
            </div>

            <div class="col-12 col-sm-6 col-xl-3">
                <div class="metric-card">
                    <div class="d-flex align-items-center justify-content-between mb-2">
                        <span class="text-muted fw-semibold fs-7">Verified Badges</span>
                        <div class="metric-icon green"><i class="bi bi-patch-check-fill"></i></div>
                    </div>
                    <h3 class="fw-bold mb-0">${studentList.filter(s => s.status === 'Approved').length}</h3>
                </div>
            </div>

            <div class="col-12 col-sm-6 col-xl-3">
                <div class="metric-card">
                    <div class="d-flex align-items-center justify-content-between mb-2">
                        <span class="text-muted fw-semibold fs-7">Under Review</span>
                        <div class="metric-icon warning"><i class="bi bi-hourglass-bottom"></i></div>
                    </div>
                    <h3 class="fw-bold mb-0">${studentList.filter(s => s.status === 'Pending').length}</h3>
                </div>
            </div>

            <div class="col-12 col-sm-6 col-xl-3">
                <div class="metric-card">
                    <div class="d-flex align-items-center justify-content-between mb-2">
                        <span class="text-muted fw-semibold fs-7">Portfolio Rank</span>
                        <div class="metric-icon purple"><i class="bi bi-star-fill"></i></div>
                    </div>
                    <h3 class="fw-bold mb-0">Top 5%</h3>
                </div>
            </div>
        </div>

        <!-- Student Achievement Cards Grid -->
        <h5 class="fw-bold mb-3 text-navy"><i class="bi bi-award-fill text-primary me-2"></i>My Submissions & Certificates</h5>
        
        <div class="row g-3">
            ${studentList.map(item => `
                <div class="col-12 col-md-6">
                    <div class="card h-100 border-0 shadow-sm rounded-4 p-3 position-relative">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <span class="badge bg-light text-primary border fw-bold">${item.category}</span>
                            <span class="status-badge ${
                                item.status === 'Approved' ? 'status-approved' :
                                (item.status === 'Pending' ? 'status-pending' : 'status-rejected')
                            }">
                                ${item.status}
                            </span>
                        </div>
                        <h5 class="fw-bold text-navy mb-1">${item.title}</h5>
                        <p class="text-muted fs-7 mb-2"><i class="bi bi-building me-1"></i>${item.issuer} &bull; <i class="bi bi-calendar3 me-1"></i>${item.date}</p>
                        <p class="fs-7 text-secondary mb-3">${item.description}</p>
                        <div class="mt-auto d-flex align-items-center justify-content-between pt-2 border-top">
                            <span class="text-muted fs-8">ID: <strong>${item.id}</strong></span>
                            <button class="btn btn-sm btn-outline-primary" onclick="viewCertificateDetails('${item.id}')">
                                <i class="bi bi-file-earmark-text me-1"></i> View Certificate
                            </button>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

// -------------------------------------------------------------
// MODALS AND INTERACTIVE ACTIONS
// -------------------------------------------------------------
function openReviewModal(achievementId) {
    const item = sampleAchievements.find(a => a.id === achievementId);
    if (!item) return;

    let modalEl = document.getElementById('reviewModal');
    if (!modalEl) {
        const modalHtml = `
            <div class="modal fade" id="reviewModal" tabindex="-1">
                <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content rounded-4 border-0 shadow">
                        <div class="modal-header bg-navy text-white rounded-top-4" style="background: #0a2540; color: white;">
                            <h5 class="modal-title fw-bold" id="modalTitle">Evaluate Achievement</h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body p-4" id="modalBody"></div>
                        <div class="modal-footer bg-light rounded-bottom-4" id="modalFooter"></div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        modalEl = document.getElementById('reviewModal');
    }

    document.getElementById('modalBody').innerHTML = `
        <div class="mb-3">
            <label class="text-muted fs-8 fw-bold uppercase">STUDENT DETAILS</label>
            <div class="fw-bold fs-6">${item.studentName} (${item.prn})</div>
            <div class="text-muted fs-7">${item.department}</div>
        </div>
        <div class="mb-3">
            <label class="text-muted fs-8 fw-bold uppercase">ACHIEVEMENT TITLE</label>
            <div class="fw-bold">${item.title}</div>
        </div>
        <div class="row g-2 mb-3">
            <div class="col-6">
                <label class="text-muted fs-8 fw-bold uppercase">CATEGORY</label>
                <div class="fs-7 fw-semibold">${item.category}</div>
            </div>
            <div class="col-6">
                <label class="text-muted fs-8 fw-bold uppercase">ISSUING AUTHORITY</label>
                <div class="fs-7 fw-semibold">${item.issuer}</div>
            </div>
        </div>
        <div class="mb-3">
            <label class="text-muted fs-8 fw-bold uppercase">DESCRIPTION</label>
            <p class="fs-7 text-secondary mb-0 bg-light p-2 rounded border">${item.description}</p>
        </div>
        <div class="mb-2">
            <label class="form-label text-muted fs-8 fw-bold">EVALUATOR REMARKS / FEEDBACK</label>
            <textarea id="evalFeedback" class="form-control fs-7" rows="2" placeholder="Optional comments for student..."></textarea>
        </div>
    `;

    document.getElementById('modalFooter').innerHTML = `
        <button class="btn btn-danger btn-sm" onclick="updateAchievementStatus('${item.id}', 'Rejected')">
            <i class="bi bi-x-circle me-1"></i> Reject
        </button>
        <button class="btn btn-success btn-sm" onclick="updateAchievementStatus('${item.id}', 'Approved')">
            <i class="bi bi-check-circle me-1"></i> Approve Achievement
        </button>
    `;

    const bsModal = new bootstrap.Modal(modalEl);
    bsModal.show();
}

function updateAchievementStatus(id, newStatus) {
    const item = sampleAchievements.find(a => a.id === id);
    if (item) {
        item.status = newStatus;
        const modalEl = document.getElementById('reviewModal');
        const bsModal = bootstrap.Modal.getInstance(modalEl);
        if (bsModal) bsModal.hide();

        // Refresh Active Dashboard View
        const stored = sessionStorage.getItem('ams_user');
        if (stored) renderDashboardForUser(JSON.parse(stored));
    }
}

function openNewAchievementModal() {
    let modalEl = document.getElementById('newAchModal');
    if (!modalEl) {
        const modalHtml = `
            <div class="modal fade" id="newAchModal" tabindex="-1">
                <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content rounded-4 border-0 shadow">
                        <div class="modal-header text-white" style="background: linear-gradient(to right, #0a2540, #0d6efd);">
                            <h5 class="modal-title fw-bold"><i class="bi bi-trophy me-2"></i>Submit New Achievement</h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <form id="newAchForm" onsubmit="submitNewAchievement(event)">
                            <div class="modal-body p-4">
                                <div class="mb-3">
                                    <label class="form-label">Achievement Title *</label>
                                    <input type="text" id="achTitle" class="form-control" placeholder="e.g. Winner - Hackathon 2026" required>
                                </div>
                                <div class="row g-2 mb-3">
                                    <div class="col-6">
                                        <label class="form-label">Category *</label>
                                        <select id="achCategory" class="form-select" required>
                                            <option value="Hackathon / Innovation">Hackathon / Innovation</option>
                                            <option value="Academic Certification">Academic Certification</option>
                                            <option value="Research Paper">Research Paper</option>
                                            <option value="Sports">Sports</option>
                                            <option value="Cultural">Cultural</option>
                                        </select>
                                    </div>
                                    <div class="col-6">
                                        <label class="form-label">Date Earned *</label>
                                        <input type="date" id="achDate" class="form-control" required>
                                    </div>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Issuing Authority / Organization *</label>
                                    <input type="text" id="achIssuer" class="form-control" placeholder="e.g. IEEE, NPTEL, University" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Description</label>
                                    <textarea id="achDesc" class="form-control" rows="2" placeholder="Brief summary of your achievement..."></textarea>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Certificate File Upload (.pdf / .jpg)</label>
                                    <input type="file" class="form-control" accept=".pdf,.jpg,.png">
                                </div>
                            </div>
                            <div class="modal-footer bg-light">
                                <button type="button" class="btn btn-secondary btn-sm" data-bs-dismiss="modal">Cancel</button>
                                <button type="submit" class="btn btn-primary-custom btn-sm">Submit For Verification</button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        modalEl = document.getElementById('newAchModal');
    }

    const bsModal = new bootstrap.Modal(modalEl);
    bsModal.show();
}

function submitNewAchievement(e) {
    e.preventDefault();
    const stored = sessionStorage.getItem('ams_user');
    const user = stored ? JSON.parse(stored) : { name: 'Aarav Mehta', prn: 'STU2024001', department: 'Computer Science' };

    const newObj = {
        id: `ACH-${Math.floor(100 + Math.random() * 900)}`,
        studentName: user.name,
        prn: user.prn,
        title: document.getElementById('achTitle').value,
        category: document.getElementById('achCategory').value,
        date: document.getElementById('achDate').value,
        status: 'Pending',
        department: user.department || 'Computer Science',
        issuer: document.getElementById('achIssuer').value,
        description: document.getElementById('achDesc').value || 'Certificate submitted for verification.'
    };

    sampleAchievements.unshift(newObj);

    const modalEl = document.getElementById('newAchModal');
    const bsModal = bootstrap.Modal.getInstance(modalEl);
    if (bsModal) bsModal.hide();

    renderDashboardForUser(user);
}

function viewCertificateDetails(id) {
    const item = sampleAchievements.find(a => a.id === id);
    if (!item) return;

    alert(`[OFFICIAL VERIFIED CERTIFICATE]\n\nID: ${item.id}\nStudent: ${item.studentName}\nTitle: ${item.title}\nCategory: ${item.category}\nStatus: ${item.status}\nIssued By: ${item.issuer}\nDate: ${item.date}`);
}

function exportAdminReport() {
    alert("Exporting System Achievement Report (PDF / CSV format)... Download initialized!");
}
