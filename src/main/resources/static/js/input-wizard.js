// Input Wizard JavaScript
// API calls use relative paths — no base URL needed
let currentStep = 1;
let currentEditingSubject = null;
let currentEditingBatch = null;
let allFacultyData = [];
let allSubjectsData = [];
let allRoomsData = [];
let allBatchesData = [];
let wizardData = {
    config: {},
    subjects: [],
    rooms: [],
    batches: [],
    fixedSlots: []
};

document.addEventListener('DOMContentLoaded', function() {
    if (!checkAuth()) return;
    const user = getUser();
    if (user.role !== 'ADMIN') { window.location.href = "/login.html"; return; }
    const userNameEl = document.querySelector('.user-name');
    const userAvatarEl = document.querySelector('.user-avatar');
    if (userNameEl) userNameEl.textContent = user.name;
    if (userAvatarEl) userAvatarEl.textContent = user.name.charAt(0).toUpperCase();
    updateStepIndicator();
    loadExistingData();
    loadFacultyData();
});

function updateStepIndicator() {
    document.querySelectorAll('.step').forEach((step, index) => {
        step.classList.remove('active', 'completed');
        if (index + 1 === currentStep) step.classList.add('active');
        else if (index + 1 < currentStep) step.classList.add('completed');
    });
}

function nextStep(step) {
    if (!validateStep(currentStep)) return;
    saveStepData(currentStep);
    document.querySelectorAll('.wizard-content').forEach(el => el.classList.add('hidden'));
    const el = document.getElementById('step' + step);
    if (el) el.classList.remove('hidden');
    currentStep = step;
    updateStepIndicator();
    if (step === 5 && typeof updateReviewCounts === 'function') updateReviewCounts();
}

function prevStep(step) {
    document.querySelectorAll('.wizard-content').forEach(el => el.classList.add('hidden'));
    const el = document.getElementById('step' + step);
    if (el) el.classList.remove('hidden');
    currentStep = step;
    updateStepIndicator();
}

function validateStep(step) {
    switch(step) {
        case 1:
            if (!document.getElementById('semesterName')?.value) { alert('Please enter a semester name'); return false; }
            return true;
        case 2:
            if (wizardData.subjects.length === 0) { alert('Please add at least one subject'); return false; }
            return true;
        case 3:
            if (wizardData.rooms.length === 0) { alert('Please add at least one room'); return false; }
            return true;
        default: return true;
    }
}

function saveStepData(step) {
    if (step === 1) {
        wizardData.config = {
            instituteName:   document.getElementById('instituteName')?.value,
            semesterName:    document.getElementById('semesterName')?.value,
            academicYear:    document.getElementById('academicYear')?.value,
            workingDays:     document.getElementById('workingDays')?.value,
            maxClassesPerDay:document.getElementById('maxClasses')?.value,
            labSlotsPerWeek: document.getElementById('labSlots')?.value,
            startTime:       document.getElementById('startTime')?.value,
            slotDuration:    document.getElementById('slotDuration')?.value
        };
    }
}

async function loadExistingData() {
    try {
        const config = await apiCall(`/api/admin/configuration`);
        if (config) {
            document.getElementById('instituteName').value = config.instituteName || '';
            document.getElementById('semesterName').value  = config.semesterName  || '';
            document.getElementById('academicYear').value  = config.academicYear  || '';
            document.getElementById('workingDays').value   = config.workingDays   || 5;
            document.getElementById('maxClasses').value    = config.maxClassesPerDay || 6;
            document.getElementById('labSlots').value      = config.labSlotsPerWeek  || 2;
            document.getElementById('startTime').value     = config.startTime     || '09:00';
            document.getElementById('slotDuration').value  = config.slotDuration  || 60;
        }

        const subjects = await apiCall(`/api/admin/subjects`);
        wizardData.subjects = subjects || [];
        allSubjectsData     = subjects || [];
        renderSubjectsList(wizardData.subjects);

        const rooms = await apiCall(`/api/admin/rooms`);
        wizardData.rooms = rooms || [];
        allRoomsData     = rooms || [];
        renderRoomsList(wizardData.rooms);

        const batches = await apiCall(`/api/admin/batches`);
        wizardData.batches = batches || [];
        allBatchesData     = batches || [];
        if (batches && batches.length > 0) renderBatchesList(batches);

        // Load fixed slots
        try {
            const fixedSlots = await apiCall(`/api/admin/fixed-slots`);
            wizardData.fixedSlots = fixedSlots || [];
            renderFixedSlotsList(wizardData.fixedSlots);
        } catch(e) {
            renderFixedSlotsList([]);
        }

    } catch (error) {
        console.error('Failed to load existing data:', error);
        showFallbackData();
    }
}

async function loadFacultyData() {
    try {
        const faculty = await apiCall(`/api/admin/faculty`);
        allFacultyData = faculty || [];
    } catch (error) {
        allFacultyData = [];
    }
}

// ── RENDER FUNCTIONS ──────────────────────────────────────────────────────

