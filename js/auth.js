// Existing login handler (unchanged—keeps it modular)
document.getElementById('login-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    if (email.includes('@universityofbohol.edu.ph')) {  // Or your uni domain
        alert('Auth success! Redirecting to dashboard...');
        window.location = 'dashboard.html';
    } else {
        alert('Uni email required!');
    }
});

// New signup handler
document.getElementById('signup-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirm-password').value;
    
    // Validation
    if (!name || !email || !password || !confirmPassword) {
        alert('Fill all fields, champ—we need the full deets!');
        return;
    }
    
    if (password !== confirmPassword) {
        alert('Passwords don\'t match—double-check and try again!');
        return;
    }
    
    if (!email.includes('@youruni.edu')) {  // Uni domain check
        alert('Uni email only—keep it campus-fresh!');
        return;
    }
    
    if (password.length < 6) {
        alert('Password too short—make it 6+ chars for security!');
        return;
    }
    
    // Stub success (store mock user in localStorage for session)
    localStorage.setItem('user', JSON.stringify({ name, email }));
    alert(`Welcome aboard, ${name}! Redirecting to dashboard...`);
    window.location = 'dashboard.html';  // Or 'profile.html' for personal touch
});

// OAuth stub (shared)
document.querySelectorAll('.oauth-btn')?.forEach(btn => {
    btn.addEventListener('click', () => {
        alert('Google signup stub—coming soon! (For now, use the form)');
    });
});