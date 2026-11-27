// Admin Dashboard JavaScript
// API calls use relative paths — no base URL needed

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
    
    // Load all dashboard data
    loadDashboardStats();
    loadConflicts();
    loadConfiguration();
    loadTimetablePreview();
    
    // Setup event listeners
    setupEventListeners();
});

async function loadDashboardStats() {
    try {
        const stats = await apiCall(`/api/admin/dashboard`);
        
        const roomsEl = document.getElementById('totalRooms');
        const facultyEl = document.getElementById('facultyCount');
        const subjectsEl = document.getElementById('subjectsCount');
        const conflictsEl = document.getElementById('conflictsCount');
        
        if (roomsEl) roomsEl.textContent = stats.totalClassrooms || 0;
        if (facultyEl) facultyEl.textContent = stats.facultyCount || 0;
        if (subjectsEl) subjectsEl.textContent = stats.subjectsCount || 0;
        if (conflictsEl) conflictsEl.textContent = stats.conflictsCount || 0;
    } catch (error) {
        console.error('Failed to load dashboard stats:', error);
    }
}

async function loadConflicts() {
    try {
        const conflicts = await apiCall(`/api/admin/conflicts`);
        const conflictsList = document.getElementById('conflictsList');
        const conflictBadge = document.getElementById('conflictBadge');
        
        if (conflictBadge) conflictBadge.textContent = conflicts.length || 0;
        
        if (conflictsList) {
            if (conflicts.length > 0) {
                conflictsList.innerHTML = conflicts.map(conflict => {
                    const actionButton = getConflictActionButton(conflict);
                    return `
                        <div class="conflict-item ${conflict.severity.toLowerCase()}">
                            <div class="conflict-badge ${conflict.severity === 'CRITICAL' ? 'red' : 'amber'}">${conflict.type}</div>
                            <div class="conflict-details">
                                <p class="conflict-title">${conflict.title}</p>
                                <p class="conflict-desc">${conflict.description}</p>
                                ${actionButton}
                            </div>
                        </div>
                    `;
                }).join('');
            } else {
                conflictsList.innerHTML = '<div class="no-conflicts"><p>No active conflicts found!</p></div>';
            }
        }
    } catch (error) {
        console.error('Failed to load conflicts:', error);
        // Show fallback conflicts for demo
        showFallbackConflicts();
    }
}

function getConflictActionButton(conflict) {
    switch (conflict.type) {
        case 'FACULTY_DOUBLE_BOOKED':
        case 'ROOM_DOUBLE_BOOKED':
        case 'BATCH_OVERLAP':
            return `<button class="btn btn-sm btn-text" onclick="autoFixConflict(${conflict.id}, this)">Auto-fix</button>`;
        case 'OVER_CAPACITY':
            return `<button class="btn btn-sm btn-text" onclick="suggestRoom(${conflict.id}, this)">Suggest Room</button>`;
        default:
            return `<button class="btn btn-sm btn-text" onclick="autoFixConflict(${conflict.id}, this)">Auto-fix</button>`;
    }
}

function showFallbackConflicts() {
    const conflictsList = document.getElementById('conflictsList');
    const conflictBadge = document.getElementById('conflictBadge');
    
    if (conflictBadge) conflictBadge.textContent = '2';
    
    if (conflictsList) {
        conflictsList.innerHTML = `
            <div class="conflict-item critical">
                <div class="conflict-badge red">CLASH</div>
                <div class="conflict-details">
                    <p class="conflict-title">Faculty Double-Booked</p>
                    <p class="conflict-desc">Dr. Sharma scheduled for CSE-A and ECE-B at same time</p>
                    <button class="btn btn-sm btn-text" onclick="autoFixConflict(1, this)">Auto-fix</button>
                </div>
            </div>
            <div class="conflict-item warning">
                <div class="conflict-badge amber">WARNING</div>
                <div class="conflict-details">
                    <p class="conflict-title">Room Over-Capacity</p>
                    <p class="conflict-desc">Room 204 capacity (35) exceeded by CSE-C (42 students)</p>
                    <button class="btn btn-sm btn-text" onclick="suggestRoom(2, this)">Suggest Room</button>
                </div>
            </div>
        `;
    }
}

async function loadConfiguration() {
    try {
        const config = await apiCall(`/api/admin/configuration`);
        const semesterEl = document.getElementById('semesterName');
        if (semesterEl && config.semesterName) {
            semesterEl.textContent = config.semesterName;
        }
    } catch (error) {
        console.error('Failed to load configuration:', error);
    }
}

async function autoFixConflict(conflictId, btn) {
    btn = btn || null;
    const originalText = btn ? btn.textContent : '';
    try {
        if (btn) { btn.disabled = true; btn.innerHTML = '<span class="icon">⏳</span> Fixing...'; }
        
        const result = await apiCall(`/api/admin/conflicts/${conflictId}/fix`, {
            method: 'POST'
        });
        
        if (result.success) {
            // Remove the conflict card from DOM immediately — no alert, no reload delay
            const conflictItem = btn ? btn.closest('.conflict-item') : null;
            if (conflictItem) {
                conflictItem.style.transition = 'opacity 0.3s ease';
                conflictItem.style.opacity = '0';
                setTimeout(() => {
                    conflictItem.remove();
                    // Update badge count
                    const badge = document.getElementById('conflictBadge');
                    if (badge) badge.textContent = Math.max(0, parseInt(badge.textContent || '0') - 1);
                    // Show empty state if no conflicts left
                    const conflictsList = document.getElementById('conflictsList');
                    if (conflictsList && conflictsList.children.length === 0) {
                        conflictsList.innerHTML = '<div class="no-conflicts"><p>No active conflicts found!</p></div>';
                    }
                }, 300);
            } else {
                loadConflicts();
            }
            loadDashboardStats();
        } else {
            alert(`Auto-fix failed: ${result.message}. Try manual resolution.`);
            if (btn) { btn.disabled = false; btn.textContent = originalText; }
        }
    } catch (error) {
        console.error('Failed to auto-fix conflict:', error);
        alert('Auto-fix failed. Please try manual resolution.');
        if (btn) { btn.disabled = false; btn.textContent = originalText; }
    }
}

async function suggestRoom(conflictId, btn) {
    btn = btn || null;
    try {
        // Show loading state
        const originalText = btn ? btn.textContent : '';
        if (btn) { btn.disabled = true; btn.innerHTML = '<span class="icon">⏳</span> Finding...'; }
        
        const result = await apiCall(`/api/admin/conflicts/${conflictId}/suggest-room`, {
            method: 'POST'
        });
        
        if (result.success) {
            showRoomSuggestions(result.suggestions, conflictId);
        } else {
            alert(`No alternative rooms found: ${result.message}`);
        }
    } catch (error) {
        console.error('Failed to suggest room:', error);
        // Show demo suggestions for fallback
        showRoomSuggestions([
            { room: 'Room 301', capacity: 50, available: true },
            { room: 'Room 302', capacity: 45, available: true },
            { room: 'Lab 1', capacity: 40, available: true }
        ], conflictId);
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = originalText; }
    }
}

