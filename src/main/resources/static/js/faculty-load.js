// Faculty Load Management JavaScript
// API calls use relative paths — no base URL needed
let allFacultyData = [];
let currentDepartmentFilter = 'All Departments';
let currentLeaveFilter = 'All';

document.addEventListener('DOMContentLoaded', function() {
    if (!checkAuth()) return;
    
    const user = getUser();
    if (user.role !== 'ADMIN') {
        window.location.href = "/login.html";
        return;
    }
    
    // Update user info in sidebar
    const userNameEl = document.querySelector('.user-name');
    const userAvatarEl = document.querySelector('.user-avatar');
    if (userNameEl) userNameEl.textContent = user.name;
    if (userAvatarEl) userAvatarEl.textContent = user.name.charAt(0).toUpperCase();
    
    // Load faculty workload data
    loadFacultyWorkload();
    loadLeaveRequests();
    
    // Setup event listeners
    setupEventListeners();
});

async function loadFacultyWorkload() {
    try {
        const data = await apiCall(`/api/admin/faculty-load`);
        window.__departmentWorkload = data.departmentWorkload || {};
        const faculty = (data.facultyLoads || []).map(f => ({
            id: f.facultyId,
            name: f.name,
            department: f.department,
            weeklyHours: f.hours || 0,
            isOnLeave: false,
            subjectsCount: 0,
            classesPerWeek: f.hours || 0
        }));
        allFacultyData = faculty;
        renderFacultyList(faculty);
        updateStatsCards(faculty);
        loadDepartmentStats();
    } catch (error) {
        console.error('Failed to load faculty workload:', error);
        // Show fallback data
        showFallbackFacultyData();
    }
}

function renderFacultyList(faculty) {
    const container = document.querySelector('.faculty-load-list');
    if (!container) return;
    
    // Apply department filter
    const filteredFaculty = currentDepartmentFilter === 'All Departments' 
        ? faculty 
        : faculty.filter(f => f.department === currentDepartmentFilter);
    
    container.innerHTML = filteredFaculty.map(f => {
        const workloadPercent = (f.weeklyHours / 22) * 100; // Max 22 hours
        let statusClass = 'balanced';
        let statusText = 'Balanced';
        let actionButton = '';
        
        if (f.weeklyHours > 22) {
            statusClass = 'overloaded';
            statusText = 'Overloaded';
            actionButton = `<button class="btn btn-sm btn-warning" onclick="redistributeLoad(${f.id})">Redistribute</button>`;
        } else if (f.weeklyHours < 10) {
            statusClass = 'underused';
            statusText = 'Underused';
            actionButton = `<button class="btn btn-sm btn-primary" onclick="assignMoreSubjects(${f.id})">Assign Subjects</button>`;
        }
        
        const initials = f.name.split(' ').map(n => n[0]).join('').toUpperCase();
        
        return `
            <div class="faculty-load-item ${statusClass}">
                <div class="faculty-info">
                    <div class="faculty-avatar">${initials}</div>
                    <div class="faculty-details">
                        <h4>${f.name}</h4>
                        <p>${f.department} Department</p>
                        <small>${f.subjectsCount || 0} subjects • ${f.classesPerWeek || 0} classes/week</small>
                    </div>
                </div>
                <div class="load-bar-container">
                    <div class="load-bar ${statusClass === 'overloaded' ? 'red' : statusClass === 'underused' ? 'amber' : 'green'}" style="width: ${Math.min(workloadPercent, 100)}%">
                        <span>${f.weeklyHours || 0} hrs</span>
                    </div>
                </div>
                <span class="load-badge ${statusClass}">${statusText}</span>
                ${actionButton}
            </div>
        `;
    }).join('');
}

function updateStatsCards(faculty) {
    const totalFaculty = faculty.length;
    const avgHours = faculty.reduce((sum, f) => sum + (f.weeklyHours || 0), 0) / totalFaculty;
    const overloaded = faculty.filter(f => f.weeklyHours > 22).length;
    const onLeave = faculty.filter(f => f.isOnLeave).length;
    
    // Update stat cards
    const statCards = document.querySelectorAll('.stats-grid .stat-card');
    if (statCards.length >= 4) {
        statCards[0].querySelector('h3').textContent = totalFaculty;
        statCards[1].querySelector('h3').textContent = Math.round(avgHours) + ' hrs';
        statCards[2].querySelector('h3').textContent = overloaded;
        statCards[3].querySelector('h3').textContent = onLeave;
    }
}

async function loadLeaveRequests() {
    try {
        const leaves = await apiCall(`/api/admin/leaves`);
        renderLeaveRequests(leaves);
    } catch (error) {
        console.error('Failed to load leave requests:', error);
        // Show fallback data
        showFallbackLeaveData();
    }
}

