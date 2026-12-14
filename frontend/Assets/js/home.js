// Home page: load featured job listings from PostgreSQL through the API.
document.addEventListener('DOMContentLoaded', async () => {
    const targetGrid = document.getElementById('home-jobs-target');
    if (!targetGrid) return;

    try {
        const [jobsResponse, companiesResponse] = await Promise.all([
            window.apiFetch('/api/jobs'),
            window.apiFetch('/api/companies')
        ]);
        const jobsData = await jobsResponse.json();
        const companiesData = await companiesResponse.json();
        const jobs = jobsData.jobs || [];
        const companies = companiesData.companies || [];

        targetGrid.innerHTML = '';
        if (!jobs.length) {
            targetGrid.innerHTML = '<p class="text-muted">No job openings are available right now.</p>';
            return;
        }

        jobs.slice(0, 3).forEach(job => {
            const company = companies.find(item => String(item.id) === String(job.company_id)) || {};
            const card = document.createElement('article');
            card.className = 'card';
            card.style.cursor = 'pointer';
            card.addEventListener('click', () => {
                window.location.href = `job_detail.html?id=${encodeURIComponent(job.id)}`;
            });
            card.innerHTML = `
                <div class="card_body">
                    <div class="card_header">
                        <span class="badge badge--${job.type || 'fulltime'}">${job.badgeText || 'Full-Time'}</span>
                    </div>
                    <h3 class="text-heading">${job.title || 'Untitled position'}</h3>
                    <p class="text-muted">${company.name || 'Company'}</p>
                    <p class="text-price">${job.salary || 'Salary not specified'}</p>
                </div>`;
            targetGrid.appendChild(card);
        });
    } catch (error) {
        console.error('Failed to load featured jobs:', error);
        targetGrid.innerHTML = '<p class="text-muted">Unable to load job listings. Please try again later.</p>';
    }
});
