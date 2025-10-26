// Image swap (enhanced: Works with data-image URLs, active class toggle)
document.querySelectorAll('.thumbs img').forEach(thumb => {  // Fixed selector typo
    thumb.addEventListener('click', () => {
        const mainImg = document.querySelector('.left-column img');
        const activeThumb = document.querySelector('.thumbs img.active');
        
        if (activeThumb) activeThumb.classList.remove('active');
        thumb.classList.add('active');
        
        mainImg.src = thumb.dataset.image;
        mainImg.alt = thumb.alt;
    });
});

// Load listing data on page init (for dynamic seller handle & details)
let currentListing = null;
document.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const listingId = parseInt(urlParams.get('id'));
    
    if (listingId) {
        const listings = JSON.parse(localStorage.getItem('profileListings') || '[]');
        currentListing = listings.find(l => l.id === listingId);
        
        if (currentListing) {
            // Optional: Dynamically update page with listing data (e.g., title, price)
            document.querySelector('h1').textContent = currentListing.title;
            document.querySelector('.product-price span').textContent = currentListing.price;
            document.querySelector('p').textContent = currentListing.description;
            document.querySelector('.category').textContent = currentListing.category;
            
            // Set seller handle for button (assuming seller is "you" for demo; swap for real seller data)
            const sellerDetails = document.querySelector('.seller-details');
            if (currentListing.messengerHandle) {
                sellerDetails.dataset.messenger = currentListing.messengerHandle;
                // Optional: Show it: sellerDetails.innerHTML += `<small style="color:#7f8c8d;"> via ${currentListing.messengerHandle}</small>`;
            }
        } else {
            console.warn('Listing not found—fallback mode?');
        }
    }
    
    // Your existing nav stubs
    document.getElementById('notifications')?.addEventListener('click', () => alert('No new alerts (Stub)'));
    document.getElementById('profile-link')?.addEventListener('click', () => window.location = 'profile.html');
    document.getElementById('search-input')?.addEventListener('input', (e) => console.log('Searching similar items:', e.target.value));
});

// Initiate transaction: Dynamic Messenger chat from listing data
function initiateTransaction() {
    // Mock fallback: If no listing/handle, use a demo one for testing
    let sellerMessenger = 'mock.thrifter';  // Default mock @username (no @ here—added below)
    let isMock = true;
    
    if (currentListing && currentListing.messengerHandle) {
        sellerMessenger = currentListing.messengerHandle.replace('@', '');
        isMock = false;
    }
    
    const fullHandle = '@markreynald.balatayo.1' + sellerMessenger;
    const messengerUrl = `https://m.me/${sellerMessenger}`;
    
    if (isMock) {
        console.log(`Using mock handle ${fullHandle} for demo—swap in real data!`);  // Dev nudge
        // Optional: Toast or alert: alert(`Demo mode: Opening mock chat with ${fullHandle} (real listings override this)`);
    } else {
        console.log(`Opening real Messenger chat with ${fullHandle}...`);
    }
    
    window.open(messengerUrl, '_blank', 'noopener,noreferrer');
    
    // Optional: Track the click (analytics stub)
    // fetch('/api/track-contact', { method: 'POST', body: JSON.stringify({ listingId: currentListing?.id, isMock }) });
}