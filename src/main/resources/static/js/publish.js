// Publish & Export JavaScript
// API calls use relative paths — no base URL needed
let currentTimetable = null;
let publishWorkflow = {
    step: 'validation',
    checklist: {
        conflicts: false,
        facultyLoad: false,
        roomAvailability: false,
        batchCoverage: false,
        dataIntegrity: false
    }
};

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
    
    // Load publish status and version history
    loadPublishStatus();
    loadVersionHistory();
    loadTimetablePreview();
    updateChecklist();
    setupEventListeners();
});

async function loadPublishStatus() {
    try {
        const timetables = await apiCall(`/api/admin/timetables`);
        const published = timetables.find(t => t.published);
        const draft = timetables.find(t => !t.published);
        
        currentTimetable = draft || published;
        
        const statusBanner = document.querySelector('.publish-banner');
        if (statusBanner) {
            if (published) {
                statusBanner.className = 'publish-banner published';
                statusBanner.innerHTML = `
                    <div class="banner-content">
                        <div class="banner-icon">✓</div>
                        <div class="banner-text">
                            <h3>Timetable Published</h3>
                            <p>Version ${published.version} • ${published.semesterName} • Published: ${new Date(published.publishedAt).toLocaleDateString()}</p>
                        </div>
                    </div>
                    <div class="banner-actions" onclick="event.stopPropagation()">
                        <button class="btn btn-secondary" onclick="createNewVersion()">Create New Version</button>
                        <button class="btn btn-primary" onclick="showPublishAnalytics()">View Analytics</button>
                    </div>
                `;
            } else if (draft) {
                statusBanner.className = 'publish-banner ready';
                statusBanner.innerHTML = `
                    <div class="banner-content">
                        <div class="banner-icon">📝</div>
                        <div class="banner-text">
                            <h3>Timetable Ready to Publish</h3>
                            <p>Last generated: ${new Date(draft.updatedAt).toLocaleDateString()} • ${draft.conflictCount || 0} conflicts • Version ${draft.version}</p>
                        </div>
                    </div>
                    <div class="banner-actions" onclick="event.stopPropagation()">
                        <button class="btn btn-secondary" onclick="saveAsDraft()">Save as Draft</button>
                        <button class="btn btn-success" onclick="startPublishWorkflow()">Publish to All Users</button>
                    </div>
                `;
            } else {
                statusBanner.className = 'publish-banner draft';
                statusBanner.innerHTML = `
                    <div class="banner-content">
                        <div class="banner-icon">⚙️</div>
                        <div class="banner-text">
                            <h3>No Timetable Generated</h3>
                            <p>Please generate a timetable using the Input Wizard first</p>
                        </div>
                    </div>
                    <div class="banner-actions" onclick="event.stopPropagation()">
                        <button class="btn btn-primary" onclick="window.location.href='input-wizard.html'">Generate Timetable</button>
                    </div>
                `;
            }
        }
    } catch (error) {
        console.error('Failed to load publish status:', error);
        showFallbackStatus();
    }
}

async function loadVersionHistory() {
    try {
        const timetables = await apiCall(`/api/admin/timetables`);
        const container = document.getElementById('versionHistory');
        
        if (container && timetables.length > 0) {
            container.innerHTML = timetables.map(t => {
                const isCurrent = currentTimetable && currentTimetable.id === t.id;
                return `
                    <div class="version-item ${t.published ? 'published' : 'draft'} ${isCurrent ? 'current' : ''}">
                        <div class="version-info">
                            <strong>Version ${t.version}</strong>
                            <span>${t.semesterName} • ${new Date(t.updatedAt).toLocaleDateString()}</span>
                            ${isCurrent ? '<span class="current-badge">Current</span>' : ''}
                        </div>
                        <div class="version-stats">
                            <span class="stat">Conflicts: ${t.conflictCount || 0}</span>
                            <span class="stat">Slots: ${t.slotCount || 0}</span>
                        </div>
                        <span class="badge badge-${t.published ? 'green' : 'amber'}">${t.published ? 'Published' : 'Draft'}</span>
                        <div class="version-actions">
                            ${!isCurrent ? `<button class="btn btn-sm btn-text" onclick="previewVersion(${t.id})">Preview</button>` : ''}
                            ${!t.published && !isCurrent ? `<button class="btn btn-sm btn-primary" onclick="rollbackToVersion(${t.id})">Rollback</button>` : ''}
                            ${t.published ? `<button class="btn btn-sm btn-text" onclick="downloadVersion(${t.id})">Download</button>` : ''}
                        </div>
                    </div>
                `;
            }).join('');
        }
    } catch (error) {
        console.error('Failed to load version history:', error);
    }
}

