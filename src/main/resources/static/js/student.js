// Student Dashboard JavaScript
// API calls use relative paths — no base URL needed
let currentViewMode = 'week'; // week, day, month

document.addEventListener('DOMContentLoaded', function() {
    if (!checkAuth()) return;
    
    const user = getUser();
    if (user.role !== 'STUDENT' && user.role !== 'ADMIN') {
        window.location.href = "/login.html";
        return;
    }
    
    // Update user info in sidebar
    const userNameEl = document.querySelector('.user-name');
    const userAvatarEl = document.querySelector('.user-avatar');
    if (userNameEl) userNameEl.textContent = user.name;
    if (userAvatarEl) userAvatarEl.textContent = user.name.charAt(0).toUpperCase();
    
    // Load all student data
    loadStudentTimetable();
    loadSubjects();
    loadNotifications();
    
    // Setup view mode toggles
    setupViewModeToggles();
});

async function loadStudentTimetable() {
    try {
        const data = await apiCall(`/api/student/timetable`);
        
        // Update batch info
        const subheader = document.querySelector('.subheader');
        if (subheader && data.batch) {
            subheader.textContent = `${data.batch.name} • 5th Semester`;
        }
        
        // Render slots in timetable grid
        const timetableContainer = document.getElementById('timetableGrid');
        if (timetableContainer && data.slots) {
            renderStudentTimetable(timetableContainer, data.slots, currentViewMode);
        }
        
    } catch (error) {
        console.error('Failed to load student timetable:', error);
    }
}

function renderStudentTimetable(container, slots, viewMode) {
    if (viewMode === 'day') {
        renderDayView(container, slots);
    } else if (viewMode === 'week') {
        renderWeekView(container, slots);
    } else {
        renderMonthView(container, slots);
    }
}

function renderWeekView(container, slots) {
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

function renderDayView(container, slots) {
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    const daySlots = slots.filter(s => s.day === today);
    
    let html = `<h3>Today's Schedule - ${today}</h3>`;
    if (daySlots.length === 0) {
        html += '<p>No classes scheduled for today.</p>';
    } else {
        html += '<div class="day-schedule">';
        daySlots.forEach(slot => {
            html += `
                <div class="class-card ${slot.type.toLowerCase()}">
                    <div class="class-time">${getTimeFromIndex(slot.timeSlotIndex)}</div>
                    <div class="class-info">
                        <h4>${slot.subject.name}</h4>
                        <p>${slot.room.name} • ${slot.faculty ? slot.faculty.name : 'TBA'}</p>
                    </div>
                </div>
            `;
        });
        html += '</div>';
    }
    container.innerHTML = html;
}

function renderMonthView(container, slots) {
    container.innerHTML = '<p>Month view is under development. Please use Week or Day view.</p>';
}

function getTimeFromIndex(index) {
    const times = ['9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM'];
    return times[index] || 'TBA';
}

async function loadSubjects() {
    try {
        const subjects = await apiCall(`/api/student/subjects`);
        const tableBody = document.getElementById('subjectsTableBody');
        if (tableBody) {
            tableBody.innerHTML = !subjects || subjects.length === 0
                ? `<tr><td colspan="6" style="text-align:center;color:var(--text-secondary);padding:2rem">No subjects enrolled.</td></tr>`
                : subjects.map(s => {
                    const facultyNames = s.faculty && s.faculty.length > 0
                        ? [...s.faculty].map(f => f.name).join(', ') : '—';
                    const typeBadge = s.type === 'THEORY' ? 'badge-blue' : s.type === 'LAB' ? 'badge-green' : 'badge-purple';
                    return `<tr>
                        <td>${s.code}</td>
                        <td>${s.name}</td>
                        <td><span class="badge ${typeBadge}">${s.type}</span></td>
                        <td>—</td>
                        <td>${facultyNames}</td>
                        <td>${s.sessionsPerWeek}</td>
                    </tr>`;
                }).join('');
            return;
        }
        const container = document.getElementById('subjectsList');
        if (container && subjects) {
            container.innerHTML = subjects.map(s => `
                <div class="subject-card">
                    <h4>${s.name}</h4>
                    <p>${s.code} • ${s.sessionsPerWeek} sessions/week</p>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Failed to load subjects:', error);
    }
}

async function loadNotifications() {
    try {
        const notifications = await apiCall(`/api/student/notifications`);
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

function setupViewModeToggles() {
    const toggles = document.querySelectorAll('.view-toggle');
    toggles.forEach(toggle => {
        toggle.addEventListener('click', function() {
            toggles.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            currentViewMode = this.dataset.mode;
            loadStudentTimetable();
        });
    });
}

function exportToPDF() {
    alert('Export to PDF feature - will be implemented with backend API');
}

function exportToICal() {
    alert('Export to iCal feature - will be implemented with backend API');
}