function renderSubjectsList(subjects) {
    const container = document.getElementById('subjectsList');
    if (!container) return;
    wizardData.subjects = subjects;

    const rows = subjects.length === 0
        ? `<tr><td colspan="7" style="text-align:center;color:var(--text-secondary);padding:2rem">No subjects yet. Click "+ Add Subject" to add one.</td></tr>`
        : subjects.map(s => {
            const facultyNames = s.faculty && s.faculty.length > 0 ? s.faculty.map(f => f.name).join(', ') : '—';
            const typeBadge = s.type === 'THEORY' ? 'badge-blue' : s.type === 'LAB' ? 'badge-green' : 'badge-purple';
            return `<tr>
                <td>${s.code}</td>
                <td><strong>${s.name}</strong>${s.requiresLab ? ' <small>⚗️</small>' : ''}</td>
                <td><span class="badge ${typeBadge}">${s.type}</span></td>
                <td>${s.department || '—'}</td>
                <td>${facultyNames}</td>
                <td>${s.sessionsPerWeek}</td>
                <td>
                    <button class="btn btn-sm btn-text" onclick="editSubject(${s.id})">Edit</button>
                    <button class="btn btn-sm btn-danger" onclick="removeSubject(${s.id})">Remove</button>
                </td>
            </tr>`;
        }).join('');

    container.innerHTML = `
        <table class="data-table">
            <thead><tr>
                <th>Subject Code</th><th>Subject Name</th><th>Type</th>
                <th>Department</th><th>Faculty</th><th>Sessions/Week</th><th>Actions</th>
            </tr></thead>
            <tbody>${rows}</tbody>
        </table>`;
}

function renderRoomsList(rooms) {
    const container = document.getElementById('roomsList');
    if (!container) return;
    wizardData.rooms = rooms;

    const rows = rooms.length === 0
        ? `<tr><td colspan="5" style="text-align:center;color:var(--text-secondary);padding:2rem">No rooms yet. Click "+ Add Room" to add one.</td></tr>`
        : rooms.map(r => `<tr>
            <td>${r.roomNumber}</td>
            <td><strong>${r.name}</strong></td>
            <td>${r.type ? r.type.replace(/_/g,' ') : '—'}</td>
            <td>${r.capacity}</td>
            <td><button class="btn btn-sm btn-danger" onclick="removeRoom(${r.id})">Remove</button></td>
        </tr>`).join('');

    container.innerHTML = `
        <table class="data-table">
            <thead><tr>
                <th>Room Number</th><th>Name</th><th>Type</th><th>Capacity</th><th>Actions</th>
            </tr></thead>
            <tbody>${rows}</tbody>
        </table>`;
}

function renderBatchesList(batches) {
    const container = document.getElementById('batchesList');
    if (!container) return;
    wizardData.batches = batches;
    container.innerHTML = batches.map(b => {
        const subjectNames = b.subjects && b.subjects.length > 0 ? b.subjects.map(s => s.name).join(', ') : 'No subjects assigned';
        return `<div class="batch-item" data-batch-id="${b.id}">
            <div class="batch-info">
                <strong>${b.name}</strong> (${b.code})
                <span class="badge badge-blue">${b.programType || 'UG'}</span>
                <div class="batch-details">
                    <small>Department: ${b.department || 'N/A'}</small><br>
                    <small>Semester: ${b.semester || 'N/A'}</small><br>
                    <small>Students: ${b.studentCount || 0}</small><br>
                    <small>Subjects: ${subjectNames}</small>
                </div>
            </div>
            <div class="batch-actions">
                <button class="btn btn-sm btn-text" onclick="editBatch(${b.id})">Edit</button>
                <button class="btn btn-sm btn-danger" onclick="removeBatch(${b.id})">Remove</button>
            </div>
        </div>`;
    }).join('');
}

// ── FIXED SLOTS ───────────────────────────────────────────────────────────

function renderFixedSlotsList(slots) {
    const container = document.getElementById('fixedSlotsList');
    if (!container) return;
    wizardData.fixedSlots = slots;

    const rows = slots.length === 0
        ? `<tr><td colspan="7" style="text-align:center;color:var(--text-secondary);padding:2rem">No fixed slots yet. Click "+ Add Fixed Slot" to add one.</td></tr>`
        : slots.map(s => `<tr>
            <td><strong>${s.title}</strong></td>
            <td>${s.day}</td>
            <td>${s.startTime} – ${s.endTime}</td>
            <td>${s.type ? s.type.replace(/_/g,' ') : '—'}</td>
            <td>${s.room ? s.room.name : '—'}</td>
            <td>${s.batch ? s.batch.name : 'All'}</td>
            <td><button class="btn btn-sm btn-danger" onclick="removeFixedSlot(${s.id})">Remove</button></td>
        </tr>`).join('');

    container.innerHTML = `
        <table class="data-table">
            <thead><tr>
                <th>Title</th><th>Day</th><th>Time</th><th>Type</th><th>Room</th><th>Batch</th><th>Actions</th>
            </tr></thead>
            <tbody>${rows}</tbody>
        </table>`;
}

