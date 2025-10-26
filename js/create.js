// Image preview (unchanged—your code's solid)
document.getElementById('images').addEventListener('change', (e) => {
    const preview = document.getElementById('image-preview');
    preview.innerHTML = '';
    Array.from(e.target.files).forEach(file => {
        const img = document.createElement('img');
        img.src = URL.createObjectURL(file);
        preview.appendChild(img);
    });
});

// Form submit: Success flash + Redirect to profile + Mock "add" to profile listings
document.getElementById('listing-form').addEventListener('submit', (e) => {
    e.preventDefault();
    
    // Quick form grab for mock
    const title = document.getElementById('title').value;
    const category = document.getElementById('category').value;
    const price = document.getElementById('price').value;
    const description = document.getElementById('description').value;
    
    // Stub: "Post" success (add green flash to form)
    const form = document.getElementById('listing-form');
    form.style.border = '2px solid #27ae60';
    form.style.transition = 'border 0.3s ease';
    setTimeout(() => { form.style.border = ''; }, 2000);
    
    alert(`Listing "${title}" posted! Checking your profile...`); // Temp—swap for toast later
    
    // Mock "add" to profile (localStorage for persistence across pages; backend swap later)
    const newListing = {
        id: Date.now(), // Add unique ID for product-detail lookup
        img: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=300&h=150&fit=crop', // Default img
        title: title,
        price: `$${price}`,
        status: 'Active',
        category: category,
    description: description // Bonus: Save desc for product-detail
    };
    
    let profileListings = JSON.parse(localStorage.getItem('profileListings')) || [];
    profileListings.unshift(newListing); // Add to top
    localStorage.setItem('profileListings', JSON.stringify(profileListings));
    
    // Redirect to profile
    window.location = 'profile.html';
});

// Stub icons (for nav consistency)
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('notifications')?.addEventListener('click', () => alert('No new alerts (Stub)'));
    document.getElementById('profile-link')?.addEventListener('click', () => window.location = 'profile.html');
    document.getElementById('search-input')?.addEventListener('input', (e) => console.log('Searching drafts:', e.target.value)); // Stub search
});