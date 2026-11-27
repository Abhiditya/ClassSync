// Faculty Dashboard JavaScript
// API calls use relative paths — no base URL needed

document.addEventListener('DOMContentLoaded', function() {
    if (!checkAuth()) return;
    
    const user = getUser();
    if (user.role !== 'FACULTY' && user.role !== 'ADMIN') {
        window.location.href = "/login.html";
        return;
    }
    
    // Update user info in sidebar
    const userNameEl = document.querySelector('.user-name');
    const userAvatarEl = document.querySelector('.user-avatar');
    if (userNameEl) userNameEl.textContent = user.name;
    if (userAvatarEl) userAvatarEl.textContent = user.name.charAt(0).toUpperCase();
    
    // Load all faculty data
    loadFacultyTimetable();
    loadMySubjects();
    loadLeaveHistory();
    loadNotifications();

    // Wire leave request form (faculty-leave.html)
    const leaveForm = document.getElementById('leaveForm');
    if (leaveForm) {
        leaveForm.addEventListener('submit', submitLeaveRequest);
    }
});

async function loadFacultyTimetable() {
    try {
        const data = await apiCall(`/api/faculty/timetable`);
        
        // Update header info
        const subheader = document.querySelector('.subheader');
        if (subheader && data.faculty) {
            const dept = data.faculty.department || 'Department';
            const hours = data.totalHours || 0;
            const status = data.loadStatus || 'Balanced';
            
            let statusClass = 'balanced';
            if (status === 'OVERLOADED') statusClass = 'overloaded';
            if (status === 'UNDERUSED') statusClass = 'underused';
            
            subheader.innerHTML = `${dept} • ${hours} hours this week • <span class="status-badge ${statusClass.toLowerCase()}">${status}</span>`;
        }
        
        // Render slots in timetable grid if container exists
        const timetableContainer = document.getElementById('timetableGrid');
        if (timetableContainer && data.slots) {
            renderTimetableSlots(timetableContainer, data.slots);
        }
        
    } catch (error) {
        console.error('Failed to load faculty timetable:', error);
    }
}

function renderTimetableSlots(container, slots) {
    // Group slots by day
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const timeSlots = ['9:00 - 10:00', '10:00 - 11:00', '11:00 - 12:00', '13:00 - 14:00', '14:00 - 15:00', '15:00 - 16:00'];
    
    let html = '<table class="timetable-table"><thead><tr><th>Time</th>';
    days.forEach(day => html += `<th>${day}</th>`);
    html += '</tr></thead><tbody>';
    
    timeSlots.forEach((time, index) => {
        html += `<tr><td class="time-slot">${time}</td>`;
        days.forEach(day => {
            const slot = slots.find(s => s.day === day && s.timeSlotIndex === index);
            if (slot) {
                html += `<td class="slot ${slot.type.toLowerCase()}">${slot.subject.name}<br><small>${slot.room.name}</small></td>`;
            } else {
                html += `<td class="slot free">-</td>`;
            }
        });
        html += '</tr>';
    });
    
    html += '</tbody></table>';
    container.innerHTML = html;
}

async function loadMySubjects() {
    const tbody = document.getElementById('subjectsTableBody');
    if (!tbody) return;
    try {
        const subjects = await apiCall(`/api/faculty/subjects`);
        tbody.innerHTML = !subjects || subjects.length === 0
            ? `<tr><td colspan="6" style="text-align:center;color:var(--text-secondary);padding:2rem">No subjects assigned.</td></tr>`
            : subjects.map(s => {
                const facultyNames = s.faculty && s.faculty.length > 0
                    ? s.faculty.map(f => f.name).join(', ') : '—';
                const typeBadge = s.type === 'THEORY' ? 'badge-blue' : s.type === 'LAB' ? 'badge-green' : 'badge-purple';
                return `<tr>
                    <td>${s.code}</td>
                    <td>${s.name}</td>
                    <td><span class="badge ${typeBadge}">${s.type}</span></td>
                    <td>${s.sessionsPerWeek}</td>
                    <td>${s.department || '—'}</td>
                    <td>${facultyNames}</td>
                </tr>`;
            }).join('');
    } catch (error) {
        console.error('Failed to load subjects:', error);
    }
}

async function loadLeaveHistory() {
    const container = document.querySelector('.notifications-list');
    if (!container) return;
    try {
        const leaves = await apiCall(`/api/faculty/leaves`);
        if (!leaves || leaves.length === 0) {
            container.innerHTML = '<p class="notification-text">No leave requests yet.</p>';
            return;
        }
        container.innerHTML = leaves.map(l => {
            const date = l.leaveDate ? new Date(l.leaveDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
            const cls = l.status === 'APPROVED' ? 'success' : l.status === 'REJECTED' ? 'error' : 'warning';
            const icon = l.status === 'APPROVED' ? '✓' : l.status === 'REJECTED' ? '✕' : '⏳';
            const sub = l.substitute ? `Substitute: ${l.substitute.name}` :
                l.status === 'PENDING' ? 'Awaiting admin approval' : l.status;
            return `<div class="notification-item ${cls}">
                <div class="notification-icon">${icon}</div>
                <div class="notification-content">
                    <p class="notification-title">${l.status} — ${l.reason || 'Leave'}</p>
                    <p class="notification-text">${date}</p>
                    <span class="notification-time">${sub}</span>
                </div>
            </div>`;
        }).join('');
    } catch (error) {
        console.error('Failed to load leave history:', error);
    }
}

async function loadNotifications() {
    try {
        const notifications = await apiCall(`/api/faculty/notifications`);
        const container = document.getElementById('notificationsList');
        if (container && notifications) {
            container.innerHTML = notifications.map(n => `
                <div class="notification-item ${n.read ? 'read' : 'unread'}">
                    <div class="notification-content">
                        <p class="notification-title">${n.title}</p>
                        <p class="notification-text">${n.message}</p>
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Failed to load notifications:', error);
    }
}

// Leave request function for faculty-leave.html
async function submitLeaveRequest(event) {
    event.preventDefault();
    
    const leaveDate = document.getElementById('leaveDate').value;
    const reason = document.getElementById('leaveReason').value;
    const details = document.querySelector('textarea')?.value || '';
    
    if (!leaveDate || !reason) {
        alert('Please fill in all required fields');
        return;
    }
    
    try {
        const response = await apiCall(`/api/faculty/leaves`, {
            method: 'POST',
            body: JSON.stringify({
                leaveDate: leaveDate,
                reason: reason,
                details: details
            })
        });
        
        alert('Leave request submitted successfully!');
        document.getElementById('leaveForm')?.reset();
    } catch (error) {
        console.error('Failed to submit leave request:', error);
        alert('Failed to submit leave request. Please try again.');
    }
}