async function showAddFixedSlotModal() {
    // Always refresh rooms & batches so dropdowns are current
    try { allRoomsData   = await apiCall(`/api/admin/rooms`);   } catch(e) {}
    try { allBatchesData = await apiCall(`/api/admin/batches`); } catch(e) {}

    const existing = document.getElementById('addFixedSlotModal');
    if (existing) existing.remove();

    const roomOptions  = (allRoomsData   || []).map(r => `<option value="${r.id}">${r.name} (${r.roomNumber})</option>`).join('');
    const batchOptions = (allBatchesData || []).map(b => `<option value="${b.id}">${b.name}</option>`).join('');

    const modal = document.createElement('div');
    modal.className = 'dialog-overlay';
    modal.id        = 'addFixedSlotModal';
    modal.innerHTML = `
        <div class="dialog-box blue-dialog">
            <div class="dialog-header" style="padding:1.2rem 1.5rem 0.5rem;border-bottom:1px solid rgba(255,255,255,0.1)">
                <h3 style="margin:0;font-size:1.1rem;color:#f1f5f9">Add Fixed Slot</h3>
            </div>
            <div style="padding:1.2rem 1.5rem;overflow-y:auto;max-height:75vh">
            <form id="addFixedSlotForm">
                <div class="form-group">
                    <label>Title <span style="color:#f87171">*</span></label>
                    <input type="text" id="fsTitle" class="form-control" placeholder="e.g. Guest Lecture: AI Trends" required>
                </div>
                <div class="form-group">
                    <label>Description</label>
                    <input type="text" id="fsDescription" class="form-control" placeholder="Optional">
                </div>
                <div class="form-group">
                    <label>Day <span style="color:#f87171">*</span></label>
                    <select id="fsDay" class="form-control" required>
                        <option value="Monday">Monday</option>
                        <option value="Tuesday">Tuesday</option>
                        <option value="Wednesday">Wednesday</option>
                        <option value="Thursday">Thursday</option>
                        <option value="Friday">Friday</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Start Time <span style="color:#f87171">*</span></label>
                    <input type="time" id="fsStartTime" class="form-control" value="09:00" required>
                </div>
                <div class="form-group">
                    <label>End Time <span style="color:#f87171">*</span></label>
                    <input type="time" id="fsEndTime" class="form-control" value="10:00" required>
                </div>
                <div class="form-group">
                    <label>Type <span style="color:#f87171">*</span></label>
                    <select id="fsType" class="form-control" required>
                        <option value="GUEST_LECTURE">Guest Lecture</option>
                        <option value="SEMINAR">Seminar</option>
                        <option value="PRACTICAL">Practical</option>
                        <option value="SPECIAL_EVENT">Special Event</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Room (optional)</label>
                    <select id="fsRoom" class="form-control">
                        <option value="">-- No specific room --</option>
                        ${roomOptions}
                    </select>
                </div>
                <div class="form-group">
                    <label>Batch (optional)</label>
                    <select id="fsBatch" class="form-control">
                        <option value="">-- All batches --</option>
                        ${batchOptions}
                    </select>
                </div>
                <div class="modal-actions" style="display:flex;gap:0.75rem;justify-content:flex-end;padding-top:1rem">
                    <button type="button" class="btn btn-secondary" onclick="closeModal('addFixedSlotModal')">Cancel</button>
                    <button type="submit" class="btn btn-primary">Add Fixed Slot</button>
                </div>
            </form>
            </div>
        </div>`;

    modal.querySelector('#addFixedSlotForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = modal.querySelector('button[type="submit"]');
        btn.disabled = true; btn.textContent = 'Adding...';
        await addFixedSlot();
        btn.disabled = false; btn.textContent = 'Add Fixed Slot';
    });

    document.body.appendChild(modal);
    setTimeout(() => modal.classList.add('active'), 10);
}

async function addFixedSlot() {
    const startTime = document.getElementById('fsStartTime').value;
    const endTime   = document.getElementById('fsEndTime').value;

    if (startTime >= endTime) {
        alert('End time must be after start time.');
        return;
    }

    const body = {
        title:       document.getElementById('fsTitle').value.trim(),
        description: document.getElementById('fsDescription').value.trim() || null,
        day:         document.getElementById('fsDay').value,
        startTime,
        endTime,
        type:        document.getElementById('fsType').value
    };

    const roomId  = document.getElementById('fsRoom').value;
    if (roomId)  body.roomId  = parseInt(roomId);

    const batchId = document.getElementById('fsBatch').value;
    if (batchId) body.batchId = parseInt(batchId);

    try {
        await apiCall(`/api/admin/fixed-slots`, { method: 'POST', body: JSON.stringify(body) });
        const fixedSlots = await apiCall(`/api/admin/fixed-slots`);
        wizardData.fixedSlots = fixedSlots;
        renderFixedSlotsList(fixedSlots);
        closeModal('addFixedSlotModal');
        alert('Fixed slot added successfully!');
    } catch (error) {
        console.error('Failed to add fixed slot:', error);
        alert('Failed to add fixed slot: ' + error.message);
    }
}

async function removeFixedSlot(id) {
    if (!confirm('Remove this fixed slot?')) return;
    try {
        await apiCall(`/api/admin/fixed-slots/${id}`, { method: 'DELETE' });
        const fixedSlots = await apiCall(`/api/admin/fixed-slots`);
        wizardData.fixedSlots = fixedSlots;
        renderFixedSlotsList(fixedSlots);
    } catch (error) { alert('Failed to remove fixed slot: ' + error.message); }
}

// ── ADD SUBJECT ───────────────────────────────────────────────────────────