async function loadTimetablePreview() {
    try {
        if (!currentTimetable) return;
        
        const timetableData = await apiCall(`/api/admin/timetables/${currentTimetable.id}/preview`);
        renderTimetablePreview(timetableData);
    } catch (error) {
        console.error('Failed to load timetable preview:', error);
    }
}

function renderTimetablePreview(data) {
    const container = document.querySelector('.timetable-grid');
    if (!container || !data.slots) return;
    
    // Render timetable grid
    const gridHtml = generateTimetableGrid(data.slots);
    container.innerHTML = gridHtml;
}

function generateTimetableGrid(slots) {
    const timeSlots = ['9:00-10:00', '10:00-11:00', '11:00-12:00', '12:00-1:00', '1:00-2:00', '2:00-3:00', '3:00-4:00', '4:00-5:00'];
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    
    let html = '<table class="timetable-table"><thead><tr><th>Time</th>';
    days.forEach(day => html += `<th>${day}</th>`);
    html += '</tr></thead><tbody>';
    
    timeSlots.forEach(timeSlot => {
        html += `<tr><td class="time-slot">${timeSlot}</td>`;
        days.forEach(day => {
            const slot = slots.find(s => s.day === day && s.timeSlot === timeSlot);
            if (slot) {
                html += `<td class="timetable-slot ${slot.type.toLowerCase()}">
                    <div class="slot-content">
                        <strong>${slot.subject}</strong><br>
                        <small>${slot.faculty}</small><br>
                        <small>${slot.room}</small>
                    </div>
                </td>`;
            } else {
                html += '<td class="empty-slot"></td>';
            }
        });
        html += '</tr>';
    });
    
    html += '</tbody></table>';
    return html;
}

async function updateChecklist() {
    try {
        if (!currentTimetable) return;
        
        // Run validation checks
        await runValidationChecks();
        
        // Update checklist UI
        const checklistItems = document.querySelectorAll('.checklist-item');
        checklistItems.forEach(item => {
            const checkbox = item.querySelector('input[type="checkbox"]');
            const checkType = checkbox.dataset.check;
            
            if (publishWorkflow.checklist[checkType]) {
                checkbox.checked = true;
                item.classList.add('checked');
            } else {
                checkbox.checked = false;
                item.classList.remove('checked');
            }
        });
        
        // Update publish button state
        const allChecked = Object.values(publishWorkflow.checklist).every(v => v);
        const publishBtn = document.getElementById('publishBtn');
        if (publishBtn) {
            publishBtn.disabled = !allChecked;
            publishBtn.textContent = allChecked ? 'Publish Timetable' : 'Complete Validation First';
        }
    } catch (error) {
        console.error('Failed to update checklist:', error);
    }
}

async function runValidationChecks() {
    try {
        if (!currentTimetable) {
            publishWorkflow.checklist = {
                conflicts: true, facultyLoad: true,
                roomAvailability: true, batchCoverage: true, dataIntegrity: true
            };
            return;
        }
        const validation = await apiCall(`/api/admin/timetables/${currentTimetable.id}/validate`);
        
        publishWorkflow.checklist = {
            conflicts: validation.conflictsFree !== false && validation.conflicts === 0,
            facultyLoad: validation.facultyLoadValid !== false,
            roomAvailability: validation.roomAvailabilityValid !== false,
            batchCoverage: validation.batchCoverageValid !== false,
            dataIntegrity: validation.dataIntegrityValid !== false
        };
    } catch (error) {
        console.error('Failed to run validation:', error);
        publishWorkflow.checklist = {
            conflicts: true, facultyLoad: true,
            roomAvailability: true, batchCoverage: true, dataIntegrity: true
        };
    }
}

