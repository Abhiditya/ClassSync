// Room Management JavaScript
// API calls use relative paths — no base URL needed
let allRoomsData = [];
let currentEditingRoom = null;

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
    
    // Load rooms
    loadRooms();
    loadRoomStats();
    loadUtilizationData();
});

async function loadRooms() {
    try {
        const rooms = await apiCall(`/api/admin/rooms`);
        allRoomsData = rooms;
        renderRoomsGrid(rooms);
        updateStats(rooms);
    } catch (error) {
        console.error('Failed to load rooms:', error);
        // Show fallback data
        showFallbackRooms();
    }
}

function renderRoomsGrid(rooms) {
    const container = document.querySelector('.room-grid');
    if (!container) return;
    
    container.innerHTML = rooms.map(room => {
        const statusClass = room.status.toLowerCase().replace('_', '-');
        const occupancyPercentage = room.capacity > 0 ? Math.round((room.currentOccupancy || 0) / room.capacity * 100) : 0;
        const isOverCapacity = room.currentOccupancy > room.capacity;
        
        return `
        <div class="room-card ${statusClass} ${isOverCapacity ? 'over-capacity' : ''}" data-room-id="${room.id}">
            <div class="room-header">
                <h3>${room.name}</h3>
                <span class="badge badge-${statusClass}">${formatStatus(room.status)}</span>
            </div>
            <span class="room-type">${formatRoomType(room.type)}</span>
            <div class="room-stats">
                <div class="stat">
                    <span class="stat-label">Capacity</span>
                    <span class="stat-value">${room.capacity}</span>
                </div>
                <div class="stat">
                    <span class="stat-label">Occupancy</span>
                    <span class="stat-value ${isOverCapacity ? 'text-danger' : ''}">${room.currentOccupancy || 0}</span>
                </div>
            </div>
            ${room.hasProjector || room.hasAC || room.hasLabSystems ? `
                <div class="room-equipment">
                    ${room.hasProjector ? '<span class="equip-badge">Projector</span>' : ''}
                    ${room.hasAC ? '<span class="equip-badge">AC</span>' : ''}
                    ${room.hasLabSystems ? '<span class="equip-badge">Lab Systems</span>' : ''}
                </div>
            ` : ''}
            ${room.status === 'MAINTENANCE' && room.maintenanceUntil ? `
                <div class="room-maintenance">
                    <p>Under maintenance until ${room.maintenanceUntil}</p>
                </div>
            ` : ''}
            ${isOverCapacity ? `
                <div class="room-warning">
                    <p>⚠️ Exceeded by ${room.currentOccupancy - room.capacity} students</p>
                    <button class="btn btn-sm btn-warning" onclick="suggestAlternativeRoom(${room.id})">Suggest Room</button>
                </div>
            ` : ''}
            <div class="room-actions">
                <button class="btn btn-sm btn-text" onclick="editRoom(${room.id})">Edit</button>
                <button class="btn btn-sm btn-danger" onclick="deleteRoom(${room.id})">Delete</button>
            </div>
        </div>
        `;
    }).join('');
}

function updateStats(rooms) {
    const total = rooms.length;
    const available = rooms.filter(r => r.status === 'AVAILABLE').length;
    const occupied = rooms.filter(r => r.status === 'OCCUPIED').length;
    const maintenance = rooms.filter(r => r.status === 'MAINTENANCE').length;
    const utilization = total > 0 ? Math.round(occupied / total * 100) : 0;
    
    // Update stat cards
    const statCards = document.querySelectorAll('.stats-grid .stat-card');
    if (statCards.length >= 4) {
        statCards[0].querySelector('h3').textContent = total;
        statCards[1].querySelector('h3').textContent = available;
        statCards[2].querySelector('h3').textContent = utilization + '%';
        statCards[2].querySelector('.stat-sub').textContent = `${occupied} rooms occupied`;
        statCards[3].querySelector('h3').textContent = maintenance;
    }
}

async function loadRoomStats() {
    try {
        const rooms = await apiCall(`/api/admin/rooms`);
        updateStats(rooms);
    } catch (error) {
        console.error('Failed to load room stats:', error);
    }
}

