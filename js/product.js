// Image swap (enhanced: Works with data-image URLs, active class toggle)
document.querySelectorAll('.thumbs img').forEach(thumb => {
    thumb.addEventListener('click', () => {
        const mainImg = document.querySelector('.left-column img');
        const activeThumb = document.querySelector('.thumbs img.active');
        
        if (activeThumb) activeThumb.classList.remove('active');
        thumb.classList.add('active');
        
        mainImg.src = thumb.dataset.image;
        mainImg.alt = thumb.alt;
    });
});

// Initiate transaction: Chain to chat, with seller context (stub for now)
function initiateTransaction() {
    // Stub: Pass seller ID to transaction.html (e.g., ?seller=alex-kim)
    alert('Opening chat with Alex Kim... (Stub: Redirecting to transaction)');
    window.location = 'transaction.html?seller=alex-kim';
}

// Nav stubs (for consistency)
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('notifications')?.addEventListener('click', () => alert('No new alerts (Stub)'));
    document.getElementById('profile-link')?.addEventListener('click', () => window.location = 'profile.html');
    document.getElementById('search-input')?.addEventListener('input', (e) => console.log('Searching similar items:', e.target.value));
});