function renderLeaveRequests(leaves) {
    const container = document.querySelector('.data-table tbody');
    if (!container) return;
    
    // Apply leave filter
    const filteredLeaves = currentLeaveFilter === 'All' 
        ? leaves 
        : leaves.filter(l => l.status === currentLeaveFilter);
    
    container.innerHTML = filteredLeaves.map(leave => {
        const statusClass = leave.status.toLowerCase();
        return `
            <tr>
                <td>${leave.faculty?.name || 'Unknown'}</td>
                <td>${leave.faculty?.department || 'N/A'}</td>
                <td>${leave.leaveDate}</td>
                <td>${leave.reason}</td>
                <td><span class="badge badge-${statusClass}">${leave.status}</span></td>
                <td>
                    ${leave.status === 'PENDING' ? `
                        <button class="btn btn-sm btn-success" onclick="approveLeave(${leave.id})">Approve</button>
                        <button class="btn btn-sm btn-danger" onclick="rejectLeave(${leave.id})">Reject</button>
                    ` : leave.substitute?.name || '-'}
                </td>
                <td>
                    ${leave.status === 'PENDING' ? `
                        <button class="btn btn-sm btn-text" onclick="assignSubstitute(${leave.id})">Assign Substitute</button>
                    ` : '-'}
                </td>
            </tr>
        `;
    }).join('');
}

async function approveLeave(id) {
    try {
        await apiCall(`/api/admin/leaves/${id}/approve`, {
            method: 'POST',
            body: JSON.stringify({})
        });
        
        loadLeaveRequests();
        loadFacultyWorkload();
        alert('Leave request approved!');
    } catch (error) {
        console.error('Failed to approve leave:', error);
        alert('Failed to approve leave');
    }
}

async function rejectLeave(id) {
    try {
        await apiCall(`/api/admin/leaves/${id}/reject`, {
            method: 'POST'
        });
        
        loadLeaveRequests();
        loadFacultyWorkload();
        alert('Leave request rejected!');
    } catch (error) {
        console.error('Failed to reject leave:', error);
        alert('Failed to reject leave');
    }
}

async function assignSubstitute(leaveId) {
    try {
        const availableFaculty = allFacultyData.filter(f => !f.isOnLeave && f.weeklyHours < 20);
        
        if (availableFaculty.length === 0) {
            alert('No available faculty found for substitution.');
            return;
        }
        
        const facultyList = availableFaculty.map(f => 
            `${f.name} (${f.department}) - Current load: ${f.weeklyHours}hrs`
        ).join('\n');
        
        const selectedFaculty = prompt(`Available faculty for substitution:\n\n${facultyList}\n\nEnter faculty name:`);
        
        if (selectedFaculty) {
            const faculty = availableFaculty.find(f => f.name === selectedFaculty);
            if (faculty) {
                // Approving with a substituteId assigns the substitute in one step
                await apiCall(`/api/admin/leaves/${leaveId}/approve`, {
                    method: 'POST',
                    body: JSON.stringify({ substituteId: faculty.id })
                });

                loadLeaveRequests();
                alert('Leave approved with substitute assigned.');
            }
        }
    } catch (error) {
        console.error('Failed to assign substitute:', error);
        alert('Failed to assign substitute');
    }
}

function setupEventListeners() {
    // Department filter
    const departmentSelect = document.querySelector('.form-select');
    if (departmentSelect) {
        departmentSelect.addEventListener('change', (e) => {
            currentDepartmentFilter = e.target.value;
            renderFacultyList(allFacultyData);
        });
    }
    
    // Leave request tabs
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            tabBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentLeaveFilter = e.target.textContent;
            loadLeaveRequests();
        });
    });
}

function loadDepartmentStats() {
    const workload = window.__departmentWorkload || {};
    const counts = {};
    allFacultyData.forEach(f => {
        counts[f.department] = (counts[f.department] || 0) + 1;
    });
    const stats = {};
    Object.keys(workload).forEach(dept => {
        const count = counts[dept] || 0;
        stats[dept] = {
            facultyCount: count,
            avgHours: count > 0 ? Math.round(workload[dept] / count) : 0
        };
    });

    // Update chart if Chart.js is available
    if (window.Chart && document.getElementById('departmentChart')) {
        updateDepartmentChart(stats);
    }
}

async function redistributeLoad(facultyId) {
    alert('Automatic load redistribution is not supported yet. Please reassign subjects manually via the Input Wizard.');
}

async function assignMoreSubjects(facultyId) {
    try {
        const faculty = allFacultyData.find(f => f.id === facultyId);
        if (!faculty) return;
        
        alert(`Assign more subjects functionality for ${faculty.name}. This would open a modal to select subjects to assign.`);
    } catch (error) {
        console.error('Failed to assign subjects:', error);
    }
}

function showFallbackFacultyData() {
    const container = document.querySelector('.faculty-load-list');
    if (!container) return;
    
    container.innerHTML = `
        <div class="faculty-load-item balanced">
            <div class="faculty-info">
                <div class="faculty-avatar">AS</div>
                <div class="faculty-details">
                    <h4>Dr. A. Sharma</h4>
                    <p>CSE Department</p>
                    <small>4 subjects • 12 classes/week</small>
                </div>
            </div>
            <div class="load-bar-container">
                <div class="load-bar green" style="width: 72%">
                    <span>18 hrs</span>
                </div>
            </div>
            <span class="load-badge balanced">Balanced</span>
        </div>
    `;
}