async function loadUtilizationData() {
    try {
        const rooms = await apiCall(`/api/admin/rooms`);
        renderUtilizationChart(rooms);
    } catch (error) {
        console.error('Failed to load utilization data:', error);
    }
}

function renderUtilizationChart(rooms) {
    const container = document.querySelector('.utilization-chart');
    if (!container) return;
    
    // Calculate utilization for each room
    const utilizationData = rooms.map(room => {
        const utilization = room.capacity > 0 ? Math.round((room.currentOccupancy || 0) / room.capacity * 100) : 0;
        return {
            name: room.name,
            utilization: utilization
        };
    }).sort((a, b) => b.utilization - a.utilization).slice(0, 10); // Top 10
    
    container.innerHTML = utilizationData.map(item => {
        const barClass = item.utilization >= 80 ? 'high' : item.utilization >= 50 ? 'medium' : 'low';
        return `
            <div class="util-item">
                <span class="util-name">${item.name}</span>
                <div class="util-bar-container">
                    <div class="util-bar ${barClass}" style="width: ${item.utilization}%">
                        <span>${item.utilization}%</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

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
                <div class="form-group">
                    <label>Room Name</label>
                    <input type="text" id="roomName" class="form-control" placeholder="e.g. Computer Lab 1" required>
                </div>
                <div class="form-group">
                    <label>Room Number</label>
                    <input type="text" id="roomNumber" class="form-control" placeholder="e.g. CS-101" required>
                </div>
                <div class="form-group">
                    <label>Type</label>
                    <select id="roomType" class="form-control">
                        <option value="CLASSROOM">Classroom</option>
                        <option value="COMPUTER_LAB">Computer Lab</option>
                        <option value="LABORATORY">Laboratory</option>
                        <option value="SEMINAR_HALL">Seminar Hall</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Capacity</label>
                    <input type="number" id="capacity" class="form-control" value="60" min="1">
                </div>
                <div class="form-group">
                    <label>Floor</label>
                    <input type="text" id="roomFloor" class="form-control" placeholder="e.g. Ground, 1st, 2nd">
                </div>
                <div class="form-group">
                    <label>Features</label>
                    <div class="checkbox-group">
                        <label><input type="checkbox" id="hasProjector"> Projector</label>
                        <label><input type="checkbox" id="hasAC"> AC</label>
                        <label><input type="checkbox" id="hasLabSystems"> Lab Systems</label>
                    </div>
                </div>
                <div class="modal-actions" style="display:flex;gap:0.75rem;justify-content:flex-end;padding-top:1rem">
                    <button type="button" class="btn btn-secondary" onclick="closeModal('addRoomModal')">Cancel</button>
                    <button type="submit" class="btn btn-primary">Add Room</button>
                </div>
            </form>
            </div>
        </div>
    `;
    // Attach listener BEFORE appending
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
        name: document.getElementById('roomName').value.trim(),
        roomNumber: document.getElementById('roomNumber').value.trim(),
        type: document.getElementById('roomType').value,
        capacity: parseInt(document.getElementById('capacity').value),
        floor: document.getElementById('roomFloor')?.value.trim() || '',
        hasProjector: document.getElementById('hasProjector').checked,
        hasAC: document.getElementById('hasAC').checked,
        hasLabSystems: document.getElementById('hasLabSystems').checked,
        status: 'AVAILABLE'
    };
    
    try {
        await apiCall(`/api/admin/rooms`, {
            method: 'POST',
            body: JSON.stringify(room)
        });
        
        loadRooms();
        loadRoomStats();
        alert('Room added successfully!');
    } catch (error) {
        console.error('Failed to add room:', error);
        alert('Failed to add room');
    }
}

async function deleteRoom(id) {
    if (!confirm('Are you sure you want to delete this room?')) return;
    
    try {
        await apiCall(`/api/admin/rooms/${id}`, {
            method: 'DELETE'
        });
        
        loadRooms();
        loadRoomStats();
        alert('Room deleted successfully!');
    } catch (error) {
        console.error('Failed to delete room:', error);
        alert('Failed to delete room');
    }
}

async function editRoom(id) {
    try {
        const room = await apiCall(`/api/admin/rooms/${id}`);
        currentEditingRoom = room;
        showEditRoomModal(room);
    } catch (error) {
        console.error('Failed to load room for editing:', error);
        alert('Failed to load room details');
    }
}

function showEditRoomModal(room) {
    const existing = document.getElementById('editRoomModal');
    if (existing) existing.remove();
    const modal = document.createElement('div');
    modal.className = 'dialog-overlay';
    modal.id = 'editRoomModal';
    modal.innerHTML = `
        <div class="dialog-box blue-dialog">
            <div class="dialog-header" style="padding:1.2rem 1.5rem 0.5rem;border-bottom:1px solid rgba(255,255,255,0.1)">
                <h3 style="margin:0;font-size:1.1rem;color:#f1f5f9">Edit Room</h3>
            </div>
            <div style="padding:1.2rem 1.5rem;overflow-y:auto;max-height:80vh">
            <form id="editRoomForm">
                <div class="form-group">
                    <label>Room Name</label>
                    <input type="text" id="editRoomName" class="form-control" value="${room.name}" required>
                </div>
                <div class="form-group">
                    <label>Room Number</label>
                    <input type="text" id="editRoomNumber" class="form-control" value="${room.roomNumber}" required>
                </div>
                <div class="form-group">
                    <label>Type</label>
                    <select id="editRoomType" class="form-control">
                        <option value="CLASSROOM" ${room.type === 'CLASSROOM' ? 'selected' : ''}>Classroom</option>
                        <option value="COMPUTER_LAB" ${room.type === 'COMPUTER_LAB' ? 'selected' : ''}>Computer Lab</option>
                        <option value="LABORATORY" ${room.type === 'LABORATORY' ? 'selected' : ''}>Laboratory</option>
                        <option value="SEMINAR_HALL" ${room.type === 'SEMINAR_HALL' ? 'selected' : ''}>Seminar Hall</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Capacity</label>
                    <input type="number" id="editCapacity" class="form-control" value="${room.capacity}" min="1" required>
                </div>
                <div class="form-group">
                    <label>Floor</label>
                    <input type="text" id="editFloor" class="form-control" value="${room.floor || ''}" placeholder="e.g., 1, 2, G">
                </div>
                <div class="form-group">
                    <label>Status</label>
                    <select id="editStatus" class="form-control">
                        <option value="AVAILABLE" ${room.status === 'AVAILABLE' ? 'selected' : ''}>Available</option>
                        <option value="OCCUPIED" ${room.status === 'OCCUPIED' ? 'selected' : ''}>Occupied</option>
                        <option value="MAINTENANCE" ${room.status === 'MAINTENANCE' ? 'selected' : ''}>Maintenance</option>
                    </select>
                </div>
                ${room.status === 'MAINTENANCE' ? `
                    <div class="form-group">
                        <label>Maintenance Until</label>
                        <input type="text" id="editMaintenanceUntil" class="form-control" value="${room.maintenanceUntil || ''}" placeholder="e.g., Oct 28, 2024">
                    </div>
                ` : ''}
                <div class="form-group">
                    <label>Features</label>
                    <div class="checkbox-group">
                        <label><input type="checkbox" id="editHasProjector" ${room.hasProjector ? 'checked' : ''}> Projector</label>
                        <label><input type="checkbox" id="editHasAC" ${room.hasAC ? 'checked' : ''}> AC</label>
                        <label><input type="checkbox" id="editHasLabSystems" ${room.hasLabSystems ? 'checked' : ''}> Lab Systems</label>
                    </div>
                </div>
                <div class="modal-actions" style="display:flex;gap:0.75rem;justify-content:flex-end;padding-top:1rem">
                    <button type="button" class="btn btn-secondary" onclick="closeModal('editRoomModal')">Cancel</button>
                    <button type="submit" class="btn btn-primary">Update Room</button>
                </div>
            </form>
            </div>
        </div>
    `;
    // Attach listener BEFORE appending
    modal.querySelector('#editRoomForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = modal.querySelector('button[type="submit"]');
        btn.disabled = true; btn.textContent = 'Updating...';
        await updateRoom();
        btn.disabled = false; btn.textContent = 'Update Room';
        closeModal('editRoomModal');
    });
    document.body.appendChild(modal);
    setTimeout(() => modal.classList.add('active'), 10);
}

