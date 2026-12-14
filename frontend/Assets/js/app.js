(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const state = { jobs: [], companies: [], categories: [], users: [], applications: [], user: readUser(), activeJob: null };
  const money = (value) => value || "Salary not specified";
  const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const initials = (name = "RJ") => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const getCompany = (id) => state.companies.find((company) => String(company.id) === String(id));
  const getCategory = (id) => state.categories.find((category) => String(category.id) === String(id));

  function readUser() {
    try { const user = JSON.parse(localStorage.getItem("riverjobs_user") || "null"); if (!user?.token) { localStorage.removeItem("riverjobs_user"); return null; } return user; }
    catch { return null; }
  }
  function saveUser(user) {
    state.user = user;
    if (user) localStorage.setItem("riverjobs_user", JSON.stringify(user));
    else localStorage.removeItem("riverjobs_user");
    updateHeader();
  }
  function toast(message, isError = false) {
    const element = $("#toast");
    element.textContent = message;
    element.classList.toggle("toast-error", isError);
    element.classList.add("show");
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(() => element.classList.remove("show"), 3200);
  }
  function updateHeader() {
    const actions = $("#header-actions");
    if (!state.user) {
      actions.innerHTML = '<a class="login-link" href="#login">Log in</a><a class="button button-dark button-small" href="#register">Create account <span>↗</span></a>';
      return;
    }
    actions.innerHTML = `<span class="signed-in">Hi, ${escapeHTML((state.user.fullname || state.user.email || "there").split(" ")[0])}</span><a class="login-link" href="#profile">My profile</a><a class="button button-dark button-small" href="#dashboard">Dashboard</a><button class="logout-button" id="logout-button">Log out</button>`;
    $("#logout-button")?.addEventListener("click", () => { saveUser(null); toast("You have been signed out."); navigate("home"); });
  }
  function navigate(view, updateHash = true) {
    const known = ["home", "jobs", "companies", "categories", "login", "register", "profile", "dashboard"];
    let target = known.includes(view) ? view : "home";
    if ((target === "dashboard" || target === "profile") && !state.user) {
      target = "login";
      if (updateHash) location.hash = "login";
      else history.replaceState(null, "", "#login");
    }
    $$(".view").forEach((element) => element.classList.toggle("active", element.id === `view-${target}`));
    $$("[data-nav]").forEach((link) => link.classList.toggle("nav-active", link.dataset.nav === target));
    $("#main-nav").classList.remove("nav-open");
    $("#menu-toggle").setAttribute("aria-expanded", "false");
    if (updateHash && location.hash !== `#${target}`) history.pushState(null, "", `#${target}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (target === "dashboard") loadDashboard();
    if (target === "profile") loadProfile();
    if (target === "jobs") renderJobs();
  }
  function routeFromHash() { navigate(location.hash.replace(/^#/, "") || "home", false); }

  function jobCard(job, index = 0) {
    const company = getCompany(job.company_id);
    const category = getCategory(job.category_id);
    const companyName = company?.name || "Company";
    const tag = job.badgeText || (job.type || "fulltime").replace(/^./, (letter) => letter.toUpperCase());
    const imageMap = {"full stack":"fullstack.jpg", "frontend":"frontend.jpg", "front-end":"frontend.jpg", "backend":"backend.jpg", "back-end":"backend.jpg", "devops":"dev-op.jpg", "devsecops":"cyber.jpg", "cybersecurity":"cyber.jpg", "mobile":"mobile.jpg", "ui/ux":"ux-ui.jpg", "design":"ux-ui.jpg", "data":"data-analysis.jpg", "marketing":"marketing.jpg", "network":"network.jpg", "software":"software.jpg", "blockchain":"blockchain.jpg"};
    const categoryName = (category?.name || "").toLowerCase();
    const storedImage = String(job.imageURI || "").trim();
    const imageFile = storedImage && /^https?:\/\//i.test(storedImage) ? storedImage : (storedImage ? storedImage.split("/").pop() : (Object.entries(imageMap).find(([key]) => categoryName.includes(key))?.[1] || "fullstack.jpg"));
    const imagePath = /^https?:\/\//i.test(imageFile) ? imageFile : `./assets/images/${imageFile}`;
    return `<article class="job-card" style="--card-delay:${index * 45}ms"><div class="job-card-top"><img class="job-card-image" src="${escapeHTML(imagePath)}" alt="${escapeHTML(category?.name || 'Job category')}" loading="lazy"><span class="job-type">${escapeHTML(tag)}</span></div><h3><button class="job-title-button" data-job-id="${escapeHTML(job.id)}">${escapeHTML(job.title)}</button></h3><p class="job-company">${escapeHTML(companyName)} <span>·</span> ${escapeHTML(company?.location || "Location flexible")}</p><p class="job-description">${escapeHTML((job.desc || job.description || "Explore this opportunity and learn more about the role.").slice(0, 118))}${(job.desc || job.description || "").length > 118 ? "…" : ""}</p><div class="job-card-bottom"><div><strong>${escapeHTML(money(job.salary))}</strong><small>${escapeHTML(category?.name || "Open position")}</small></div><button class="round-arrow" data-job-id="${escapeHTML(job.id)}" aria-label="View ${escapeHTML(job.title)}">↗</button></div></article>`;
  }
  function bindJobButtons(root = document) {
    $$('[data-job-id]', root).forEach((button) => button.addEventListener("click", () => openJob(button.dataset.jobId)));
  }
  function renderFeatured() {
    const list = $("#featured-jobs");
    const featured = state.jobs.slice(0, 3);
    list.innerHTML = featured.length ? featured.map(jobCard).join("") : emptyState("No jobs available yet", "New opportunities will appear here when they are published.");
    bindJobButtons(list);
  }
  function renderJobs() {
    const list = $("#all-jobs");
    if (!list) return;
    const query = ($("#jobs-query")?.value || "").trim().toLowerCase();
    const category = $("#jobs-category")?.value || "";
    const type = $("#jobs-type")?.value || "";
    const filtered = state.jobs.filter((job) => {
      const company = getCompany(job.company_id)?.name || "";
      const text = `${job.title} ${job.desc || job.description || ""} ${company}`.toLowerCase();
      return (!query || text.includes(query)) && (!category || String(job.category_id) === category) && (!type || job.type === type);
    });
    $("#jobs-count").textContent = `${filtered.length} ${filtered.length === 1 ? "opportunity" : "opportunities"} found`;
    list.innerHTML = filtered.length ? filtered.map(jobCard).join("") : emptyState("No matching jobs", "Try changing your search or clearing the filters.");
    bindJobButtons(list);
  }
  function emptyState(title, description) { return `<div class="empty-state"><span>✳</span><h3>${escapeHTML(title)}</h3><p>${escapeHTML(description)}</p></div>`; }
  function renderCompanies() {
    const query = ($("#companies-query")?.value || "").toLowerCase();
    const companies = state.companies.filter((company) => `${company.name} ${company.industry || ""} ${company.location || ""}`.toLowerCase().includes(query));
    $("#company-list").innerHTML = companies.length ? companies.map((company, index) => {
      const count = state.jobs.filter((job) => String(job.company_id) === String(company.id)).length;
      return `<article class="company-card" style="--card-delay:${index * 35}ms"><div class="company-avatar company-avatar-large">${escapeHTML(initials(company.name))}</div><h3>${escapeHTML(company.name)}</h3><p>${escapeHTML(company.industry || "Growing team")}</p><div class="company-meta"><span>⌖ ${escapeHTML(company.location || "Location not listed")}</span><strong>${count} ${count === 1 ? "job" : "jobs"}</strong></div><button class="text-link company-jobs" data-company-id="${escapeHTML(company.id)}">View opportunities <span>→</span></button></article>`;
    }).join("") : emptyState("No companies found", "Try another company name or industry.");
    $$('[data-company-id]').forEach((button) => button.addEventListener("click", () => { navigate("jobs"); $("#jobs-query").value = getCompany(button.dataset.companyId)?.name || ""; renderJobs(); }));
  }
  function renderCategories() {
    $("#category-list").innerHTML = state.categories.length ? state.categories.map((category, index) => {
      const count = state.jobs.filter((job) => String(job.category_id) === String(category.id)).length;
      const symbol = ({ Technology: "⌘", Design: "✳", Marketing: "↗", Analytics: "▥", "Human Resources": "♧", "Customer Support": "◌", "Content Creation": "✎" })[category.name] || "✦";
      return `<button class="category-card" data-category-id="${escapeHTML(category.id)}" style="--card-delay:${index * 35}ms"><span class="category-symbol">${symbol}</span><strong>${escapeHTML(category.name)}</strong><span class="category-count">${count} ${count === 1 ? "job" : "jobs"} <b>↗</b></span></button>`;
    }).join("") : emptyState("No categories available", "Categories will appear here when they are added.");
    $$('[data-category-id]').forEach((button) => button.addEventListener("click", () => { navigate("jobs"); $("#jobs-category").value = button.dataset.categoryId; renderJobs(); }));
    $("#jobs-category").innerHTML = '<option value="">All categories</option>' + state.categories.map((item) => `<option value="${escapeHTML(item.id)}">${escapeHTML(item.name)}</option>`).join("");
    $("#new-job-category").innerHTML = state.categories.map((item) => `<option value="${escapeHTML(item.id)}">${escapeHTML(item.name)}</option>`).join("");
    $("#new-job-company").innerHTML = state.companies.map((item) => `<option value="${escapeHTML(item.id)}">${escapeHTML(item.name)}</option>`).join("");
  }
  async function openJob(id) {
    const job = state.jobs.find((item) => String(item.id) === String(id));
    if (!job) return;
    state.activeJob = job;
    const company = getCompany(job.company_id);
    const category = getCategory(job.category_id);
    const applySection = state.user
      ? `<form id="apply-form" class="apply-form"><div class="eyebrow">INTERESTED IN THIS ROLE?</div><h3>Apply for this position</h3><div class="apply-grid"><label>Full name<input name="fullname" required value="${escapeHTML(state.user.fullname || "")}" placeholder="Your name"></label><label>Email<input name="email" type="email" required value="${escapeHTML(state.user.email || "")}" placeholder="you@example.com"></label><label>Phone<input name="phone" placeholder="Phone number" value="${escapeHTML(state.user.phone || "")}"></label><label>Upload CV (PDF, DOC, DOCX)<input name="cv" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required></label><label class="form-wide">Cover letter<textarea name="coverLetter" rows="3" placeholder="Tell the team why you're a great fit"></textarea></label></div><button class="button button-primary" type="submit">Submit application <span>→</span></button><p class="form-message" id="apply-message" role="status"></p><small class="upload-note">Upload your CV as a PDF, DOC, or DOCX file (maximum 10 MB).</small></form>`
      : `<div class="apply-form"><div class="eyebrow">READY FOR YOUR NEXT STEP?</div><h3>Sign in to apply</h3><p class="modal-body-copy">Create an account or log in to submit your CV and track this application.</p><button class="button button-primary" id="login-to-apply" type="button">Log in to apply <span>→</span></button></div>`;
    $("#job-modal-content").innerHTML = `<div class="modal-company"><span class="company-avatar">${escapeHTML(initials(company?.name || "RJ"))}</span><div><strong>${escapeHTML(company?.name || "Company")}</strong><small>${escapeHTML(company?.location || "Location flexible")}</small></div></div><span class="job-type">${escapeHTML(job.badgeText || job.type || "Full-time")}</span><h2 id="modal-job-title">${escapeHTML(job.title)}</h2><p class="modal-meta">${escapeHTML(category?.name || "Open position")} <span>·</span> ${escapeHTML(job.work_date || "Flexible schedule")}</p><div class="modal-salary">${escapeHTML(money(job.salary))}</div><h3>About the role</h3><p class="modal-body-copy">${escapeHTML(job.desc || job.description || "No description has been provided.")}</p><h3>What we're looking for</h3><p class="modal-body-copy">${escapeHTML(job.requirement || "Requirements have not been listed.")}</p>${applySection}`;
    $("#job-modal").hidden = false;
    document.body.classList.add("modal-open");
    $("#apply-form")?.addEventListener("submit", submitApplication);
    $("#login-to-apply")?.addEventListener("click", () => { sessionStorage.setItem("riverjobs_pending_job", String(job.id)); closeModal(); navigate("login"); });
  }
  async function submitApplication(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.append("jobId", state.activeJob.id);
    formData.append("jobTitle", state.activeJob.title);
    formData.append("companyName", getCompany(state.activeJob.company_id)?.name || "");
    const message = $("#apply-message");
    try {
      const result = await API.upload("applications", formData);
      message.textContent = result.message || "Application submitted successfully.";
      message.className = "form-message success-message";
      form.reset();
      toast("Your application has been submitted.");
    } catch (error) { message.textContent = error.message; message.className = "form-message error-message"; }
  }
  function closeModal() { $("#job-modal").hidden = true; document.body.classList.remove("modal-open"); }

  async function loadDashboard() {
    if (!state.user) return;
    try {
      const [statsResult, appsResult, usersResult, companiesResult] = await Promise.all([
        API.get("dashboard/stats"), API.get("applications"), API.get("users"), API.get("companies")
      ]);
      const stats = statsResult.stats || {};
      state.applications = appsResult.applications || [];
      state.users = usersResult.users || [];
      state.companies = companiesResult.companies || [];
      $("#dashboard-stats").innerHTML = `<div class="stat-card"><span>Published jobs</span><strong>${Number(stats.jobs || state.jobs.length)}</strong></div><div class="stat-card"><span>Applications</span><strong>${Number(stats.applications || state.applications.length)}</strong></div><div class="stat-card"><span>Companies</span><strong>${Number(stats.companies || state.companies.length)}</strong></div><div class="stat-card"><span>Employees</span><strong>${state.users.length}</strong></div>`;
      $("#manage-jobs").innerHTML = state.jobs.length ? state.jobs.map((job) => `<tr><td><strong>${escapeHTML(job.title)}</strong><small>${escapeHTML(getCompany(job.company_id)?.name || "Company")}</small></td><td>${escapeHTML(job.badgeText || job.type || "—")}</td><td>${escapeHTML(job.salary || "—")}</td><td><button class="table-action" data-delete-job="${escapeHTML(job.id)}">Delete</button></td></tr>`).join("") : '<tr><td colspan="4">No jobs have been posted.</td></tr>';
      const applicationRows = state.applications.map(app => `<tr><td><strong>${escapeHTML(app.fullname)}</strong><small>${escapeHTML(app.email)}</small></td><td>${escapeHTML(app.jobTitle || "—")}</td><td>${escapeHTML(String(app.appliedDate || "").slice(0,10) || "—")}</td><td><span class="status-pill">${escapeHTML(app.status || "Pending")}</span></td></tr>`).join("");
      $("#manage-applications").innerHTML = applicationRows || '<tr><td colspan="4">No applications yet.</td></tr>';
      $("#manage-cvs").innerHTML = state.applications.length ? state.applications.map(app => `<tr><td><strong>${escapeHTML(app.fullname)}</strong><small>${escapeHTML(app.email)}</small></td><td>${escapeHTML(app.jobTitle || "—")}</td><td>${app.fileName ? `<a class="text-link" href="${API.baseURL}/applications/${encodeURIComponent(app.id)}/cv" target="_blank" rel="noopener">${escapeHTML(app.fileName)}</a>` : "No CV"}</td><td>${escapeHTML(app.status || "Pending")}</td><td><select data-app-status="${escapeHTML(app.id)}"><option ${app.status==='Pending'?'selected':''}>Pending</option><option ${app.status==='Reviewed'?'selected':''}>Reviewed</option><option ${app.status==='Shortlisted'?'selected':''}>Shortlisted</option><option ${app.status==='Rejected'?'selected':''}>Rejected</option><option ${app.status==='Hired'?'selected':''}>Hired</option></select></td></tr>`).join("") : '<tr><td colspan="5">No CV submissions yet.</td></tr>';
      $("#manage-employees").innerHTML = state.users.length ? state.users.map(user => `<tr><td><strong>${escapeHTML(user.fullname || "—")}</strong></td><td>${escapeHTML(user.email)}</td><td>${Number(user.is_role)===1?'Administrator':'Employee'}</td><td>${escapeHTML(user.status || 'Active')}</td><td><button class="table-action" data-user-email="${escapeHTML(user.email)}" data-user-status="${String(user.status).toLowerCase()==='active'?'Suspended':'Active'}">${String(user.status).toLowerCase()==='active'?'Suspend':'Activate'}</button></td></tr>`).join("") : '<tr><td colspan="5">No employees found.</td></tr>';
      $("#manage-companies").innerHTML = state.companies.length ? state.companies.map(company => `<tr><td><strong>${escapeHTML(company.name)}</strong></td><td>${escapeHTML(company.industry || '—')}</td><td>${escapeHTML(company.location || '—')}</td><td>${escapeHTML(company.status || 'Active')}</td><td><button class="table-action" data-company-status="${escapeHTML(company.id)}" data-next-status="${String(company.status).toLowerCase()==='active'?'Inactive':'Active'}">${String(company.status).toLowerCase()==='active'?'Deactivate':'Activate'}</button></td></tr>`).join("") : '<tr><td colspan="5">No companies found.</td></tr>';
      $$('[data-delete-job]').forEach(button => button.addEventListener('click', async () => {
        if (!confirm('Delete this job?')) return;
        try { await API.delete(`jobs/${encodeURIComponent(button.dataset.deleteJob)}`); await loadData(); await loadDashboard(); toast('Job deleted.'); } catch(error) { toast(error.message,true); }
      }));
      $$('[data-app-status]').forEach(select => select.addEventListener('change', async () => {
        try { await API.patch(`applications/${encodeURIComponent(select.dataset.appStatus)}/status`, {status:select.value}); toast('Application status updated.'); }
        catch(error) { toast(error.message,true); }
      }));
      $$('[data-user-email]').forEach(button => button.addEventListener('click', async () => {
        try { await API.patch(`users/${encodeURIComponent(button.dataset.userEmail)}/status`, {status:button.dataset.userStatus}); await loadDashboard(); toast('Employee status updated.'); }
        catch(error) { toast(error.message,true); }
      }));
      $$('[data-company-status]').forEach(button => button.addEventListener('click', async () => {
        try { await API.patch(`companies/${encodeURIComponent(button.dataset.companyStatus)}/status`, {status:button.dataset.nextStatus}); await loadDashboard(); await loadData(); toast('Company status updated.'); }
        catch(error) { toast(error.message,true); }
      }));
    } catch (error) { toast(`Dashboard: ${error.message}`, true); }
  }
  async function loadProfile() {
    if (!state.user) return;
    try {
      const [profileResult, applicationResult] = await Promise.all([API.get('users/me'), API.get('applications/mine')]);
      const user = profileResult.user;
      state.user = { ...state.user, ...user };
      localStorage.setItem('riverjobs_user', JSON.stringify(state.user));
      const form = $('#profile-form');
      for (const field of ['fullname', 'email', 'phone', 'address']) form.elements[field].value = user[field] || '';
      $('#profile-display-name').textContent = user.fullname || 'RiverJobs member';
      $('#profile-display-email').textContent = user.email || '';
      $('#profile-avatar').textContent = initials(user.fullname || user.email || 'RJ');
      $('#profile-member-since').textContent = user.created_at ? `Member since ${new Date(user.created_at).toLocaleDateString()}` : 'RiverJobs member';
      const applications = applicationResult.applications || [];
      $('#my-applications').innerHTML = applications.length ? applications.map(app => `<tr><td><strong>${escapeHTML(app.jobTitle || '—')}</strong></td><td>${escapeHTML(app.companyName || '—')}</td><td>${escapeHTML(app.appliedDate || '—')}</td><td><span class="status-pill">${escapeHTML(app.status || 'Pending')}</span></td></tr>`).join('') : '<tr><td colspan="4">You have not applied for any jobs yet.</td></tr>';
    } catch (error) { $('#profile-message').textContent = error.message; $('#profile-message').className = 'form-message error-message'; }
  }
  async function saveProfile(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form).entries());
    delete body.email;
    try {
      const result = await API.patch('users/me', body);
      saveUser({ ...state.user, ...result.user, token: state.user.token });
      $('#profile-message').textContent = 'Your profile has been updated.';
      $('#profile-message').className = 'form-message success-message';
      $('#profile-display-name').textContent = result.user.fullname;
      $('#profile-avatar').textContent = initials(result.user.fullname || result.user.email);
      toast('Profile updated.');
    } catch (error) { $('#profile-message').textContent = error.message; $('#profile-message').className = 'form-message error-message'; }
  }

  async function handleLogin(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const message = $("#login-message");
    const body = Object.fromEntries(new FormData(form).entries());
    try {
      const result = await API.post("auth/login", body);
      saveUser({ ...result.user, token: result.token });
      message.textContent = "Signed in successfully.";
      message.className = "form-message success-message";
      toast("Welcome back!");
      const pendingJob = sessionStorage.getItem("riverjobs_pending_job");
      if (pendingJob) { sessionStorage.removeItem("riverjobs_pending_job"); navigate("jobs"); openJob(pendingJob); }
      else navigate("profile");
    } catch (error) { message.textContent = error.message; message.className = "form-message error-message"; }
  }
  async function handleRegister(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const message = $("#register-message");
    const body = Object.fromEntries(new FormData(form).entries());
    try {
      const result = await API.post("auth/register", body);
      saveUser({ ...result.user, token: result.token });
      message.textContent = result.message || "Account created.";
      message.className = "form-message success-message";
      toast("Your account is ready.");
      const pendingJob = sessionStorage.getItem("riverjobs_pending_job");
      if (pendingJob) { sessionStorage.removeItem("riverjobs_pending_job"); navigate("jobs"); openJob(pendingJob); }
      else navigate("profile");
    } catch (error) { message.textContent = error.message; message.className = "form-message error-message"; }
  }
  async function createJob(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form).entries());
    body.benefit = String(body.benefits || '').split(',').map(item => item.trim()).filter(Boolean);
    delete body.benefits;
    try {
      await API.post("jobs", body);
      $("#create-job-message").textContent = "Job published successfully.";
      $("#create-job-message").className = "form-message success-message";
      form.reset();
      $("#create-job-panel").hidden = true;
      await loadData();
      loadDashboard();
      toast("Your job is now published.");
    } catch (error) { $("#create-job-message").textContent = error.message; $("#create-job-message").className = "form-message error-message"; }
  }

  async function createEmployee(event) {
    event.preventDefault(); const form=event.currentTarget; const body=Object.fromEntries(new FormData(form).entries());
    try { await API.post('users', body); form.reset(); $('#employee-message').textContent='Employee created successfully.'; $('#employee-message').className='form-message success-message'; await loadDashboard(); }
    catch(error) { $('#employee-message').textContent=error.message; $('#employee-message').className='form-message error-message'; }
  }
  async function createCompany(event) {
    event.preventDefault(); const form=event.currentTarget; const body=Object.fromEntries(new FormData(form).entries());
    try { await API.post('companies', body); form.reset(); $('#company-message').textContent='Company created successfully.'; $('#company-message').className='form-message success-message'; await loadData(); await loadDashboard(); }
    catch(error) { $('#company-message').textContent=error.message; $('#company-message').className='form-message error-message'; }
  }

  async function loadData() {
    try {
      const [jobs, companies, categories] = await Promise.all([API.get("jobs"), API.get("companies"), API.get("categories")]);
      state.jobs = jobs.jobs || [];
      state.companies = companies.companies || [];
      state.categories = categories.categories || [];
      renderFeatured(); renderJobs(); renderCompanies(); renderCategories();
    } catch (error) {
      const failure = `<div class="empty-state"><span>!</span><h3>We couldn't load the portal</h3><p>${escapeHTML(error.message)}. Check that the backend and database are running.</p><button class="button button-primary" id="retry-load">Try again</button></div>`;
      ["#featured-jobs", "#all-jobs", "#company-list", "#category-list"].forEach((selector) => { if ($(selector)) $(selector).innerHTML = failure; });
      $("#retry-load")?.addEventListener("click", loadData);
    }
  }

  $("#menu-toggle").addEventListener("click", () => {
    const open = $("#main-nav").classList.toggle("nav-open");
    $("#menu-toggle").setAttribute("aria-expanded", String(open));
  });
  $("#hero-search").addEventListener("submit", (event) => { event.preventDefault(); navigate("jobs"); $("#jobs-query").value = $("#hero-query").value; renderJobs(); });
  $$('[data-search]').forEach((button) => button.addEventListener("click", () => { navigate("jobs"); $("#jobs-query").value = button.dataset.search; renderJobs(); }));
  $("#apply-filters").addEventListener("click", renderJobs);
  $("#jobs-query").addEventListener("input", renderJobs);
  $("#jobs-category").addEventListener("change", renderJobs);
  $("#jobs-type").addEventListener("change", renderJobs);
  $("#clear-filters").addEventListener("click", () => { $("#jobs-query").value = ""; $("#jobs-category").value = ""; $("#jobs-type").value = ""; renderJobs(); });
  $("#companies-query").addEventListener("input", renderCompanies);
  $("#login-form").addEventListener("submit", handleLogin);
  $("#profile-form").addEventListener("submit", saveProfile);
  $("#register-form").addEventListener("submit", handleRegister);
  $("#create-job-form").addEventListener("submit", createJob);
  $("#employee-form").addEventListener("submit", createEmployee);
  $("#company-form").addEventListener("submit", createCompany);
  $("#toggle-employee-form").addEventListener("click", () => { $("#employee-form").hidden = !$("#employee-form").hidden; });
  $("#toggle-company-form").addEventListener("click", () => { $("#company-form").hidden = !$("#company-form").hidden; });
  $("#show-create-job").addEventListener("click", () => { $("#create-job-panel").hidden = false; $("#create-job-panel").scrollIntoView({ behavior: "smooth" }); });
  $("#hide-create-job").addEventListener("click", () => { $("#create-job-panel").hidden = true; });
  $("#close-job-modal").addEventListener("click", closeModal);
  $("#job-modal").addEventListener("click", (event) => { if (event.target === $("#job-modal")) closeModal(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModal(); });
  window.addEventListener("hashchange", routeFromHash);
  window.addEventListener("popstate", routeFromHash);
  $("#year").textContent = new Date().getFullYear();
  updateHeader();
  loadData();
  routeFromHash();
})();
