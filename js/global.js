// Global security: Prevent back to login unless explicit logout
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in (from localStorage)
    const user = localStorage.getItem('user');
    
    if (user) {
        // Push extra history state to trap back button (back stays on current page)
        if (history.state !== 'secured') {
            history.pushState({ secured: true }, '', window.location.href);
        }
        
        // Listen for back/forward navigation
        window.onpopstate = function(event) {
            const user = localStorage.getItem('user');
            
            if (user) {
                // Still logged in? Push state again to stay put (prevents back to login)
                history.pushState({ secured: true }, '', window.location.href);
                // Optional: Subtle feedback (e.g., console or toast—"You're safe here!")
                console.log('Back blocked—staying on dashboard vibes!');
            } else {
                // Not logged in? Let history flow (e.g., back to login is cool)
                // Nothing needed—browser handles it
            }
        };
    }
    
    // Stub for global header interactions (your original—keeps it flexible)
    // Add any shared nav tweaks here, like active links
});

// Global logout function (call from profile.js or anywhere)
window.logout = function() {
    if (confirm('Sure you wanna log out? Your thrifts will miss you!')) {
        localStorage.removeItem('user');  // Clear session
        // No pushState—back to login is now allowed
        window.location.href = 'login.html';
    }
};