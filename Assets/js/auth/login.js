const API_BASE = window.API_BASE_URL;

function showAlert(message, type) {
    const alertContainer = document.getElementById('alertContainer');
    if (!alertContainer) return;

    alertContainer.innerHTML = `
        <div class="alert-box alert-${type}">
            <span>${message}</span>
        </div>
    `;
}

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const togglePassword = document.getElementById('togglePassword');

    if (togglePassword && passwordInput) {
        togglePassword.addEventListener('click', () => {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            togglePassword.textContent = type === 'password' ? 'Show' : 'Hide';
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const email = emailInput.value.trim().toLowerCase();
            const password = passwordInput.value;

            if (!email || !password) {
                showAlert('Please fill in all fields.', 'error');
                return;
            }

            try {
                const res = await fetch(`${API_BASE}/api/auth/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ email, password }),
                });
                const data = await res.json();

                if (!res.ok) {
                    showAlert(data.message || 'Login failed.', 'error');
                    return;
                }

                localStorage.setItem('currentUser', JSON.stringify(data.user));
                showAlert('Login successful! Redirecting...', 'success');

                const submitBtn = loginForm.querySelector('.btn-primary');
                if (submitBtn) submitBtn.disabled = true;

                if (data.user.is_role === 1) {
                    setTimeout(() => {
                        window.location.href = '../employee/dashboard.html';
                    }, 1000);
                    return;
                }

                setTimeout(() => {
                    window.location.href = '../client/index.html';
                }, 1000);
            } catch (err) {
                console.error('Login error:', err);
                showAlert('Unable to connect to server. Please try again.', 'error');
            }
        });
    }
});
