const mockReviews = [
    {
        reviewer: 'Alex Kim',
        rating: 5,
        comment: 'Super fast pickup, book in mint condition! Highly recommend.',
        date: 'Oct 10, 2025',
        type: 'buyer'
    },
    {
        reviewer: 'Sam Patel',
        rating: 3,
        comment: 'Uniform fit okay, but had a small stain—communication was great though.',
        date: 'Oct 5, 2025',
        type: 'seller'
    },
    {
        reviewer: 'Riley Chen',
        rating: 4,
        comment: 'Quick sale, easy haggling. Would thrift again!',
        date: 'Sep 28, 2025',
        type: 'seller'
    }
];

const mockListings = [
    {
        img: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=300&h=150&fit=crop',
        title: 'Calculus Textbook',
        price: '$15',
        status: 'Active'
    },
    {
        img: 'https://images.unsplash.com/photo-1587014616144-0ad00ac4e351?w=300&h=150&fit=crop',
        title: 'Gym Uniform Set',
        price: '$10',
        status: 'Pending'
    }
];

const reviewsList = document.getElementById('reviews-list');
const listingsGrid = document.getElementById('listings-grid');

// Render reviews
function renderReviews(reviews = mockReviews) {
    reviewsList.innerHTML = '';
    reviews.forEach(review => {
        const starsHtml = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
        reviewsList.innerHTML += `
            <div class="review-card">
                <div class="review-avatar"></div>
                <div class="review-content">
                    <h3>${review.reviewer} (${review.type})</h3>
                    <div class="review-stars">${starsHtml}</div>
                    <p>${review.comment}</p>
                    <small>${review.date}</small>
                </div>
            </div>
        `;
    });
}

renderReviews();

// Render listings
function renderListings(listings = mockListings) {
    listingsGrid.innerHTML = '';
    listings.forEach(listing => {
        listingsGrid.innerHTML += `
            <div class="card">
                <img src="${listing.img}" alt="${listing.title}">
                <h3>${listing.title}</h3>
                <p class="status">${listing.status}</p>
                <div class="price">${listing.price}</div>
                <button onclick="alert('Edit listing: ${listing.title}')">Edit</button>
            </div>
        `;
    });
}

renderListings();

// Search filter (on reviews/listings—dual purpose)
document.getElementById('search-input').addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    const filteredReviews = mockReviews.filter(r => r.comment.toLowerCase().includes(term) || r.reviewer.toLowerCase().includes(term));
    const filteredListings = mockListings.filter(l => l.title.toLowerCase().includes(term));
    renderReviews(filteredReviews);
    renderListings(filteredListings);
});

// Edit button stub
document.querySelector('.edit-btn').addEventListener('click', () => 
    alert('Opening edit modal... (Stub: Update bio, pic, uni email)')
);

// Logout function
function logout() {
    if (confirm('Are you sure you want to log out?')) {
        localStorage.clear(); // Clear any stored session data
        window.location.href = 'login.html';
    }
}

// Header icons (profile-specific: Already on page, so toggle edit; bell alert)
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('notifications').addEventListener('click', () => 
        alert('No new profile updates (Stub)')
    );
    document.getElementById('profile-link').addEventListener('click', () => {
        // On profile page: Maybe expand edit mode
        alert('Edit profile mode activated!');
    });
});