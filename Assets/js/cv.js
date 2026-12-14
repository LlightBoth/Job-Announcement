// CV Application management logic - handles CV listing, searching, filtering and status modifications
let allApplications = [];
let filteredApplications = [];
let currentPage = 1;
const entriesPerPage = 5;
let selectedApplicationId = null;
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const cvDownloadUrl = id => `${window.API_BASE_URL}/api/applications/${encodeURIComponent(id)}/cv`;

// Initialize Roster
const initCvManager = async () => {
    try {
        const response = await window.apiFetch('/api/applications');
        const data = await response.json();
        allApplications = data.applications || [];
        filteredApplications = [...allApplications];
        renderCvTable();
        setupEventListeners();
    } catch (error) {
        console.error('Failed to load applications:', error);
        const body = document.getElementById('cvTableBody');
        if (body) body.innerHTML = '<tr><td colspan="6">Unable to load applications from the server.</td></tr>';
    }
};

// Render Table
const renderCvTable = () => {
    const tableBody = document.getElementById('cvTableBody');
    tableBody.innerHTML = '';

    if (filteredApplications.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center py-4 text-muted">No applications match selected search filters.</td>
            </tr>
        `;
        document.getElementById('cvTotalStats').textContent = `Showing 0 applications`;
        document.getElementById('cvPaginationStats').textContent = `Showing 0 to 0 of 0 entries`;
        document.getElementById('cvPaginationButtons').innerHTML = '';
        return;
    }

    const totalEntries = filteredApplications.length;
    const totalPages = Math.ceil(totalEntries / entriesPerPage);
    if (currentPage > totalPages) currentPage = totalPages || 1;

    const startIndex = (currentPage - 1) * entriesPerPage;
    const endIndex = Math.min(startIndex + entriesPerPage, totalEntries);
    const paginatedItems = filteredApplications.slice(startIndex, endIndex);

    document.getElementById('cvTotalStats').textContent = `Showing ${filteredApplications.length} application${filteredApplications.length === 1 ? '' : 's'}`;
    document.getElementById('cvPaginationStats').textContent = `Showing ${startIndex + 1} to ${endIndex} of ${totalEntries} entries`;

    paginatedItems.forEach(app => {
        const fullName = app.fullname || 'Candidate';
        const initials = fullName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
        const displayStatus = String(app.status || 'Pending').toLowerCase();

        tableBody.innerHTML += `
            <tr>
                <td>
                    <div class="user-info-cell">
                        <div class="user-avatar-placeholder" style="background-color: color-mix(in srgb, var(--brand-primary) 10%, transparent); color: var(--brand-primary);">${escapeHtml(initials)}</div>
                        <div class="user-info-text">
                            <h4>${escapeHtml(fullName)}</h4>
                            <p>${escapeHtml(app.email)}</p>
                        </div>
                    </div>
                </td>
                <td>
                    <div class="text-main" style="font-size: 0.9rem; font-weight: 600;">${escapeHtml(app.jobTitle)}</div>
                    <div class="text-muted" style="font-size: 0.8rem; margin-top: 2px; font-weight: 500; color: var(--brand-primary);">${escapeHtml(app.companyName)}</div>
                </td>
                <td>
                    <div class="text-main" style="font-size: 0.9rem;">${escapeHtml(app.appliedDate)}</div>
                </td>
                <td>
                    ${app.hasCv !== false ? `<a href="${cvDownloadUrl(app.id)}" class="text-muted-link" style="font-size: 0.85rem; display: inline-flex; align-items: center; gap: 4px; text-decoration: none;" target="_blank" rel="noopener">
                        <i class="bi bi-file-earmark-arrow-down-fill" style="color: #ef4444; font-size: 1.15rem;"></i> ${escapeHtml(app.fileName || 'Download CV')}
                    </a>` : '<span class="text-muted">No file</span>'}
                </td>
                <td>
                    <span class="status-pill status--${displayStatus}">${displayStatus}</span>
                </td>
                <td>
                    <button class="btn-action-view" onclick="viewCvDetails('${escapeHtml(app.id)}')">
                        <i class="bi bi-file-text"></i> Review CV
                    </button>
                </td>
            </tr>
        `;
    });

    renderPaginationControls(totalPages);
};

// Render Pagination Buttons
const renderPaginationControls = (totalPages) => {
    const wrapper = document.getElementById('cvPaginationButtons');
    wrapper.innerHTML = '';

    // Prev Button
    const prevBtn = document.createElement('button');
    prevBtn.className = 'btn-page';
    prevBtn.disabled = currentPage === 1;
    prevBtn.innerHTML = '<i class="bi bi-chevron-left"></i>';
    prevBtn.onclick = () => {
        if (currentPage > 1) {
            currentPage--;
            renderCvTable();
        }
    };
    wrapper.appendChild(prevBtn);

    // Number Buttons
    for (let i = 1; i <= totalPages; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.className = `btn-page ${i === currentPage ? 'active' : ''}`;
        pageBtn.textContent = i;
        pageBtn.onclick = () => {
            currentPage = i;
            renderCvTable();
        };
        wrapper.appendChild(pageBtn);
    }

    // Next Button
    const nextBtn = document.createElement('button');
    nextBtn.className = 'btn-page';
    nextBtn.disabled = currentPage === totalPages || totalPages === 0;
    nextBtn.innerHTML = '<i class="bi bi-chevron-right"></i>';
    nextBtn.onclick = () => {
        if (currentPage < totalPages) {
            currentPage++;
            renderCvTable();
        }
    };
    wrapper.appendChild(nextBtn);
};

// Event handlers search/filter
const setupEventListeners = () => {
    const searchInput = document.getElementById('cvSearchInput');
    const statusFilter = document.getElementById('cvStatusFilter');

    const filterAppList = () => {
        const query = searchInput.value.toLowerCase().trim();
        const status = statusFilter.value;

        filteredApplications = allApplications.filter(app => {
            const matchesQuery = String(app.fullname || '').toLowerCase().includes(query) || 
                                 String(app.jobTitle || '').toLowerCase().includes(query) || 
                                 String(app.companyName || '').toLowerCase().includes(query);
            const matchesStatus = status === 'all' || String(app.status || 'pending').toLowerCase() === status;
            return matchesQuery && matchesStatus;
        });

        currentPage = 1;
        renderCvTable();
    };

    searchInput.addEventListener('input', filterAppList);
    statusFilter.addEventListener('change', filterAppList);
};

// View CV application details modal
window.viewCvDetails = (id) => {
    const app = allApplications.find(a => a.id === id);
    if (!app) return;

    selectedApplicationId = id;

    const modalBody = document.getElementById('cvModalBody');
    const fullName = app.fullname || 'Candidate';
    const initials = fullName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

    // Set select element status
    document.getElementById('modalAppStatus').value = app.status;

    modalBody.innerHTML = `
        <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1.25rem; padding-bottom: 1rem; border-bottom: 1px solid var(--border-color);">
            <div class="user-avatar-placeholder" style="width: 50px; height: 50px; font-weight: bold; background-color: color-mix(in srgb, var(--brand-primary) 10%, transparent); color: var(--brand-primary);">${escapeHtml(initials)}</div>
            <div>
                <h3 class="text-heading" style="margin-bottom: 4px; font-size: 1.2rem; text-transform: none;">${escapeHtml(fullName)}</h3>
                <p class="text-muted" style="font-size: 0.85rem;"><i class="bi bi-envelope"></i> ${escapeHtml(app.email)} &bull; <i class="bi bi-telephone"></i> ${escapeHtml(app.phone)}</p>
            </div>
        </div>

        <div style="background-color: var(--bg-main); border: 1px solid var(--border-color); border-radius: 8px; padding: 1rem; margin-bottom: 1.5rem;">
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem;">
                <div>
                    <label class="form-label" style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); margin-bottom: 2px;">Applied Position</label>
                    <p style="font-size: 0.9rem; font-weight: 700; color: var(--text-main);">${escapeHtml(app.jobTitle)}</p>
                </div>
                <div>
                    <label class="form-label" style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); margin-bottom: 2px;">Corporate Partner</label>
                    <p style="font-size: 0.9rem; font-weight: 700; color: var(--text-main);">${escapeHtml(app.companyName)}</p>
                </div>
                <div>
                    <label class="form-label" style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); margin-bottom: 2px;">Date Submitted</label>
                    <p style="font-size: 0.9rem; font-weight: 600; color: var(--text-main);">${escapeHtml(app.appliedDate)}</p>
                </div>
                <div>
                    <label class="form-label" style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); margin-bottom: 2px;">CV Attachment</label>
                    <p style="font-size: 0.9rem; font-weight: 600;">
                        ${app.hasCv !== false ? `<a href="${cvDownloadUrl(app.id)}" style="color: var(--brand-primary); text-decoration: none;" target="_blank" rel="noopener">
                            <i class="bi bi-file-earmark-arrow-down-fill" style="color: #ef4444;"></i> ${escapeHtml(app.fileName || 'Download CV')} <i class="bi bi-download"></i>
                        </a>` : '<span class="text-muted">No uploaded file (legacy application)</span>'}
                    </p>
                </div>
            </div>
        </div>

        <div>
            <label class="form-label" style="font-size: 0.8rem; text-transform: uppercase; color: var(--text-muted); margin-bottom: 4px; display: block; font-weight: 600;">Cover Letter / Personal Note</label>
            <div style="background-color: var(--bg-main); border-left: 3px solid var(--brand-primary); padding: 1rem; border-radius: 0 8px 8px 0; max-height: 180px; overflow-y: auto; font-size: 0.9rem; line-height: 1.6; color: var(--text-main); white-space: pre-line;">
                ${escapeHtml(app.coverLetter)}
            </div>
        </div>
    `;

    document.getElementById('cvModalOverlay').classList.add('show');
};

// Close modal
window.closeCvModal = () => {
    document.getElementById('cvModalOverlay').classList.remove('show');
    selectedApplicationId = null;
};

// Update Application Status in localstorage
window.updateApplicationStatusSimulated = async () => {
    if (!selectedApplicationId) return;
    const selectStatus = document.getElementById('modalAppStatus').value;
    try {
        const response = await window.apiFetch(`/api/applications/${encodeURIComponent(selectedApplicationId)}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ status: selectStatus })
        });
        const data = await response.json();
        allApplications = allApplications.map(app => app.id === selectedApplicationId ? data.application : app);
        filteredApplications = filteredApplications.map(app => app.id === selectedApplicationId ? data.application : app);
        renderCvTable();
        closeCvModal();
    } catch (error) {
        console.error('Application status update failed:', error);
        alert(error.message || 'Could not update application status.');
    }
};

document.addEventListener('DOMContentLoaded', initCvManager);