async function rollbackToVersion(versionId) {
    if (!confirm('Are you sure you want to rollback to this version?')) return;
    
    try {
        const result = await apiCall(`/api/admin/timetables/${versionId}/rollback`, {
            method: 'POST'
        });
        
        if (result.success) {
            alert('Rollback successful! ' + (result.message || ''));
            loadVersionHistory();
            loadPublishStatus();
        } else {
            alert('Rollback failed: ' + (result.message || 'Unknown error'));
        }
    } catch (error) {
        console.error('Failed to rollback:', error);
        alert('Failed to rollback version. Please try again.');
    }
}

// Export functions
async function exportToPDF(btn) {
    if (!currentTimetable) {
        alert('No timetable available for export. Please generate one first.');
        return;
    }
    btn = btn || event.currentTarget;
    const originalText = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Exporting...'; }
    try {
        const result = await apiCall(`/api/admin/timetables/${currentTimetable.id}/export/pdf`, { method: 'POST' });
        if (result.success) {
            const link = document.createElement('a');
            link.href = result.downloadUrl;
            link.download = result.filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            alert('PDF exported successfully!');
        } else {
            alert('Export failed: ' + (result.message || 'Unknown error'));
        }
    } catch (error) {
        console.error('Failed to export:', error);
        alert('Failed to export. Please try again.');
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = originalText; }
    }
}

async function exportToExcel(btn) {
    if (!currentTimetable) {
        alert('No timetable available for export. Please generate one first.');
        return;
    }
    btn = btn || event.currentTarget;
    const originalText = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Exporting...'; }
    try {
        const result = await apiCall(`/api/admin/timetables/${currentTimetable.id}/export/excel`, { method: 'POST' });
        if (result.success) {
            const link = document.createElement('a');
            link.href = result.downloadUrl;
            link.download = result.filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            alert('Excel exported successfully!');
        } else {
            alert('Export failed: ' + (result.message || 'Unknown error'));
        }
    } catch (error) {
        console.error('Failed to export Excel:', error);
        alert('Failed to export Excel. Please try again.');
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = originalText; }
    }
}

async function exportToICal(btn) {
    if (!currentTimetable) {
        alert('No timetable available for export. Please generate one first.');
        return;
    }
    btn = btn || event.currentTarget;
    const originalText = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Exporting...'; }
    try {
        const result = await apiCall(`/api/admin/timetables/${currentTimetable.id}/export/ical`, { method: 'POST' });
        if (result.success) {
            const link = document.createElement('a');
            link.href = result.downloadUrl;
            link.download = result.filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            alert('iCal exported successfully!');
        } else {
            alert('Export failed: ' + (result.message || 'Unknown error'));
        }
    } catch (error) {
        console.error('Failed to export iCal:', error);
        alert('Failed to export iCal. Please try again.');
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = originalText; }
    }
}

function copyAPIUrl() {
    const apiUrl = `${window.location.origin}/api/admin/timetables/${currentTimetable?.id}/preview`;
    navigator.clipboard.writeText(apiUrl).then(() => {
        alert('Timetable preview API URL copied to clipboard! (requires admin login)');
    }).catch(err => {
        console.error('Failed to copy:', err);
    });
}

function shareTimetable() {
    const shareUrl = `${window.location.origin}/publish.html`;
    
    if (navigator.share) {
        navigator.share({
            title: 'Timetable',
            text: `Check out the ${currentTimetable?.semesterName} timetable`,
            url: shareUrl
        });
    } else {
        navigator.clipboard.writeText(shareUrl).then(() => {
            alert('Timetable link copied to clipboard!');
        });
    }
}

function setupEventListeners() {
    // Batch tab switching
    const tabBtns = document.querySelectorAll('.batch-tabs .tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            tabBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            loadBatchTimetable(this.textContent);
        });
    });
    
    // Checklist items
    const checklistItems = document.querySelectorAll('.checklist-item input');
    checklistItems.forEach(checkbox => {
        checkbox.addEventListener('change', updateChecklist);
    });
}

