// Basic form validation + submit stub (alert for now; email backend later)
document.getElementById('suggestion-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const suggestion = document.getElementById('suggestion').value.trim();
    
    if (!name || !email || !suggestion) {
        alert('Hey, fill in all fields—we wanna hear your full idea! 😊');
        return;
    }
    
    try {
        await db.collection('suggestions').add({
            name,
            email,
            suggestion,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        // Flash success 
        const form = document.getElementById('suggestion-form');
        form.innerHTML = '<p style="text-align: center; color: #27ae60; font-size: 1.2rem; padding: 2rem;">Thanks for the suggestion—we\'ll review it soon! 🎉</p>';
    } catch (error) {
        alert('Sorry, we had trouble saving your suggestion. Please try again later.');
        console.error('Firebase error:', error);
    }
    // Or redirect: window.location = 'dashboard.html';
});

// Nav stubs (consistency across pages)
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('notifications')?.addEventListener('click', () => alert('No new alerts (Stub)'));
    document.getElementById('profile-link')?.addEventListener('click', () => window.location = 'profile.html');
    document.getElementById('search-input')?.addEventListener('input', (e) => console.log('Searching suggestions:', e.target.value));
});