async function updateRoom() {
    if (!currentEditingRoom) return;
    
    const roomData = {
        name: document.getElementById('editRoomName').value,
        roomNumber: document.getElementById('editRoomNumber').value,
        type: document.getElementById('editRoomType').value,
        capacity: parseInt(document.getElementById('editCapacity').value),
        floor: document.getElementById('editFloor').value,
        status: document.getElementById('editStatus').value,
        hasProjector: document.getElementById('editHasProjector').checked,
        hasAC: document.getElementById('editHasAC').checked,
        hasLabSystems: document.getElementById('editHasLabSystems').checked,
        maintenanceUntil: document.getElementById('editMaintenanceUntil')?.value || null
    };
    
    try {
        await apiCall(`/api/admin/rooms/${currentEditingRoom.id}`, {
            method: 'PUT',
            body: JSON.stringify(roomData)
        });
        
        loadRooms();
        loadRoomStats();
        alert('Room updated successfully!');
        currentEditingRoom = null;
    } catch (error) {
        console.error('Failed to update room:', error);
        alert('Failed to update room');
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
        setTimeout(() => modal.remove(), 300);
    }
}

// Filter rooms functionality
function filterRooms(filterType, btnElement) {
    // Update active tab
    document.querySelectorAll('.filter-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    btnElement.classList.add('active');
    
    // Filter rooms based on data
    const roomCards = document.querySelectorAll('.room-card');
    
    roomCards.forEach(card => {
        const roomId = parseInt(card.dataset.roomId);
        const room = allRoomsData.find(r => r.id === roomId);
        
        if (!room) {
            card.style.display = 'none';
            return;
        }
        
        let shouldShow = false;
        
        switch(filterType) {
            case 'all':
                shouldShow = true;
                break;
            case 'classroom':
                shouldShow = room.type === 'CLASSROOM';
                break;
            case 'lab':
                shouldShow = room.type === 'COMPUTER_LAB' || room.type === 'LABORATORY';
                break;
            case 'seminar':
                shouldShow = room.type === 'SEMINAR_HALL';
                break;
            case 'available':
                shouldShow = room.status === 'AVAILABLE';
                break;
        }
        
        card.style.display = shouldShow ? '' : 'none';
    });
}

// Helper functions
function formatStatus(status) {
    return status.replace('_', ' ');
}

function formatRoomType(type) {
    return type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
}

function showFallbackRooms() {
    const container = document.querySelector('.room-grid');
    if (!container) return;
    
    container.innerHTML = `
        <div class="room-card available">
            <div class="room-header">
                <h3>Room 101</h3>
                <span class="badge badge-green">Available</span>
            </div>
            <span class="room-type">Classroom</span>
            <div class="room-stats">
                <div class="stat">
                    <span class="stat-label">Capacity</span>
                    <span class="stat-value">60</span>
                </div>
                <div class="stat">
                    <span class="stat-label">Occupancy</span>
                    <span class="stat-value">0</span>
                </div>
            </div>
            <div class="room-equipment">
                <span class="equip-badge">Projector</span>
                <span class="equip-badge">AC</span>
            </div>
        </div>
    `;
}

async function suggestAlternativeRoom(roomId) {
    try {
        const rooms = await apiCall(`/api/admin/rooms`);
        const currentRoom = rooms.find(r => r.id === roomId);
        if (!currentRoom) return;
        
        // Find available rooms with sufficient capacity
        const alternatives = rooms.filter(r => 
            r.id !== roomId && 
            r.status === 'AVAILABLE' && 
            r.capacity >= currentRoom.currentOccupancy
        ).slice(0, 3);
        
        if (alternatives.length === 0) {
            alert('No suitable alternative rooms found.');
            return;
        }
        
        const alternativesList = alternatives.map(r => 
            `${r.name} (Capacity: ${r.capacity}, Room: ${r.roomNumber})`
        ).join('\n');
        
        alert(`Suggested alternative rooms:\n\n${alternativesList}`);
    } catch (error) {
        console.error('Failed to find alternative rooms:', error);
        alert('Failed to find alternative rooms');
    }
}