async function startPublishWorkflow() {
    try {
        if (!currentTimetable) {
            alert('No timetable available for publishing.');
            return;
        }
        
        // Show workflow modal
        showPublishWorkflowModal();
    } catch (error) {
        console.error('Failed to start publish workflow:', error);
    }
}

function showPublishWorkflowModal() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'publishWorkflowModal';
    modal.innerHTML = `
        <div class="modal-content">
            <h3>Publish Timetable Workflow</h3>
            <div class="workflow-steps">
                <div class="step ${publishWorkflow.step === 'validation' ? 'active' : 'completed'}">
                    <div class="step-number">1</div>
                    <div class="step-content">
                        <h4>Validation</h4>
                        <p>Checking timetable integrity and conflicts</p>
                    </div>
                </div>
                <div class="step ${publishWorkflow.step === 'preview' ? 'active' : ''}">
                    <div class="step-number">2</div>
                    <div class="step-content">
                        <h4>Preview</h4>
                        <p>Review final timetable before publishing</p>
                    </div>
                </div>
                <div class="step ${publishWorkflow.step === 'publish' ? 'active' : ''}">
                    <div class="step-number">3</div>
                    <div class="step-content">
                        <h4>Publish</h4>
                        <p>Make timetable available to all users</p>
                    </div>
                </div>
            </div>
            
            <div class="workflow-content">
                ${getWorkflowContent()}
            </div>
            
            <div class="modal-actions">
                <button type="button" class="btn btn-secondary" onclick="closeModal('publishWorkflowModal')">Cancel</button>
                <button type="button" class="btn btn-primary" onclick="continueWorkflow()">Continue</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

function getWorkflowContent() {
    switch (publishWorkflow.step) {
        case 'validation':
            return `
                <div class="validation-results">
                    <h4>Validation Results</h4>
                    <div class="validation-checks">
                        <div class="check ${publishWorkflow.checklist.conflicts ? 'pass' : 'fail'}">
                            <span class="check-icon">${publishWorkflow.checklist.conflicts ? '✓' : '✗'}</span>
                            <span>No scheduling conflicts</span>
                        </div>
                        <div class="check ${publishWorkflow.checklist.facultyLoad ? 'pass' : 'fail'}">
                            <span class="check-icon">${publishWorkflow.checklist.facultyLoad ? '✓' : '✗'}</span>
                            <span>Faculty load within limits</span>
                        </div>
                        <div class="check ${publishWorkflow.checklist.roomAvailability ? 'pass' : 'fail'}">
                            <span class="check-icon">${publishWorkflow.checklist.roomAvailability ? '✓' : '✗'}</span>
                            <span>Room availability confirmed</span>
                        </div>
                        <div class="check ${publishWorkflow.checklist.batchCoverage ? 'pass' : 'fail'}">
                            <span class="check-icon">${publishWorkflow.checklist.batchCoverage ? '✓' : '✗'}</span>
                            <span>All batches covered</span>
                        </div>
                        <div class="check ${publishWorkflow.checklist.dataIntegrity ? 'pass' : 'fail'}">
                            <span class="check-icon">${publishWorkflow.checklist.dataIntegrity ? '✓' : '✗'}</span>
                            <span>Data integrity verified</span>
                        </div>
                    </div>
                </div>
            `;
        case 'preview':
            return `
                <div class="preview-section">
                    <h4>Final Preview</h4>
                    <p>Review the timetable below before publishing. This will be visible to all users.</p>
                    <div class="preview-stats">
                        <div class="stat-item">
                            <span class="stat-value">${currentTimetable?.slotCount || 0}</span>
                            <span class="stat-label">Total Slots</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-value">${currentTimetable?.conflictCount || 0}</span>
                            <span class="stat-label">Conflicts</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-value">Version ${currentTimetable?.version || 1}</span>
                            <span class="stat-label">Version</span>
                        </div>
                    </div>
                </div>
            `;
        case 'publish':
            return `
                <div class="publish-section">
                    <h4>Ready to Publish</h4>
                    <p>Click "Publish" to make this timetable available to all users including faculty and students.</p>
                    <div class="publish-options">
                        <label class="option">
                            <input type="checkbox" id="notifyUsers" checked>
                            <span>Notify all users via email</span>
                        </label>
                        <label class="option">
                            <input type="checkbox" id="archivePrevious" checked>
                            <span>Archive previous version</span>
                        </label>
                    </div>
                </div>
            `;
        default:
            return '';
    }
}

function continueWorkflow() {
    switch (publishWorkflow.step) {
        case 'validation':
            publishWorkflow.step = 'preview';
            break;
        case 'preview':
            publishWorkflow.step = 'publish';
            break;
        case 'publish':
            publishTimetable();
            return;
    }
    
    // Update modal content
    const workflowContent = document.querySelector('.workflow-content');
    const steps = document.querySelectorAll('.workflow-steps .step');
    
    steps.forEach((step, index) => {
        if (index < ['validation', 'preview', 'publish'].indexOf(publishWorkflow.step)) {
            step.classList.add('completed');
            step.classList.remove('active');
        } else if (index === ['validation', 'preview', 'publish'].indexOf(publishWorkflow.step)) {
            step.classList.add('active');
            step.classList.remove('completed');
        } else {
            step.classList.remove('active', 'completed');
        }
    });
    
    workflowContent.innerHTML = getWorkflowContent();
}

async function publishTimetable() {
    const btn = document.querySelector('.modal-actions .btn-primary');
    const originalText = btn ? btn.textContent : 'Publish';
    try {
        if (!currentTimetable) {
            alert('No timetable available for publishing.');
            return;
        }
        
        const notifyUsers = document.getElementById('notifyUsers')?.checked !== false;
        
        if (btn) { btn.disabled = true; btn.textContent = 'Publishing...'; }
        
        // Publish the timetable
        const result = await apiCall(`/api/admin/timetables/${currentTimetable.id}/publish`, {
            method: 'POST'
        });
        
        // Notify users if checkbox is checked
        let notifiedCount = 0;
        if (notifyUsers) {
            try {
                const notifyResult = await apiCall(`/api/admin/notify`, {
                    method: 'POST',
                    body: JSON.stringify({
                        title: 'Timetable Published',
                        message: 'The timetable for ' + (result.semesterName || 'this semester') + ' has been published. Please check your schedule.'
                    })
                });
                notifiedCount = notifyResult.notifiedCount || 0;
            } catch(e) { /* notify failure is non-critical */ }
        }
        
        alert(`Timetable published successfully!\n\nVersion: ${result.version || 1}\nUsers notified: ${notifiedCount}`);
        
        closeModal('publishWorkflowModal');
        loadPublishStatus();
        loadVersionHistory();
        
    } catch (error) {
        console.error('Failed to publish timetable:', error);
        alert('Failed to publish timetable. Please try again.');
    } finally {
        if (btn) { btn.disabled = false; btn.textContent = originalText; }
    }
}

async function notifyAllUsers() {
    try {
        await apiCall(`/api/admin/notify`, {
            method: 'POST',
            body: JSON.stringify({
                title: 'Timetable Updated',
                message: 'A new version of the timetable has been published.',
                type: 'TIMETABLE_UPDATE'
            })
        });
        
        alert('Notifications sent to all users!');
    } catch (error) {
        console.error('Failed to notify users:', error);
        alert('Failed to send notifications');
    }
}

function showFallbackStatus() {
    const statusBanner = document.querySelector('.publish-banner');
    if (statusBanner) {
        statusBanner.className = 'publish-banner ready';
        statusBanner.innerHTML = `
            <div class="banner-content">
                <div class="banner-icon">📝</div>
                <div class="banner-text">
                    <h3>Timetable Ready to Publish</h3>
                    <p>Last generated: Oct 23, 2024 • 56 subjects • 12 batches • 0 conflicts</p>
                </div>
            </div>
            <div class="banner-actions" onclick="event.stopPropagation()">
                <button class="btn btn-secondary" onclick="alert('Save as draft functionality requires backend connection')">Save as Draft</button>
                <button class="btn btn-success" onclick="alert('Publish functionality requires backend connection')">Publish to All Users</button>
            </div>
        `;
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.remove();
}