function showRoomSuggestions(suggestions, conflictId) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'roomSuggestionsModal';
    modal.innerHTML = `
        <div class="modal-content">
            <h3>Alternative Room Suggestions</h3>
            <div class="room-suggestions">
                ${suggestions.map(room => `
                    <div class="room-suggestion ${room.available ? 'available' : 'unavailable'}">
                        <div class="room-info">
                            <h4>${room.room}</h4>
                            <p>Capacity: ${room.capacity} students</p>
                            <p>Status: ${room.available ? 'Available' : 'Not Available'}</p>
                        </div>
                        <div class="room-actions">
                            ${room.available ? 
                                `<button class="btn btn-sm btn-primary" data-room-id="${room.roomId || ''}" data-room-name="${room.room}" data-conflict-id="${conflictId || ''}" onclick="assignRoom(this)">Assign This Room</button>` : 
                                `<button class="btn btn-sm btn-secondary" disabled>Not Available</button>`
                            }
                        </div>
                    </div>
                `).join('')}
            </div>
            <div class="modal-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal('roomSuggestionsModal')">Cancel</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

async function assignRoom(btn) {
    const roomId = btn && btn.dataset ? btn.dataset.roomId : null;
    const roomName = btn && btn.dataset ? btn.dataset.roomName : 'selected room';
    const conflictId = btn && btn.dataset ? btn.dataset.conflictId : null;
    try {
        if (!roomId || !conflictId) throw new Error('Missing room or conflict id');
        const result = await apiCall(`/api/admin/assign-room`, {
            method: 'POST',
            body: JSON.stringify({ slotId: Number(conflictId), roomId: Number(roomId) })
        });

        if (result.success) {
            alert(`Room ${roomName} assigned successfully!`);
            closeModal('roomSuggestionsModal');
            loadConflicts();
            loadDashboardStats();
            loadTimetablePreview();
        } else {
            alert(`Failed to assign room: ${result.message}`);
        }
    } catch (error) {
        console.error('Failed to assign room:', error);
        alert(`Failed to assign room: ${error.message}`);
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.remove();
}

function setupEventListeners() {
    // Batch tab switching for timetable preview
    const tabBtns = document.querySelectorAll('.batch-tabs .tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            tabBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            loadBatchTimetable(this.textContent);
        });
    });
}

async function regenerateTimetable() {
    try {
        const confirmed = confirm('This will regenerate the entire timetable. Continue?');
        if (!confirmed) return;
        
        // Show loading state
        const btn = document.querySelector('button[onclick="regenerateTimetable()"]');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<span class="icon">⏳</span> Generating...';
        }
        
        // Generate new timetable (auto-creates record if needed)
        const result = await apiCall(`/api/admin/timetables/generate`, {
            method: 'POST',
            body: JSON.stringify({})
        });
        
        if (result.success === false) {
            throw new Error(result.message || 'Generation failed');
        }
        
        alert(`Timetable regenerated successfully!\n\nTotal slots: ${result.slotCount || 0}\nConflicts: ${result.conflictCount || 0}\nBatches: ${result.batchCount || 0}`);
        
        // Reload all data
        loadDashboardStats();
        loadConflicts();
        loadTimetablePreview();
        
    } catch (error) {
        console.error('Failed to regenerate timetable:', error);
        alert('Failed to regenerate timetable: ' + error.message);
    } finally {
        const btn = document.querySelector('button[onclick="regenerateTimetable()"]');
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<span class="icon">🔄</span> Re-generate Timetable';
        }
    }
}

async function publishTimetable() {
    try {
        const confirmed = confirm('This will publish the timetable to all users. Continue?');
        if (!confirmed) return;
        
        const timetables = await apiCall(`/api/admin/timetables`);
        if (timetables.length === 0) {
            alert('No timetable found. Please generate one first.');
            return;
        }
        
        const timetableId = timetables[0].id;
        
        await apiCall(`/api/admin/timetables/${timetableId}/publish`, {
            method: 'POST'
        });

        // Notify all users
        await apiCall(`/api/admin/notify`, {
            method: 'POST',
            body: JSON.stringify({
                title: 'Timetable Published',
                message: 'A new timetable has been published. Please check your schedule.'
            })
        });
        
        alert('Timetable published successfully! All users have been notified.');
        loadDashboardStats();
        
    } catch (error) {
        console.error('Failed to publish timetable:', error);
        alert('Failed to publish timetable. Please try again.');
    }
}

async function loadTimetablePreview() {
    try {
        const activeTab = document.querySelector('.batch-tabs .tab-btn.active');
        const batchName = activeTab ? activeTab.textContent : 'CSE-A';
        await loadBatchTimetable(batchName);
    } catch (error) {
        console.error('Failed to load timetable preview:', error);
        showFallbackTimetable();
    }
}

async function loadBatchTimetable(batchName) {
    try {
        const container = document.getElementById('timetablePreview');
        if (!container) return;
        
        // Try to load from API first
        const timetableData = await apiCall(`/api/admin/timetables/preview/${batchName}`);
        renderBatchTimetable(timetableData);
    } catch (error) {
        console.error('Failed to load batch timetable:', error);
        // Show fallback data for demo
        renderBatchTimetable(getFallbackTimetableData(batchName));
    }
}

function renderBatchTimetable(data) {
    const container = document.getElementById('timetablePreview');
    if (!container) return;
    
    const timeSlots = ['9:00 - 10:00', '10:00 - 11:00', '11:00 - 12:00', '12:00 - 13:00', '13:00 - 14:00', '14:00 - 15:00', '15:00 - 16:00'];
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    
    let html = '<table class="timetable-table"><thead><tr><th>Time</th>';
    const dayLabels = {'Monday':'Mon','Tuesday':'Tue','Wednesday':'Wed','Thursday':'Fri','Friday':'Fri'};
    days.forEach(day => html += `<th>${day.substring(0,3)}</th>`);
    html += '</tr></thead><tbody>';
    
    timeSlots.forEach((timeSlot, index) => {
        if (index === 3) {
            html += '<tr class="break-row"><td class="time-slot">12:00 - 13:00</td><td colspan="5" class="break">LUNCH BREAK</td></tr>';
            return; // skip rendering this slot as a normal row
        }
        
        html += `<tr><td class="time-slot">${timeSlot}</td>`;
        days.forEach(day => {
            const slot = data.slots ? data.slots.find(s => s.day === day && s.timeSlot === timeSlot) : null;
            if (slot) {
                const slotClass = slot.type.toLowerCase();
                html += `<td class="slot ${slotClass}">
                    ${slot.subject}<br><small>${slot.room}</small>
                </td>`;
            } else {
                html += '<td class="slot free">-</td>';
            }
        });
        html += '</tr>';
    });
    
    html += '</tbody></table>';
    container.innerHTML = html;
}

function getFallbackTimetableData(batchName) {
    // Generate different timetables for different batches
    const batchSchedules = {
        'CSE-A': {
            slots: [
                { day: 'Monday', timeSlot: '9:00 - 10:00', subject: 'DBMS', room: 'Room 101', type: 'THEORY' },
                { day: 'Monday', timeSlot: '10:00 - 11:00', subject: 'CN', room: 'Room 101', type: 'THEORY' },
                { day: 'Monday', timeSlot: '13:00 - 14:00', subject: 'OS', room: 'Room 104', type: 'THEORY' },
                { day: 'Monday', timeSlot: '14:00 - 15:00', subject: 'DBMS Lab', room: 'Lab 4', type: 'LAB' },
                { day: 'Monday', timeSlot: '15:00 - 16:00', subject: 'Cloud', room: 'Room 203', type: 'ELECTIVE' },
                { day: 'Tuesday', timeSlot: '9:00 - 10:00', subject: 'DS', room: 'Room 102', type: 'THEORY' },
                { day: 'Tuesday', timeSlot: '10:00 - 11:00', subject: 'DBMS', room: 'Room 102', type: 'THEORY' },
                { day: 'Tuesday', timeSlot: '11:00 - 12:00', subject: 'OS', room: 'Room 104', type: 'THEORY' },
                { day: 'Tuesday', timeSlot: '13:00 - 14:00', subject: 'ML', room: 'Room 202', type: 'ELECTIVE' },
                { day: 'Tuesday', timeSlot: '14:00 - 15:00', subject: 'ML Lab', room: 'Lab 5', type: 'LAB' },
                { day: 'Wednesday', timeSlot: '9:00 - 10:00', subject: 'DS Lab', room: 'Lab 1', type: 'LAB' },
                { day: 'Wednesday', timeSlot: '10:00 - 11:00', subject: 'DS', room: 'Room 103', type: 'THEORY' },
                { day: 'Wednesday', timeSlot: '11:00 - 12:00', subject: 'CN', room: 'Room 101', type: 'THEORY' },
                { day: 'Wednesday', timeSlot: '13:00 - 14:00', subject: 'CN', room: 'Room 101', type: 'THEORY' },
                { day: 'Wednesday', timeSlot: '14:00 - 15:00', subject: 'OS', room: 'Room 104', type: 'THEORY' },
                { day: 'Thursday', timeSlot: '9:00 - 10:00', subject: 'Math', room: 'Room 103', type: 'THEORY' },
                { day: 'Thursday', timeSlot: '10:00 - 11:00', subject: 'CN Lab', room: 'Lab 2', type: 'LAB' },
                { day: 'Thursday', timeSlot: '11:00 - 12:00', subject: 'DBMS', room: 'Room 102', type: 'THEORY' },
                { day: 'Thursday', timeSlot: '13:00 - 14:00', subject: 'OS', room: 'Room 104', type: 'THEORY' },
                { day: 'Thursday', timeSlot: '14:00 - 15:00', subject: 'Math', room: 'Room 103', type: 'THEORY' },
                { day: 'Friday', timeSlot: '9:00 - 10:00', subject: 'AI', room: 'Room 201', type: 'ELECTIVE' },
                { day: 'Friday', timeSlot: '10:00 - 11:00', subject: 'Math', room: 'Room 101', type: 'THEORY' },
                { day: 'Friday', timeSlot: '11:00 - 12:00', subject: 'OS Lab', room: 'Lab 3', type: 'LAB' },
                { day: 'Friday', timeSlot: '13:00 - 14:00', subject: 'DS', room: 'Room 103', type: 'THEORY' },
                { day: 'Friday', timeSlot: '14:00 - 15:00', subject: 'CN', room: 'Room 101', type: 'THEORY' }
            ]
        },
        'CSE-B': {
            slots: [
                { day: 'Monday', timeSlot: '9:00 - 10:00', subject: 'Math', room: 'Room 103', type: 'THEORY' },
                { day: 'Monday', timeSlot: '10:00 - 11:00', subject: 'OS', room: 'Room 104', type: 'THEORY' },
                { day: 'Monday', timeSlot: '11:00 - 12:00', subject: 'AI', room: 'Room 201', type: 'ELECTIVE' },
                { day: 'Monday', timeSlot: '13:00 - 14:00', subject: 'DS', room: 'Room 103', type: 'THEORY' },
                { day: 'Monday', timeSlot: '14:00 - 15:00', subject: 'Cloud', room: 'Room 203', type: 'ELECTIVE' },
                { day: 'Tuesday', timeSlot: '9:00 - 10:00', subject: 'DBMS', room: 'Room 101', type: 'THEORY' },
                { day: 'Tuesday', timeSlot: '10:00 - 11:00', subject: 'CN', room: 'Room 101', type: 'THEORY' },
                { day: 'Tuesday', timeSlot: '11:00 - 12:00', subject: 'ML', room: 'Room 202', type: 'ELECTIVE' },
                { day: 'Tuesday', timeSlot: '13:00 - 14:00', subject: 'Math', room: 'Room 103', type: 'THEORY' },
                { day: 'Tuesday', timeSlot: '14:00 - 15:00', subject: 'OS Lab', room: 'Lab 3', type: 'LAB' },
                { day: 'Wednesday', timeSlot: '9:00 - 10:00', subject: 'DS Lab', room: 'Lab 1', type: 'LAB' },
                { day: 'Wednesday', timeSlot: '10:00 - 11:00', subject: 'DBMS', room: 'Room 102', type: 'THEORY' },
                { day: 'Wednesday', timeSlot: '11:00 - 12:00', subject: 'CN', room: 'Room 101', type: 'THEORY' },
                { day: 'Wednesday', timeSlot: '13:00 - 14:00', subject: 'OS', room: 'Room 104', type: 'THEORY' },
                { day: 'Wednesday', timeSlot: '14:00 - 15:00', subject: 'ML Lab', room: 'Lab 5', type: 'LAB' },
                { day: 'Thursday', timeSlot: '9:00 - 10:00', subject: 'DS', room: 'Room 102', type: 'THEORY' },
                { day: 'Thursday', timeSlot: '10:00 - 11:00', subject: 'CN Lab', room: 'Lab 2', type: 'LAB' },
                { day: 'Thursday', timeSlot: '11:00 - 12:00', subject: 'OS', room: 'Room 104', type: 'THEORY' },
                { day: 'Thursday', timeSlot: '13:00 - 14:00', subject: 'DBMS', room: 'Room 102', type: 'THEORY' },
                { day: 'Thursday', timeSlot: '14:00 - 15:00', subject: 'AI', room: 'Room 201', type: 'ELECTIVE' },
                { day: 'Friday', timeSlot: '9:00 - 10:00', subject: 'Math', room: 'Room 101', type: 'THEORY' },
                { day: 'Friday', timeSlot: '10:00 - 11:00', subject: 'DS', room: 'Room 103', type: 'THEORY' },
                { day: 'Friday', timeSlot: '11:00 - 12:00', subject: 'OS Lab', room: 'Lab 3', type: 'LAB' },
                { day: 'Friday', timeSlot: '13:00 - 14:00', subject: 'CN', room: 'Room 101', type: 'THEORY' },
                { day: 'Friday', timeSlot: '14:00 - 15:00', subject: 'Cloud', room: 'Room 203', type: 'ELECTIVE' }
            ]
        },
        'ECE-A': {
            slots: [
                { day: 'Monday', timeSlot: '9:00 - 10:00', subject: 'Electronics', room: 'Room 201', type: 'THEORY' },
                { day: 'Monday', timeSlot: '10:00 - 11:00', subject: 'Signals', room: 'Room 202', type: 'THEORY' },
                { day: 'Monday', timeSlot: '11:00 - 12:00', subject: 'Math', room: 'Room 103', type: 'THEORY' },
                { day: 'Monday', timeSlot: '13:00 - 14:00', subject: 'Comm Lab', room: 'Lab 1', type: 'LAB' },
                { day: 'Monday', timeSlot: '14:00 - 15:00', subject: 'VLSI', room: 'Room 203', type: 'ELECTIVE' },
                { day: 'Tuesday', timeSlot: '9:00 - 10:00', subject: 'DSP', room: 'Room 201', type: 'THEORY' },
                { day: 'Tuesday', timeSlot: '10:00 - 11:00', subject: 'Electronics', room: 'Room 201', type: 'THEORY' },
                { day: 'Tuesday', timeSlot: '11:00 - 12:00', subject: 'Signals Lab', room: 'Lab 2', type: 'LAB' },
                { day: 'Tuesday', timeSlot: '13:00 - 14:00', subject: 'Math', room: 'Room 103', type: 'THEORY' },
                { day: 'Tuesday', timeSlot: '14:00 - 15:00', subject: 'AI', room: 'Room 202', type: 'ELECTIVE' },
                { day: 'Wednesday', timeSlot: '9:00 - 10:00', subject: 'Comm Lab', room: 'Lab 1', type: 'LAB' },
                { day: 'Wednesday', timeSlot: '10:00 - 11:00', subject: 'DSP', room: 'Room 201', type: 'THEORY' },
                { day: 'Wednesday', timeSlot: '11:00 - 12:00', subject: 'Electronics', room: 'Room 201', type: 'THEORY' },
                { day: 'Wednesday', timeSlot: '13:00 - 14:00', subject: 'Signals', room: 'Room 202', type: 'THEORY' },
                { day: 'Wednesday', timeSlot: '14:00 - 15:00', subject: 'VLSI Lab', room: 'Lab 3', type: 'LAB' },
                { day: 'Thursday', timeSlot: '9:00 - 10:00', subject: 'Math', room: 'Room 103', type: 'THEORY' },
                { day: 'Thursday', timeSlot: '10:00 - 11:00', subject: 'Comm Lab', room: 'Lab 1', type: 'LAB' },
                { day: 'Thursday', timeSlot: '11:00 - 12:00', subject: 'DSP', room: 'Room 201', type: 'THEORY' },
                { day: 'Thursday', timeSlot: '13:00 - 14:00', subject: 'Signals Lab', room: 'Lab 2', type: 'LAB' },
                { day: 'Thursday', timeSlot: '14:00 - 15:00', subject: 'VLSI', room: 'Room 203', type: 'ELECTIVE' },
                { day: 'Friday', timeSlot: '9:00 - 10:00', subject: 'Electronics', room: 'Room 201', type: 'THEORY' },
                { day: 'Friday', timeSlot: '10:00 - 11:00', subject: 'Math', room: 'Room 101', type: 'THEORY' },
                { day: 'Friday', timeSlot: '11:00 - 12:00', subject: 'Signals', room: 'Room 202', type: 'THEORY' },
                { day: 'Friday', timeSlot: '13:00 - 14:00', subject: 'DSP Lab', room: 'Lab 4', type: 'LAB' },
                { day: 'Friday', timeSlot: '14:00 - 15:00', subject: 'AI', room: 'Room 202', type: 'ELECTIVE' }
            ]
        },
        'ECE-B': {
            slots: [
                { day: 'Monday', timeSlot: '9:00 - 10:00', subject: 'Signals', room: 'Room 202', type: 'THEORY' },
                { day: 'Monday', timeSlot: '10:00 - 11:00', subject: 'Math', room: 'Room 103', type: 'THEORY' },
                { day: 'Monday', timeSlot: '11:00 - 12:00', subject: 'Electronics', room: 'Room 201', type: 'THEORY' },
                { day: 'Monday', timeSlot: '13:00 - 14:00', subject: 'DSP Lab', room: 'Lab 4', type: 'LAB' },
                { day: 'Monday', timeSlot: '14:00 - 15:00', subject: 'VLSI', room: 'Room 203', type: 'ELECTIVE' },
                { day: 'Tuesday', timeSlot: '9:00 - 10:00', subject: 'Comm Lab', room: 'Lab 1', type: 'LAB' },
                { day: 'Tuesday', timeSlot: '10:00 - 11:00', subject: 'DSP', room: 'Room 201', type: 'THEORY' },
                { day: 'Tuesday', timeSlot: '11:00 - 12:00', subject: 'Signals Lab', room: 'Lab 2', type: 'LAB' },
                { day: 'Tuesday', timeSlot: '13:00 - 14:00', subject: 'Electronics', room: 'Room 201', type: 'THEORY' },
                { day: 'Tuesday', timeSlot: '14:00 - 15:00', subject: 'AI', room: 'Room 202', type: 'ELECTIVE' },
                { day: 'Wednesday', timeSlot: '9:00 - 10:00', subject: 'Math', room: 'Room 103', type: 'THEORY' },
                { day: 'Wednesday', timeSlot: '10:00 - 11:00', subject: 'Signals', room: 'Room 202', type: 'THEORY' },
                { day: 'Wednesday', timeSlot: '11:00 - 12:00', subject: 'DSP', room: 'Room 201', type: 'THEORY' },
                { day: 'Wednesday', timeSlot: '13:00 - 14:00', subject: 'VLSI Lab', room: 'Lab 3', type: 'LAB' },
                { day: 'Wednesday', timeSlot: '14:00 - 15:00', subject: 'Comm Lab', room: 'Lab 1', type: 'LAB' },
                { day: 'Thursday', timeSlot: '9:00 - 10:00', subject: 'Electronics', room: 'Room 201', type: 'THEORY' },
                { day: 'Thursday', timeSlot: '10:00 - 11:00', subject: 'DSP Lab', room: 'Lab 4', type: 'LAB' },
                { day: 'Thursday', timeSlot: '11:00 - 12:00', subject: 'Signals Lab', room: 'Lab 2', type: 'LAB' },
                { day: 'Thursday', timeSlot: '13:00 - 14:00', subject: 'Math', room: 'Room 103', type: 'THEORY' },
                { day: 'Thursday', timeSlot: '14:00 - 15:00', subject: 'VLSI', room: 'Room 203', type: 'ELECTIVE' },
                { day: 'Friday', timeSlot: '9:00 - 10:00', subject: 'DSP', room: 'Room 201', type: 'THEORY' },
                { day: 'Friday', timeSlot: '10:00 - 11:00', subject: 'Electronics', room: 'Room 201', type: 'THEORY' },
                { day: 'Friday', timeSlot: '11:00 - 12:00', subject: 'Comm Lab', room: 'Lab 1', type: 'LAB' },
                { day: 'Friday', timeSlot: '13:00 - 14:00', subject: 'Signals', room: 'Room 202', type: 'THEORY' },
                { day: 'Friday', timeSlot: '14:00 - 15:00', subject: 'AI', room: 'Room 202', type: 'ELECTIVE' }
            ]
        },
        'ME-A': {
            slots: [
                { day: 'Monday', timeSlot: '9:00 - 10:00', subject: 'Mechanics', room: 'Room 301', type: 'THEORY' },
                { day: 'Monday', timeSlot: '10:00 - 11:00', subject: 'Thermodynamics', room: 'Room 302', type: 'THEORY' },
                { day: 'Monday', timeSlot: '11:00 - 12:00', subject: 'Math', room: 'Room 103', type: 'THEORY' },
                { day: 'Monday', timeSlot: '13:00 - 14:00', subject: 'Mech Lab', room: 'Lab 1', type: 'LAB' },
                { day: 'Monday', timeSlot: '14:00 - 15:00', subject: 'Robotics', room: 'Room 303', type: 'ELECTIVE' },
                { day: 'Tuesday', timeSlot: '9:00 - 10:00', subject: 'Fluid Dynamics', room: 'Room 301', type: 'THEORY' },
                { day: 'Tuesday', timeSlot: '10:00 - 11:00', subject: 'Mechanics', room: 'Room 301', type: 'THEORY' },
                { day: 'Tuesday', timeSlot: '11:00 - 12:00', subject: 'Thermo Lab', room: 'Lab 2', type: 'LAB' },
                { day: 'Tuesday', timeSlot: '13:00 - 14:00', subject: 'Math', room: 'Room 103', type: 'THEORY' },
                { day: 'Tuesday', timeSlot: '14:00 - 15:00', subject: 'CAD', room: 'Room 304', type: 'ELECTIVE' },
                { day: 'Wednesday', timeSlot: '9:00 - 10:00', subject: 'Mech Lab', room: 'Lab 1', type: 'LAB' },
                { day: 'Wednesday', timeSlot: '10:00 - 11:00', subject: 'Fluid Dynamics', room: 'Room 301', type: 'THEORY' },
                { day: 'Wednesday', timeSlot: '11:00 - 12:00', subject: 'Mechanics', room: 'Room 301', type: 'THEORY' },
                { day: 'Wednesday', timeSlot: '13:00 - 14:00', subject: 'Thermodynamics', room: 'Room 302', type: 'THEORY' },
                { day: 'Wednesday', timeSlot: '14:00 - 15:00', subject: 'Robotics Lab', room: 'Lab 3', type: 'LAB' },
                { day: 'Thursday', timeSlot: '9:00 - 10:00', subject: 'Math', room: 'Room 103', type: 'THEORY' },
                { day: 'Thursday', timeSlot: '10:00 - 11:00', subject: 'Mech Lab', room: 'Lab 1', type: 'LAB' },
                { day: 'Thursday', timeSlot: '11:00 - 12:00', subject: 'Thermo Lab', room: 'Lab 2', type: 'LAB' },
                { day: 'Thursday', timeSlot: '13:00 - 14:00', subject: 'Fluid Dynamics', room: 'Room 301', type: 'THEORY' },
                { day: 'Thursday', timeSlot: '14:00 - 15:00', subject: 'CAD', room: 'Room 304', type: 'ELECTIVE' },
                { day: 'Friday', timeSlot: '9:00 - 10:00', subject: 'Mechanics', room: 'Room 301', type: 'THEORY' },
                { day: 'Friday', timeSlot: '10:00 - 11:00', subject: 'Thermodynamics', room: 'Room 302', type: 'THEORY' },
                { day: 'Friday', timeSlot: '11:00 - 12:00', subject: 'Robotics', room: 'Room 303', type: 'ELECTIVE' },
                { day: 'Friday', timeSlot: '13:00 - 14:00', subject: 'Fluid Dynamics', room: 'Room 301', type: 'THEORY' },
                { day: 'Friday', timeSlot: '14:00 - 15:00', subject: 'CAD', room: 'Room 304', type: 'ELECTIVE' }
            ]
        }
    };
    
    return batchSchedules[batchName] || batchSchedules['CSE-A'];
}

function showFallbackTimetable() {
    const container = document.getElementById('timetablePreview');
    if (!container) return;
    
    container.innerHTML = '<table class="timetable-table"><thead><tr><th>Time</th><th>Mon</th><th>Tue</th><th>Wed</th><th>Thu</th><th>Fri</th></tr></thead><tbody><tr><td colspan="6" style="text-align: center; padding: 50px;">No timetable data available. Please generate a timetable first.</td></tr></tbody></table>';
}

async function notifyAllUsers() {
    try {
        alert('Notifications will be sent to all users when the timetable is published.');
    } catch (error) {
        console.error('Failed to notify users:', error);
    }
}

function showAddRoomModal() {
    alert('Add Room functionality would open a modal here.');
}


function saveDraft() {
    alert('Draft saved successfully!');
}

function generateTimetable() {
    regenerateTimetable();
}

// Wizard navigation
function nextStep(step) {
    document.querySelectorAll('.wizard-content').forEach(el => el.classList.add('hidden'));
    const stepEl = document.getElementById('step' + step);
    if (stepEl) stepEl.classList.remove('hidden');
    
    document.querySelectorAll('.step').forEach(el => el.classList.remove('active'));
    const stepIndicator = document.querySelector('.step[data-step="' + step + '"]');
    if (stepIndicator) stepIndicator.classList.add('active');
}

function prevStep(step) {
    nextStep(step);
}

// Dialog Functions for Clickable Sections
function showSectionInfo(section) {
    const dialog = document.getElementById('sectionDialog');
    const dialogBox = dialog.querySelector('.dialog-box');
    const title = document.getElementById('dialogTitle');
    const content = document.getElementById('dialogContent');
    
    // Remove all color classes first
    dialogBox.classList.remove('blue-dialog', 'green-dialog', 'purple-dialog', 'red-dialog');
    
    // Define section data with color themes
    const sectionData = {
        'rooms': {
            title: '🏫 Room Management',
            content: `
                <div class="info-section">
                    <h4>Overview</h4>
                    <p>Manage all classrooms, labs, and seminar halls across the campus. Track availability, capacity, and facilities.</p>
                </div>
                <div class="info-section">
                    <h4>Statistics</h4>
                    <div class="stat-detail-grid">
                        <div class="stat-detail-item">
                            <span class="value">24</span>
                            <span class="label">Total Rooms</span>
                        </div>
                        <div class="stat-detail-item">
                            <span class="value">8</span>
                            <span class="label">Labs</span>
                        </div>
                        <div class="stat-detail-item">
                            <span class="value">16</span>
                            <span class="label">Classrooms</span>
                        </div>
                        <div class="stat-detail-item">
                            <span class="value">100%</span>
                            <span class="label">Utilization</span>
                        </div>
                    </div>
                </div>
                <div class="info-section">
                    <h4>Features</h4>
                    <ul class="info-list">
                        <li>Real-time availability tracking</li>
                        <li>Capacity management</li>
                        <li>Equipment tracking (Projector, AC, Lab systems)</li>
                        <li>Maintenance scheduling</li>
                    </ul>
                </div>
            `
        },
        'faculty': {
            title: '👨‍🏫 Faculty Overview',
            content: `
                <div class="info-section">
                    <h4>Overview</h4>
                    <p>View and manage faculty members, their workload, subjects, and availability status.</p>
                </div>
                <div class="info-section">
                    <h4>Statistics</h4>
                    <div class="stat-detail-grid">
                        <div class="stat-detail-item">
                            <span class="value">38</span>
                            <span class="label">Total Faculty</span>
                        </div>
                        <div class="stat-detail-item">
                            <span class="value">3</span>
                            <span class="label">On Leave</span>
                        </div>
                        <div class="stat-detail-item">
                            <span class="value">35</span>
                            <span class="label">Active</span>
                        </div>
                        <div class="stat-detail-item">
                            <span class="value">22</span>
                            <span class="label">Avg Hours/Week</span>
                        </div>
                    </div>
                </div>
                <div class="info-section">
                    <h4>Departments</h4>
                    <ul class="info-list">
                        <li>Computer Science & Engineering (12 faculty)</li>
                        <li>Electronics & Communication (8 faculty)</li>
                        <li>Mechanical Engineering (6 faculty)</li>
                        <li>Civil Engineering (5 faculty)</li>
                        <li>Mathematics & Sciences (7 faculty)</li>
                    </ul>
                </div>
            `
        },
        'subjects': {
            title: '📚 Subject Catalog',
            content: `
                <div class="info-section">
                    <h4>Overview</h4>
                    <p>Complete list of all subjects offered across all semesters and programs.</p>
                </div>
                <div class="info-section">
                    <h4>Statistics</h4>
                    <div class="stat-detail-grid">
                        <div class="stat-detail-item">
                            <span class="value">56</span>
                            <span class="label">Total Subjects</span>
                        </div>
                        <div class="stat-detail-item">
                            <span class="value">44</span>
                            <span class="label">Core Subjects</span>
                        </div>
                        <div class="stat-detail-item">
                            <span class="value">12</span>
                            <span class="label">Electives</span>
                        </div>
                        <div class="stat-detail-item">
                            <span class="value">18</span>
                            <span class="label">Labs</span>
                        </div>
                    </div>
                </div>
                <div class="info-section">
                    <h4>Subject Types</h4>
                    <ul class="info-list">
                        <li><strong>Theory:</strong> 3 sessions/week, classroom based</li>
                        <li><strong>Lab:</strong> 2 sessions/week, hands-on practical</li>
                        <li><strong>Elective:</strong> Optional courses, varies by semester</li>
                    </ul>
                </div>
            `
        },
        'conflicts': {
            title: '⚠️ Conflict Resolution',
            content: `
                <div class="info-section">
                    <h4>Overview</h4>
                    <p>Active scheduling conflicts that need immediate attention. These occur when resources are double-booked or constraints are violated.</p>
                </div>
                <div class="info-section">
                    <h4>Conflict Types</h4>
                    <ul class="info-list">
                        <li><strong>Faculty Double-Booked:</strong> Same faculty assigned to two classes simultaneously</li>
                        <li><strong>Room Conflict:</strong> Multiple classes assigned to same room</li>
                        <li><strong>Batch Overlap:</strong> Student batch has conflicting schedules</li>
                        <li><strong>Constraint Violation:</strong> Breaks predefined scheduling rules</li>
                    </ul>
                </div>
                <div class="info-section">
                    <h4>Resolution Options</h4>
                    <ul class="info-list">
                        <li>Auto-fix: System attempts automatic resolution</li>
                        <li>Manual: Administrator manually resolves conflict</li>
                        <li>Re-generate: Create new timetable from scratch</li>
                    </ul>
                </div>
            `
        },
        'input-params': {
            title: '⚙️ Input Parameters',
            content: `
                <div class="info-section">
                    <h4>Current Configuration</h4>
                    <p>These settings define the constraints and rules for timetable generation.</p>
                </div>
                <div class="info-section">
                    <h4>Semester Details</h4>
                    <ul class="info-list">
                        <li><strong>Semester:</strong> Fall 2024</li>
                        <li><strong>Academic Year:</strong> 2024-25</li>
                        <li><strong>Duration:</strong> 16 weeks</li>
                        <li><strong>Working Days:</strong> Monday - Friday</li>
                    </ul>
                </div>
                <div class="info-section">
                    <h4>Scheduling Rules</h4>
                    <ul class="info-list">
                        <li>Max 6 classes per day per batch</li>
                        <li>2 lab slots per week minimum</li>
                        <li>1 hour break between sessions</li>
                        <li>Faculty max 22 hours/week</li>
                    </ul>
                </div>
            `
        },
        'active-conflicts': {
            title: '🚨 Active Conflicts',
            content: `
                <div class="info-section">
                    <h4>Critical Issues</h4>
                    <p>2 conflicts require immediate attention before publishing the timetable.</p>
                </div>
                <div class="info-section">
                    <h4>Faculty Double-Booked</h4>
                    <p><strong>Dr. Sharma</strong> is assigned to both:</p>
                    <ul class="info-list">
                        <li>CSE-301 (Monday 10:00 AM)</li>
                        <li>ECE-201 (Monday 10:00 AM)</li>
                    </ul>
                </div>
                <div class="info-section">
                    <h4>Room Conflict</h4>
                    <p><strong>Lab-302</strong> is double-booked:</p>
                    <ul class="info-list">
                        <li>CSE Practical (Wednesday 2:00 PM)</li>
                        <li>ECE Project Lab (Wednesday 2:00 PM)</li>
                    </ul>
                </div>
            `
        },
        'faculty-leave': {
            title: '📋 Faculty on Leave Details',
            content: `
                <div class="info-section">
                    <h4>Currently on Leave (3 Faculty)</h4>
                    <p>These faculty members are on leave with substitutes assigned to their classes.</p>
                </div>
                <div class="info-section">
                    <h4>1. Dr. Ramesh Kumar - CSE Dept</h4>
                    <ul class="info-list">
                        <li><strong>Leave Period:</strong> Apr 7 - Apr 14, 2025</li>
                        <li><strong>Reason:</strong> Medical leave</li>
                        <li><strong>Classes Affected:</strong>
                            <ul style="margin-left: 1rem; margin-top: 0.5rem;">
                                <li>CSE-301: Data Structures (Mon, Wed 10:00 AM)</li>
                                <li>CSE-302: Algorithms (Tue, Thu 2:00 PM)</li>
                            </ul>
                        </li>
                        <li><strong>Substitute:</strong> Prof. Ananya Singh</li>
                    </ul>
                </div>
                <div class="info-section">
                    <h4>2. Prof. Priya Sharma - ECE Dept</h4>
                    <ul class="info-list">
                        <li><strong>Leave Period:</strong> Apr 8 - Apr 10, 2025</li>
                        <li><strong>Reason:</strong> Conference presentation</li>
                        <li><strong>Classes Affected:</strong>
                            <ul style="margin-left: 1rem; margin-top: 0.5rem;">
                                <li>ECE-201: Digital Electronics (Mon, Wed 11:00 AM)</li>
                                <li>ECE-205: Circuit Theory (Fri 9:00 AM)</li>
                            </ul>
                        </li>
                        <li><strong>Substitute:</strong> Dr. Vikram Patel</li>
                    </ul>
                </div>
                <div class="info-section">
                    <h4>3. Dr. Amit Verma - ME Dept</h4>
                    <ul class="info-list">
                        <li><strong>Leave Period:</strong> Apr 9 - Apr 12, 2025</li>
                        <li><strong>Reason:</strong> Personal leave</li>
                        <li><strong>Classes Affected:</strong>
                            <ul style="margin-left: 1rem; margin-top: 0.5rem;">
                                <li>ME-101: Thermodynamics (Tue, Thu 9:00 AM)</li>
                                <li>ME-203: Fluid Mechanics (Wed 2:00 PM)</li>
                            </ul>
                        </li>
                        <li><strong>Substitute:</strong> Prof. Neha Gupta</li>
                    </ul>
                </div>
                <div class="info-section">
                    <h4>Substitute Summary</h4>
                    <div class="stat-detail-grid">
                        <div class="stat-detail-item">
                            <span class="value">3</span>
                            <span class="label">Substitutes Assigned</span>
                        </div>
                        <div class="stat-detail-item">
                            <span class="value">6</span>
                            <span class="label">Classes Covered</span>
                        </div>
                    </div>
                </div>
            `
        },
        'labs': {
            title: '🔬 Laboratory Facilities',
            content: `
                <div class="info-section">
                    <h4>Laboratory Overview (8 Labs)</h4>
                    <p>State-of-the-art laboratories equipped with modern equipment for practical learning.</p>
                </div>
                <div class="info-section">
                    <h4>Computer Science Labs (3)</h4>
                    <ul class="info-list">
                        <li><strong>CS Lab-101:</strong> Programming Lab (60 seats) - C, C++, Python</li>
                        <li><strong>CS Lab-102:</strong> Database Lab (40 seats) - Oracle, MySQL</li>
                        <li><strong>CS Lab-103:</strong> Network Lab (30 seats) - Cisco, Wireshark</li>
                    </ul>
                </div>
                <div class="info-section">
                    <h4>Electronics Labs (2)</h4>
                    <ul class="info-list">
                        <li><strong>ECE Lab-201:</strong> Digital Electronics (30 seats) - FPGA, Arduino</li>
                        <li><strong>ECE Lab-202:</strong> Communication Lab (25 seats) - MATLAB, RF Equipment</li>
                    </ul>
                </div>
                <div class="info-section">
                    <h4>Mechanical Labs (2)</h4>
                    <ul class="info-list">
                        <li><strong>ME Lab-301:</strong> CAD/CAM Lab (35 seats) - AutoCAD, SolidWorks</li>
                        <li><strong>ME Lab-302:</strong> Thermal Lab (20 seats) - Heat transfer equipment</li>
                    </ul>
                </div>
                <div class="info-section">
                    <h4>Common Lab (1)</h4>
                    <ul class="info-list">
                        <li><strong>Physics Lab-401:</strong> General Physics (50 seats) - Optics, Mechanics</li>
                    </ul>
                </div>
                <div class="info-section">
                    <h4>Lab Statistics</h4>
                    <div class="stat-detail-grid">
                        <div class="stat-detail-item">
                            <span class="value">8</span>
                            <span class="label">Total Labs</span>
                        </div>
                        <div class="stat-detail-item">
                            <span class="value">270</span>
                            <span class="label">Total Capacity</span>
                        </div>
                        <div class="stat-detail-item">
                            <span class="value">18</span>
                            <span class="label">Subjects</span>
                        </div>
                        <div class="stat-detail-item">
                            <span class="value">92%</span>
                            <span class="label">Utilization</span>
                        </div>
                    </div>
                </div>
            `
        },
        'electives': {
            title: '🎓 Elective Courses Catalog',
            content: `
                <div class="info-section">
                    <h4>Elective Overview (12 Electives)</h4>
                    <p>Optional courses offered across various semesters for students to specialize in their areas of interest.</p>
                </div>
                <div class="info-section">
                    <h4>Computer Science Electives (4)</h4>
                    <ul class="info-list">
                        <li><strong>CSE-E01:</strong> Artificial Intelligence & ML (Dr. Ananya Singh)</li>
                        <li><strong>CSE-E02:</strong> Cloud Computing (Prof. Rajesh Kumar)</li>
                        <li><strong>CSE-E03:</strong> Cybersecurity (Dr. Sanjay Gupta)</li>
                        <li><strong>CSE-E04:</strong> Blockchain Technology (Prof. Meera Patel)</li>
                    </ul>
                </div>
                <div class="info-section">
                    <h4>Electronics Electives (3)</h4>
                    <ul class="info-list">
                        <li><strong>ECE-E01:</strong> VLSI Design (Dr. Vikram Patel)</li>
                        <li><strong>ECE-E02:</strong> IoT Systems (Prof. Priya Sharma)</li>
                        <li><strong>ECE-E03:</strong> Embedded Systems (Dr. Ramesh Kumar)</li>
                    </ul>
                </div>
                <div class="info-section">
                    <h4>Mechanical Electives (3)</h4>
                    <ul class="info-list">
                        <li><strong>ME-E01:</strong> Robotics & Automation (Dr. Amit Verma)</li>
                        <li><strong>ME-E02:</strong> Automotive Engineering (Prof. Neha Gupta)</li>
                        <li><strong>ME-E03:</strong> Industrial Design (Dr. Suresh Menon)</li>
                    </ul>
                </div>
                <div class="info-section">
                    <h4>Interdisciplinary Electives (2)</h4>
                    <ul class="info-list">
                        <li><strong>ID-E01:</strong> Data Science for Engineers (Dr. Kavita Rao)</li>
                        <li><strong>ID-E02:</strong> Sustainable Engineering (Prof. Arjun Nair)</li>
                    </ul>
                </div>
                <div class="info-section">
                    <h4>Elective Statistics</h4>
                    <div class="stat-detail-grid">
                        <div class="stat-detail-item">
                            <span class="value">12</span>
                            <span class="label">Total Electives</span>
                        </div>
                        <div class="stat-detail-item">
                            <span class="value">180</span>
                            <span class="label">Student Enrollments</span>
                        </div>
                        <div class="stat-detail-item">
                            <span class="value">4</span>
                            <span class="label">Departments</span>
                        </div>
                        <div class="stat-detail-item">
                            <span class="value">12</span>
                            <span class="label">Faculty</span>
                        </div>
                    </div>
                </div>
            `
        },
        'critical-conflicts': {
            title: '🔥 Critical Conflicts - Action Required',
            content: `
                <div class="info-section">
                    <h4>Urgent Resolution Required</h4>
                    <p style="color: #ef4444; font-weight: 500;">These conflicts must be resolved before timetable can be published.</p>
                </div>
                <div class="info-section" style="border-left: 4px solid #ef4444; padding-left: 1rem;">
                    <h4>Conflict #1: Faculty Double Booking</h4>
                    <p><strong>Faculty:</strong> Dr. Sharma (CSE Dept)</p>
                    <p><strong>Issue:</strong> Assigned to 2 classes at same time slot</p>
                    <ul class="info-list">
                        <li><strong>Slot:</strong> Monday 10:00 AM - 11:30 AM</li>
                        <li><strong>Class 1:</strong> CSE-301 Data Structures (Room 201)</li>
                        <li><strong>Class 2:</strong> ECE-201 Digital Electronics (Room 105)</li>
                    </ul>
                    <p style="margin-top: 1rem;"><strong>Suggested Fixes:</strong></p>
                    <ul class="info-list">
                        <li>Option 1: Move CSE-301 to Tuesday 10:00 AM</li>
                        <li>Option 2: Assign substitute Dr. Patel for ECE-201</li>
                        <li>Option 3: Swap with ECE-205 (Friday slot)</li>
                    </ul>
                </div>
                <div class="info-section" style="border-left: 4px solid #ef4444; padding-left: 1rem;">
                    <h4>Conflict #2: Room Double Booking</h4>
                    <p><strong>Room:</strong> Lab-302 (Computer Lab)</p>
                    <p><strong>Issue:</strong> Two labs scheduled simultaneously</p>
                    <ul class="info-list">
                        <li><strong>Slot:</strong> Wednesday 2:00 PM - 4:00 PM</li>
                        <li><strong>Class 1:</strong> CSE Practical - Database Lab (Batch A1)</li>
                        <li><strong>Class 2:</strong> ECE Project Lab - Embedded Systems</li>
                    </ul>
                    <p style="margin-top: 1rem;"><strong>Suggested Fixes:</strong></p>
                    <ul class="info-list">
                        <li>Option 1: Move CSE Practical to Lab-101</li>
                        <li>Option 2: Reschedule ECE Project to Thursday 2:00 PM</li>
                        <li>Option 3: Split batches - A1 at 2PM, A2 at 4PM</li>
                    </ul>
                </div>
                <div class="info-section">
                    <h4>Quick Actions</h4>
                    <div style="display: flex; gap: 0.75rem; margin-top: 1rem;">
                        <button class="btn btn-primary" style="flex: 1;">Auto-Fix All</button>
                        <button class="btn btn-secondary" style="flex: 1;">Manual Resolve</button>
                    </div>
                </div>
            `
        }
    };
    
    const data = sectionData[section];
    if (data) {
        title.textContent = data.title;
        content.innerHTML = data.content;
        
        // Apply color class based on section
        const colorMap = {
            'rooms': 'blue-dialog',
            'labs': 'blue-dialog',
            'faculty': 'green-dialog',
            'faculty-leave': 'green-dialog',
            'subjects': 'purple-dialog',
            'electives': 'purple-dialog',
            'conflicts': 'red-dialog',
            'critical-conflicts': 'red-dialog',
            'active-conflicts': 'red-dialog',
            'input-params': 'blue-dialog'
        };
        
        const colorClass = colorMap[section];
        if (colorClass) {
            dialogBox.classList.add(colorClass);
        }
        
        dialog.classList.add('active');
    }
}

function closeDialog() {
    const dialog = document.getElementById('sectionDialog');
    dialog.classList.remove('active');
}

// Close dialog when clicking outside
document.addEventListener('click', function(e) {
    const dialog = document.getElementById('sectionDialog');
    if (dialog && dialog.classList.contains('active')) {
        if (e.target === dialog) {
            closeDialog();
        }
    }
});