function showFallbackLeaveData() {
    const container = document.querySelector('.data-table tbody');
    if (!container) return;
    
    container.innerHTML = `
        <tr>
            <td>Dr. R. Kumar</td>
            <td>ECE</td>
            <td>2024-10-15</td>
            <td>Medical leave</td>
            <td><span class="badge badge-pending">PENDING</span></td>
            <td>-</td>
            <td>-</td>
        </tr>
    `;
}

function updateDepartmentChart(stats) {
    const ctx = document.getElementById('departmentChart');
    if (!ctx) return;
    
    new Chart(ctx.getContext('2d'), {
        type: 'bar',
        data: {
            labels: Object.keys(stats),
            datasets: [{
                label: 'Faculty Count',
                data: Object.values(stats).map(s => s.facultyCount),
                backgroundColor: '#4F46E5'
            }, {
                label: 'Avg Hours',
                data: Object.values(stats).map(s => s.avgHours),
                backgroundColor: '#818CF8'
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// Faculty info dialog functions
function showFacultyInfo(section) {
    const dialog = document.getElementById('facultyDialog');
    const dialogBox = dialog.querySelector('.dialog-box');
    const title = document.getElementById('facultyDialogTitle');
    const content = document.getElementById('facultyDialogContent');
    
    // Remove all color classes first
    dialogBox.classList.remove('blue-dialog', 'green-dialog', 'purple-dialog', 'red-dialog');
    
    const sectionData = {
        'total-faculty': {
            title: '👨‍🏫 Total Faculty Overview',
            color: 'blue-dialog',
            content: `
                <div class="info-section">
                    <h4>Faculty Summary</h4>
                    <p><strong>Total:</strong> ${allFacultyData.length} faculty members</p>
                </div>
                <div class="stat-detail-grid">
                    <div class="stat-detail-item">
                        <span class="value">12</span>
                        <span class="label">CSE Department</span>
                    </div>
                    <div class="stat-detail-item">
                        <span class="value">8</span>
                        <span class="label">ECE Department</span>
                    </div>
                    <div class="stat-detail-item">
                        <span class="value">6</span>
                        <span class="label">ME Department</span>
                    </div>
                    <div class="stat-detail-item">
                        <span class="value">5</span>
                        <span class="label">CE Department</span>
                    </div>
                </div>
            `
        },
        'average-load': {
            title: '📊 Average Workload Analysis',
            color: 'green-dialog',
            content: `
                <div class="info-section">
                    <h4>Workload Distribution</h4>
                    <p><strong>Average:</strong> 16 hours per week</p>
                    <p><strong>Standard:</strong> 22 hours maximum per week</p>
                </div>
                <div class="info-section">
                    <h4>Load Categories</h4>
                    <ul class="info-list">
                        <li><strong>Underloaded:</strong> &lt; 10 hours/week</li>
                        <li><strong>Balanced:</strong> 10-22 hours/week</li>
                        <li><strong>Overloaded:</strong> &gt; 22 hours/week</li>
                    </ul>
                </div>
            `
        },
        'overloaded': {
            title: '⚠️ Overloaded Faculty',
            color: 'red-dialog',
            content: `
                <div class="info-section">
                    <h4>Critical Workload Issues</h4>
                    <p>3 faculty members are currently overloaded</p>
                </div>
                <div class="info-section">
                    <h4>Recommended Actions</h4>
                    <ul class="info-list">
                        <li>Redistribute some classes to underloaded faculty</li>
                        <li>Consider hiring additional faculty</li>
                        <li>Review subject assignments</li>
                    </ul>
                </div>
            `
        },
        'on-leave': {
            title: '📝 Faculty on Leave',
            color: 'purple-dialog',
            content: `
                <div class="info-section">
                    <h4>Current Leave Status</h4>
                    <p>3 faculty members are on leave today</p>
                </div>
                <div class="info-section">
                    <h4>Substitute Coverage</h4>
                    <p>2 substitutes have been assigned to cover classes</p>
                    <p>1 class remains uncovered - requires attention</p>
                </div>
            `
        },
        'substitutes': {
            title: '🔄 Substitute Management',
            color: 'green-dialog',
            content: `
                <div class="info-section">
                    <h4>Active Substitutes</h4>
                    <p>2 faculty members are covering classes today</p>
                </div>
                <div class="info-section">
                    <h4>Substitute Assignments</h4>
                    <ul class="info-list">
                        <li>Prof. Ananya Singh covering Dr. Ramesh Kumar</li>
                        <li>Dr. Vikram Patel covering Prof. Priya Sharma</li>
                    </ul>
                </div>
            `
        }
    };
    
    const data = sectionData[section];
    if (data) {
        title.textContent = data.title;
        content.innerHTML = data.content;
        dialogBox.classList.add(data.color);
        dialog.classList.add('active');
    }
}

function closeFacultyDialog() {
    const dialog = document.getElementById('facultyDialog');
    dialog.classList.remove('active');
}
