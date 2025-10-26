// Basic form validation + submit stub (alert for now; email backend later)
document.getElementById('suggestion-form').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const suggestion = document.getElementById('suggestion').value.trim();
    
    if (!name || !email || !suggestion) {
        alert('Hey, fill in all fields—we wanna hear your full idea! 😊');
        return;
    }
    
    // Stub: "Send" success (log for demo; swap for fetch('/api/suggestions') later)
    console.log('Suggestion submitted:', { name, email, suggestion });
    
    // Flash success
    const form = document.getElementById('suggestion-form');
    form.innerHTML = '<p style="text-align: center; color: #27ae60; font-size: 1.2rem; padding: 2rem;">Thanks for the suggestion—we\'ll review it soon! 🎉<br><button onclick="window.location=\'dashboard.html\'">Back to Dashboard</button></p>';
    
    // Or redirect: window.location = 'dashboard.html';
});

// Nav stubs (consistency across pages)
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('notifications')?.addEventListener('click', () => alert('No new alerts (Stub)'));
    document.getElementById('profile-link')?.addEventListener('click', () => window.location = 'profile.html');
    document.getElementById('search-input')?.addEventListener('input', (e) => console.log('Searching suggestions:', e.target.value));
});