async function showAddSubjectModal() {
    if (allFacultyData.length === 0) await loadFacultyData();
    const existing = document.getElementById('addSubjectModal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.className = 'dialog-overlay';
    modal.id = 'addSubjectModal';
    modal.innerHTML = `
        <div class="dialog-box blue-dialog">
            <div class="dialog-header" style="padding:1.2rem 1.5rem 0.5rem;border-bottom:1px solid rgba(255,255,255,0.1)">
                <h3 style="margin:0;font-size:1.1rem;color:#f1f5f9">Add Subject</h3>
            </div>
            <div style="padding:1.2rem 1.5rem;overflow-y:auto;max-height:70vh">
            <form id="addSubjectForm">
                <div class="form-group"><label>Subject Name</label><input type="text" id="subjectName" class="form-control" placeholder="e.g. Data Structures" required></div>
                <div class="form-group"><label>Subject Code</label><input type="text" id="subjectCode" class="form-control" placeholder="e.g. CSE301" required></div>
                <div class="form-group"><label>Department</label>
                    <select id="subjectDepartment" class="form-control">
                        <option value="CSE">Computer Science & Engineering</option>
                        <option value="ECE">Electronics & Communication</option>
                        <option value="ME">Mechanical Engineering</option>
                        <option value="CE">Civil Engineering</option>
                        <option value="MATH">Mathematics & Sciences</option>
                    </select></div>
                <div class="form-group"><label>Type</label>
                    <select id="subjectType" class="form-control" onchange="handleSubjectTypeChange()">
                        <option value="THEORY">Theory</option>
                        <option value="LAB">Lab</option>
                        <option value="ELECTIVE">Elective</option>
                    </select></div>
                <div class="form-group"><label>Sessions per Week</label><input type="number" id="sessionsPerWeek" class="form-control" value="3" min="1" max="10"></div>
                <div class="form-group" id="electiveGroupField" style="display:none"><label>Elective Group</label><input type="text" id="electiveGroup" class="form-control" placeholder="e.g. AI/ML, VLSI, IoT"></div>
                <div class="form-group"><label>Assigned Faculty</label>
                    <div class="faculty-selection" style="max-height:150px;overflow-y:auto;border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:0.5rem">
                        ${allFacultyData.length > 0 ? renderFacultyCheckboxes([]) : '<p style="color:#94a3b8;font-size:0.85rem">No faculty found.</p>'}
                    </div></div>
                <div class="form-group"><label>Features</label>
                    <div class="checkbox-group">
                        <label><input type="checkbox" id="requiresLab"> Requires Lab</label>
                        <label><input type="checkbox" id="isElective"> Is Elective</label>
                    </div></div>
                <div class="modal-actions" style="display:flex;gap:0.75rem;justify-content:flex-end;padding-top:1rem">
                    <button type="button" class="btn btn-secondary" onclick="closeModal('addSubjectModal')">Cancel</button>
                    <button type="submit" class="btn btn-primary">Add Subject</button>
                </div>
            </form>
            </div>
        </div>`;

    modal.querySelector('#addSubjectForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = modal.querySelector('button[type="submit"]');
        btn.disabled = true; btn.textContent = 'Adding...';
        await addSubject();
        btn.disabled = false; btn.textContent = 'Add Subject';
        closeModal('addSubjectModal');
    });
    document.body.appendChild(modal);
    setTimeout(() => modal.classList.add('active'), 10);
}

function openAddSubjectModal() { showAddSubjectModal(); }

function handleSubjectTypeChange() {
    const type = document.getElementById('subjectType').value;
    document.getElementById('electiveGroupField').style.display = type === 'ELECTIVE' ? 'block' : 'none';
    const cb = document.getElementById('isElective');
    if (type === 'ELECTIVE') { cb.checked = true; cb.disabled = true; } else { cb.disabled = false; }
}

function renderFacultyCheckboxes(selectedFacultyIds) {
    return allFacultyData.map(f => `
        <label class="faculty-checkbox">
            <input type="checkbox" name="faculty" value="${f.id}" ${selectedFacultyIds.includes(f.id) ? 'checked' : ''}>
            ${f.name} (${f.department})
        </label>`).join('');
}

async function addSubject() {
    const selectedFacultyIds = Array.from(document.querySelectorAll('input[name="faculty"]:checked')).map(cb => parseInt(cb.value));
    const subject = {
        name:           document.getElementById('subjectName').value,
        code:           document.getElementById('subjectCode').value,
        department:     document.getElementById('subjectDepartment').value,
        type:           document.getElementById('subjectType').value,
        sessionsPerWeek:parseInt(document.getElementById('sessionsPerWeek').value),
        electiveGroup:  document.getElementById('electiveGroup').value || null,
        requiresLab:    document.getElementById('requiresLab').checked,
        isElective:     document.getElementById('isElective').checked,
        faculty:        selectedFacultyIds
    };
    try {
        const response = await fetch(`/api/admin/subjects`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` },
            body: JSON.stringify(subject)
        });
        if (!response.ok) {
            const err = await response.text();
            if (response.status === 401) { alert('Session expired. Please login again.'); logout(); return; }
            if (response.status === 403) { alert('Access denied. Please re-login as Admin.'); return; }
            throw new Error(`HTTP ${response.status}: ${err}`);
        }
        const subjects = await apiCall(`/api/admin/subjects`);
        wizardData.subjects = subjects; allSubjectsData = subjects;
        renderSubjectsList(subjects);
        alert('Subject added successfully!');
    } catch (error) {
        console.error('Failed to add subject:', error);
        alert(`Failed to add subject: ${error.message}`);
    }
}

async function editSubject(id) {
    try {
        const subject = await apiCall(`/api/admin/subjects/${id}`);
        currentEditingSubject = subject;
        showEditSubjectModal(subject);
    } catch (error) { alert('Failed to load subject details'); }
}

function showEditSubjectModal(subject) {
    const selectedFacultyIds = subject.faculty ? subject.faculty.map(f => f.id) : [];
    const modal = document.createElement('div');
    modal.className = 'dialog-overlay';
    modal.id = 'editSubjectModal';
    modal.innerHTML = `
        <div class="dialog-box blue-dialog">
            <div class="dialog-header" style="padding:1.2rem 1.5rem 0.5rem;border-bottom:1px solid rgba(255,255,255,0.1)">
                <h3 style="margin:0;font-size:1.1rem;color:#f1f5f9">Edit Subject</h3>
            </div>
            <div style="padding:1.2rem 1.5rem;overflow-y:auto;max-height:70vh">
            <form id="editSubjectForm">
                <div class="form-group"><label>Subject Name</label><input type="text" id="editSubjectName" class="form-control" value="${subject.name}" required></div>
                <div class="form-group"><label>Subject Code</label><input type="text" id="editSubjectCode" class="form-control" value="${subject.code}" required></div>
                <div class="form-group"><label>Department</label>
                    <select id="editSubjectDepartment" class="form-control">
                        <option value="CSE" ${subject.department==='CSE'?'selected':''}>Computer Science & Engineering</option>
                        <option value="ECE" ${subject.department==='ECE'?'selected':''}>Electronics & Communication</option>
                        <option value="ME"  ${subject.department==='ME' ?'selected':''}>Mechanical Engineering</option>
                        <option value="CE"  ${subject.department==='CE' ?'selected':''}>Civil Engineering</option>
                        <option value="MATH"${subject.department==='MATH'?'selected':''}>Mathematics & Sciences</option>
                    </select></div>
                <div class="form-group"><label>Type</label>
                    <select id="editSubjectType" class="form-control" onchange="handleEditSubjectTypeChange()">
                        <option value="THEORY"  ${subject.type==='THEORY'  ?'selected':''}>Theory</option>
                        <option value="LAB"     ${subject.type==='LAB'     ?'selected':''}>Lab</option>
                        <option value="ELECTIVE"${subject.type==='ELECTIVE'?'selected':''}>Elective</option>
                    </select></div>
                <div class="form-group"><label>Sessions per Week</label><input type="number" id="editSessionsPerWeek" class="form-control" value="${subject.sessionsPerWeek}" min="1" max="10"></div>
                <div class="form-group" id="editElectiveGroupField" style="display:${subject.type==='ELECTIVE'?'block':'none'}">
                    <label>Elective Group</label><input type="text" id="editElectiveGroup" class="form-control" value="${subject.electiveGroup||''}" placeholder="e.g. AI/ML, VLSI, IoT"></div>
                <div class="form-group"><label>Assigned Faculty</label>
                    <div class="faculty-selection" style="max-height:150px;overflow-y:auto;border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:0.5rem">
                        ${renderFacultyCheckboxes(selectedFacultyIds)}
                    </div></div>
                <div class="form-group"><label>Features</label>
                    <div class="checkbox-group">
                        <label><input type="checkbox" id="editRequiresLab" ${subject.requiresLab?'checked':''}> Requires Lab</label>
                        <label><input type="checkbox" id="editIsElective" ${subject.isElective?'checked':''} ${subject.type==='ELECTIVE'?'disabled':''}> Is Elective</label>
                    </div></div>
                <div class="modal-actions" style="display:flex;gap:0.75rem;justify-content:flex-end;padding-top:1rem">
                    <button type="button" class="btn btn-secondary" onclick="closeModal('editSubjectModal')">Cancel</button>
                    <button type="submit" class="btn btn-primary">Update Subject</button>
                </div>
            </form>
            </div>
        </div>`;
    modal.querySelector('#editSubjectForm').addEventListener('submit', async (e) => {
        e.preventDefault(); await updateSubject(); closeModal('editSubjectModal');
    });
    document.body.appendChild(modal);
    setTimeout(() => modal.classList.add('active'), 10);
}

function handleEditSubjectTypeChange() {
    const type = document.getElementById('editSubjectType').value;
    document.getElementById('editElectiveGroupField').style.display = type === 'ELECTIVE' ? 'block' : 'none';
    const cb = document.getElementById('editIsElective');
    if (type === 'ELECTIVE') { cb.checked = true; cb.disabled = true; } else { cb.disabled = false; }
}

async function updateSubject() {
    if (!currentEditingSubject) return;
    const selectedFacultyIds = Array.from(document.querySelectorAll('input[name="faculty"]:checked')).map(cb => parseInt(cb.value));
    const subjectData = {
        name:           document.getElementById('editSubjectName').value,
        code:           document.getElementById('editSubjectCode').value,
        department:     document.getElementById('editSubjectDepartment').value,
        type:           document.getElementById('editSubjectType').value,
        sessionsPerWeek:parseInt(document.getElementById('editSessionsPerWeek').value),
        electiveGroup:  document.getElementById('editElectiveGroup').value || null,
        requiresLab:    document.getElementById('editRequiresLab').checked,
        isElective:     document.getElementById('editIsElective').checked,
        faculty:        selectedFacultyIds
    };
    try {
        await apiCall(`/api/admin/subjects/${currentEditingSubject.id}`, { method: 'PUT', body: JSON.stringify(subjectData) });
        const subjects = await apiCall(`/api/admin/subjects`);
        wizardData.subjects = subjects; allSubjectsData = subjects;
        renderSubjectsList(subjects);
        alert('Subject updated successfully!');
        currentEditingSubject = null;
    } catch (error) { alert('Failed to update subject: ' + error.message); }
}

async function removeSubject(id) {
    if (!confirm('Are you sure you want to remove this subject?')) return;
    try {
        await apiCall(`/api/admin/subjects/${id}`, { method: 'DELETE' });
        const subjects = await apiCall(`/api/admin/subjects`);
        wizardData.subjects = subjects; allSubjectsData = subjects;
        renderSubjectsList(subjects);
    } catch (error) { alert('Failed to remove subject: ' + error.message); }
}

// ── ADD ROOM ──────────────────────────────────────────────────────────────

function showAddRoomModal() {
    const existing = document.getElementById('addRoomModal');
    if (existing) existing.remove();
    const modal = document.createElement('div');
    modal.className = 'dialog-overlay';
    modal.id = 'addRoomModal';
    modal.innerHTML = `
        <div class="dialog-box blue-dialog">
            <div class="dialog-header" style="padding:1.2rem 1.5rem 0.5rem;border-bottom:1px solid rgba(255,255,255,0.1)">
                <h3 style="margin:0;font-size:1.1rem;color:#f1f5f9">Add Room</h3>
            </div>
            <div style="padding:1.2rem 1.5rem;overflow-y:auto">
            <form id="addRoomForm">
                <div class="form-group"><label>Room Name</label><input type="text" id="roomName" class="form-control" placeholder="e.g. Computer Lab 1" required></div>
                <div class="form-group"><label>Room Number</label><input type="text" id="roomNumber" class="form-control" placeholder="e.g. CS-101" required></div>
                <div class="form-group"><label>Type</label>
                    <select id="roomType" class="form-control">
                        <option value="CLASSROOM">Classroom</option>
                        <option value="COMPUTER_LAB">Computer Lab</option>
                        <option value="LABORATORY">Laboratory</option>
                        <option value="SEMINAR_HALL">Seminar Hall</option>
                    </select></div>
                <div class="form-group"><label>Capacity</label><input type="number" id="roomCapacity" class="form-control" value="60" min="10" max="500"></div>
                <div class="form-group"><label>Floor</label><input type="text" id="roomFloor" class="form-control" placeholder="e.g. Ground, 1st, 2nd"></div>
                <div class="form-group"><label>Features</label>
                    <div class="checkbox-group">
                        <label><input type="checkbox" id="hasProjector"> Has Projector</label>
                        <label><input type="checkbox" id="hasAC"> Has AC</label>
                        <label><input type="checkbox" id="hasLabSystems"> Has Lab Systems</label>
                    </div></div>
                <div class="modal-actions" style="display:flex;gap:0.75rem;justify-content:flex-end;padding-top:1rem">
                    <button type="button" class="btn btn-secondary" onclick="closeModal('addRoomModal')">Cancel</button>
                    <button type="submit" class="btn btn-primary">Add Room</button>
                </div>
            </form>
            </div>
        </div>`;
    modal.querySelector('#addRoomForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = modal.querySelector('button[type="submit"]');
        btn.disabled = true; btn.textContent = 'Adding...';
        await addRoom();
        btn.disabled = false; btn.textContent = 'Add Room';
        closeModal('addRoomModal');
    });
    document.body.appendChild(modal);
    setTimeout(() => modal.classList.add('active'), 10);
}

async function addRoom() {
    const room = {
        name:        document.getElementById('roomName').value.trim(),
        roomNumber:  document.getElementById('roomNumber').value.trim(),
        type:        document.getElementById('roomType').value,
        capacity:    parseInt(document.getElementById('roomCapacity').value),
        floor:       document.getElementById('roomFloor')?.value.trim() || '',
        hasProjector:document.getElementById('hasProjector')?.checked || false,
        hasAC:       document.getElementById('hasAC')?.checked || false,
        hasLabSystems:document.getElementById('hasLabSystems')?.checked || false,
        status:      'AVAILABLE'
    };
    try {
        await apiCall(`/api/admin/rooms`, { method: 'POST', body: JSON.stringify(room) });
        const rooms = await apiCall(`/api/admin/rooms`);
        wizardData.rooms = rooms; allRoomsData = rooms;
        renderRoomsList(rooms);
        alert('Room added successfully!');
    } catch (error) { alert('Failed to add room: ' + error.message); }
}

async function removeRoom(id) {
    if (!confirm('Are you sure you want to remove this room?')) return;
    try {
        await apiCall(`/api/admin/rooms/${id}`, { method: 'DELETE' });
        const rooms = await apiCall(`/api/admin/rooms`);
        wizardData.rooms = rooms; allRoomsData = rooms;
        renderRoomsList(rooms);
    } catch (error) { alert('Failed to remove room: ' + error.message); }
}

// ── BATCH MANAGEMENT ──────────────────────────────────────────────────────

function renderSubjectCheckboxes(selectedSubjectIds) {
    return allSubjectsData.map(s => `
        <label class="subject-checkbox">
            <input type="checkbox" name="subjects" value="${s.id}" ${selectedSubjectIds.includes(s.id) ? 'checked' : ''}>
            ${s.name} (${s.code}) - ${s.department}
        </label>`).join('');
}

function showAddBatchModal() {
    const modal = document.createElement('div');
    modal.className = 'dialog-overlay'; modal.id = 'addBatchModal';
    modal.innerHTML = `<div class="dialog-box blue-dialog">
        <div class="dialog-header" style="padding:1.2rem 1.5rem 0.5rem;border-bottom:1px solid rgba(255,255,255,0.1)"><h3 style="margin:0;font-size:1.1rem;color:#f1f5f9">Add Batch</h3></div>
        <div style="padding:1.2rem 1.5rem;overflow-y:auto;max-height:70vh"><form id="addBatchForm">
            <div class="form-group"><label>Batch Name</label><input type="text" id="batchName" class="form-control" required></div>
            <div class="form-group"><label>Batch Code</label><input type="text" id="batchCode" class="form-control" required></div>
            <div class="form-group"><label>Department</label><select id="batchDepartment" class="form-control">
                <option value="CSE">CSE</option><option value="ECE">ECE</option>
                <option value="ME">ME</option><option value="CE">CE</option><option value="MATH">MATH</option>
            </select></div>
            <div class="form-group"><label>Program Type</label><select id="programType" class="form-control">
                <option value="UG">Undergraduate</option><option value="PG">Postgraduate</option><option value="PhD">PhD</option>
            </select></div>
            <div class="form-group"><label>Semester</label><input type="number" id="semester" class="form-control" value="1" min="1" max="8"></div>
            <div class="form-group"><label>Student Count</label><input type="number" id="studentCount" class="form-control" value="60"></div>
            <div class="form-group"><label>Max Classes per Day</label><input type="number" id="maxClassesPerDay" class="form-control" value="6"></div>
            <div class="form-group"><label>Assigned Subjects</label>
                <div class="subject-selection" style="max-height:120px;overflow-y:auto;border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:0.5rem">
                    ${renderSubjectCheckboxes([])}
                </div></div>
            <div class="modal-actions" style="display:flex;gap:0.75rem;justify-content:flex-end;padding-top:1rem">
                <button type="button" class="btn btn-secondary" onclick="closeModal('addBatchModal')">Cancel</button>
                <button type="submit" class="btn btn-primary">Add Batch</button>
            </div>
        </form></div></div>`;
    modal.querySelector('#addBatchForm').addEventListener('submit', async (e) => {
        e.preventDefault(); await addBatch(); closeModal('addBatchModal');
    });
    document.body.appendChild(modal);
    setTimeout(() => modal.classList.add('active'), 10);
}

async function addBatch() {
    const batch = {
        name:           document.getElementById('batchName').value,
        code:           document.getElementById('batchCode').value,
        department:     document.getElementById('batchDepartment').value,
        programType:    document.getElementById('programType').value,
        semester:       parseInt(document.getElementById('semester').value),
        studentCount:   parseInt(document.getElementById('studentCount').value),
        maxClassesPerDay:parseInt(document.getElementById('maxClassesPerDay').value),
        subjects: Array.from(document.querySelectorAll('input[name="subjects"]:checked')).map(cb => parseInt(cb.value))
    };
    try {
        await apiCall(`/api/admin/batches`, { method: 'POST', body: JSON.stringify(batch) });
        const batches = await apiCall(`/api/admin/batches`);
        wizardData.batches = batches; allBatchesData = batches; renderBatchesList(batches);
        alert('Batch added successfully!');
    } catch (error) { alert('Failed to add batch: ' + error.message); }
}

async function editBatch(id) {
    try { const batch = await apiCall(`/api/admin/batches/${id}`); currentEditingBatch = batch; showEditBatchModal(batch); }
    catch (error) { alert('Failed to load batch details'); }
}

function showEditBatchModal(batch) {
    const selectedSubjectIds = batch.subjects ? batch.subjects.map(s => s.id) : [];
    const modal = document.createElement('div');
    modal.className = 'dialog-overlay'; modal.id = 'editBatchModal';
    modal.innerHTML = `<div class="dialog-box blue-dialog">
        <div class="dialog-header" style="padding:1.2rem 1.5rem 0.5rem;border-bottom:1px solid rgba(255,255,255,0.1)"><h3 style="margin:0;font-size:1.1rem;color:#f1f5f9">Edit Batch</h3></div>
        <div style="padding:1.2rem 1.5rem;overflow-y:auto;max-height:70vh"><form id="editBatchForm">
            <div class="form-group"><label>Batch Name</label><input type="text" id="editBatchName" class="form-control" value="${batch.name}" required></div>
            <div class="form-group"><label>Batch Code</label><input type="text" id="editBatchCode" class="form-control" value="${batch.code}" required></div>
            <div class="form-group"><label>Department</label><select id="editBatchDepartment" class="form-control">
                <option value="CSE" ${batch.department==='CSE'?'selected':''}>CSE</option>
                <option value="ECE" ${batch.department==='ECE'?'selected':''}>ECE</option>
                <option value="ME"  ${batch.department==='ME' ?'selected':''}>ME</option>
                <option value="CE"  ${batch.department==='CE' ?'selected':''}>CE</option>
                <option value="MATH"${batch.department==='MATH'?'selected':''}>MATH</option>
            </select></div>
            <div class="form-group"><label>Program Type</label><select id="editProgramType" class="form-control">
                <option value="UG" ${batch.programType==='UG'?'selected':''}>Undergraduate</option>
                <option value="PG" ${batch.programType==='PG'?'selected':''}>Postgraduate</option>
                <option value="PhD"${batch.programType==='PhD'?'selected':''}>PhD</option>
            </select></div>
            <div class="form-group"><label>Semester</label><input type="number" id="editSemester" class="form-control" value="${batch.semester}" min="1" max="8"></div>
            <div class="form-group"><label>Student Count</label><input type="number" id="editStudentCount" class="form-control" value="${batch.studentCount}"></div>
            <div class="form-group"><label>Max Classes per Day</label><input type="number" id="editMaxClassesPerDay" class="form-control" value="${batch.maxClassesPerDay}"></div>
            <div class="form-group"><label>Assigned Subjects</label>
                <div class="subject-selection" style="max-height:120px;overflow-y:auto;border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:0.5rem">
                    ${renderSubjectCheckboxes(selectedSubjectIds)}
                </div></div>
            <div class="modal-actions" style="display:flex;gap:0.75rem;justify-content:flex-end;padding-top:1rem">
                <button type="button" class="btn btn-secondary" onclick="closeModal('editBatchModal')">Cancel</button>
                <button type="submit" class="btn btn-primary">Update Batch</button>
            </div>
        </form></div></div>`;
    modal.querySelector('#editBatchForm').addEventListener('submit', async (e) => {
        e.preventDefault(); await updateBatch(); closeModal('editBatchModal');
    });
    document.body.appendChild(modal);
    setTimeout(() => modal.classList.add('active'), 10);
}

async function updateBatch() {
    if (!currentEditingBatch) return;
    const batchData = {
        name:            document.getElementById('editBatchName').value,
        code:            document.getElementById('editBatchCode').value,
        department:      document.getElementById('editBatchDepartment').value,
        programType:     document.getElementById('editProgramType').value,
        semester:        parseInt(document.getElementById('editSemester').value),
        studentCount:    parseInt(document.getElementById('editStudentCount').value),
        maxClassesPerDay:parseInt(document.getElementById('editMaxClassesPerDay').value),
        subjects: Array.from(document.querySelectorAll('input[name="subjects"]:checked')).map(cb => parseInt(cb.value))
    };
    try {
        await apiCall(`/api/admin/batches/${currentEditingBatch.id}`, { method: 'PUT', body: JSON.stringify(batchData) });
        const batches = await apiCall(`/api/admin/batches`);
        wizardData.batches = batches; allBatchesData = batches; renderBatchesList(batches);
        alert('Batch updated successfully!'); currentEditingBatch = null;
    } catch (error) { alert('Failed to update batch: ' + error.message); }
}

async function removeBatch(id) {
    if (!confirm('Are you sure you want to remove this batch?')) return;
    try {
        await apiCall(`/api/admin/batches/${id}`, { method: 'DELETE' });
        const batches = await apiCall(`/api/admin/batches`);
        wizardData.batches = batches; allBatchesData = batches; renderBatchesList(batches);
    } catch (error) { alert('Failed to remove batch: ' + error.message); }
}

// ── UTILITIES ─────────────────────────────────────────────────────────────

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) { modal.classList.remove('active'); setTimeout(() => modal.remove(), 300); }
}

function showFallbackData() {
    const sc = document.getElementById('subjectsList');
    if (sc) sc.innerHTML = `<table class="data-table"><thead><tr><th>Subject Code</th><th>Subject Name</th><th>Type</th><th>Department</th><th>Faculty</th><th>Sessions/Week</th><th>Actions</th></tr></thead><tbody><tr><td colspan="7" style="text-align:center;color:var(--text-secondary);padding:2rem">Could not load subjects. Check backend connection.</td></tr></tbody></table>`;
    const rc = document.getElementById('roomsList');
    if (rc) rc.innerHTML = `<table class="data-table"><thead><tr><th>Room Number</th><th>Name</th><th>Type</th><th>Capacity</th><th>Actions</th></tr></thead><tbody><tr><td colspan="5" style="text-align:center;color:var(--text-secondary);padding:2rem">Could not load rooms. Check backend connection.</td></tr></tbody></table>`;
}

async function saveAndGenerate() {
    try {
        await apiCall(`/api/admin/configuration`, { method: 'PUT', body: JSON.stringify(wizardData.config) });
        alert('Configuration saved successfully!');
        if (confirm('Would you like to generate the timetable now?')) window.location.href = "/admin-dashboard.html";
    } catch (error) { alert('Failed to save configuration: ' + error.message); }
}