// Notification system (floating toast)
let notificationId = 0;
function showNotification(message, type = 'info') {
    const id = `toast-${++notificationId}`;
    const toast = document.createElement('div');
    toast.id = id;
    toast.className = `toast toast--${type}`;
    toast.innerHTML = `
        <span>${message}</span>
        <button onclick="this.parentElement.remove()" style="background: none; border: none; font-size: 1.2em; cursor: pointer; margin-left: 0.5rem;">&times;</button>
    `;
    
    // Inject container if missing
    let container = document.getElementById('notifications-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'notifications-container';
        document.body.appendChild(container);
    }
    
    container.appendChild(toast);
    
    // Animate in
    setTimeout(() => toast.classList.add('show'), 100);
    
    // Auto-remove after 4s (or on dismiss)
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// Helper: Slugify name for URL (e.g., "Alex Kimmy" → "alex-kimmy")
function slugify(name) {
    return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

// Mock user data (expand with API fetch later; keys are slugs)
const mockUsers = {
    'alex-kimmy': {
        name: 'Alex Kimmy',
        email: 'alex@universityofbohol.edu',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
        rating: 4.8,
        bio: 'Thrift enthusiast | Fast shipper'
    },
    'sam-milby': {
        name: 'Sam Milby',
        email: 'sam@universityofbohol.edu',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
        rating: 3.5,
        bio: 'Uni student | Budget finds only'
    },
    'riley-chen': {
        name: 'Riley Chen',
        email: 'riley@universityofbohol.edu',
        avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
        rating: 4.2,
        bio: 'Bookworm | Notes included'
    }
    // Add more as needed, e.g., current owner: 'lex-cloribel'
};

const mockReviews = [
    {
        reviewer: 'Alex Kimmy',
        rating: 5,
        comment: 'Super fast pickup, book in mint condition! Highly recommend.',
        date: 'Oct 10, 2025',
        type: 'buyer'
    },
    {
        reviewer: 'Sam Milby',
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
        id: 1,
        img: 'https://pup-assets.imgix.net/onix/images/9780691181318.jpg?w=410&auto=format&fit=max',
        title: 'Calculus Textbook',
        price: 'P450',
        status: 'Active',
        description: 'Great condition calculus book with notes. Perfect for midterms!'
    },
    {
        id: 2,
        img: 'https://graziamagazine.com/me/wp-content/uploads/sites/16/2024/07/Gym-Shark-UAE-Collection-3.jpg',
        title: 'Gym Uniform Set',
        price: 'P100',
        status: 'Pending',
        description: 'Lightly used gym set, size M. Washed and ready to go.'
    }
];

const mockOrders = [
    {
        img: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&h=150&fit=crop',
        title: 'Used Laptop',
        price: 'P1500',
        status: 'Pending',
        role: 'buyer',
        sellerName: 'Alex Kimmy',
        sellerRating: 4.8
    },
    {
        img: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=300&h=150&fit=crop',
        title: 'Old Phone',
        price: 'P800',
        status: 'Sold',
        role: 'buyer',
        sellerName: 'Sam Milby',
        sellerRating: 3.5
    },
    {
        img: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=300&h=150&fit=crop',
        title: 'Textbook Notes',
        price: 'P200',
        status: 'Received',
        role: 'seller',
        sellerName: 'Riley Chen', // For seller role, this is the buyer's name
        sellerRating: 4.2
    }
];

const reviewsList = document.getElementById('reviews-list');
const listingsGrid = document.getElementById('listings-grid');
const ordersGrid = document.getElementById('orders-grid');

// Owner check (TODO: Tie to real auth, e.g., localStorage/session or URL param ?user=other)
let isOwner = true; // Flip to false for public view testing
let currentUser = { name: 'Lex Cloribel', email: 'lex@universityofbohol.edu', rating: 4.2 };
let editingListingId = null; // Track for listing modal

// Hide owner-only elements for public views
if (!isOwner) {
    document.querySelector('.owner-actions').style.display = 'none';
    document.querySelector('.my-listings').style.display = 'none';
    document.querySelector('.my-orders').style.display = 'none';
    // Optional: Tweak headers for public (e.g., "Reviews" instead of "Your Reviews")
    document.querySelector('.reviews h2').textContent = 'Reviews';
}

// Render reviews
function renderReviews(reviews = mockReviews) {
    reviewsList.innerHTML = '';
    reviews.forEach(review => {
        const starsHtml = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
        const reviewerSlug = slugify(review.reviewer);
        reviewsList.innerHTML += `
            <div class="review-card">
                <div class="review-avatar"></div>
                <div class="review-content">
                    <h3><a href="profile.html?user=${reviewerSlug}">${review.reviewer}</a> (${review.type})</h3>
                    <div class="review-stars">${starsHtml}</div>
                    <p>${review.comment}</p>
                    <small>${review.date}</small>
                </div>
            </div>
        `;
    });
}

renderReviews();

// Render listings (with Edit/Remove buttons for owner)
function renderListings(listings = mockListings) {
    listingsGrid.innerHTML = '';
    listings.forEach(listing => {
        let actionsHtml = '';
        if (isOwner) {
            actionsHtml = `
                <div class="listing-actions">
                    <button class="edit-listing-btn" onclick="openEditListingModal(${listing.id})">Edit</button>
                    <button class="remove-btn" onclick="removeListing(${listing.id})">Remove</button>
                </div>
            `;
        }
        listingsGrid.innerHTML += `
            <div class="card">
                <img src="${listing.img}" alt="${listing.title}">
                <h3>${listing.title}</h3>
                <p class="status ${listing.status.toLowerCase()}">${listing.status}</p>
                <p>${listing.description}</p>
                <div class="price">${listing.price}</div>
                ${actionsHtml}
            </div>
        `;
    });
}

renderListings();

// Render orders
function renderOrders(orders = mockOrders) {
    ordersGrid.innerHTML = '';
    orders.forEach(order => {
        // Counterparty label: "Seller" if buyer role, "Counterparty" if seller
        const counterpartyLabel = order.role === 'buyer' ? 'Seller' : 'Counterparty';
        const starsHtml = '★'.repeat(Math.floor(order.sellerRating)) + '☆'.repeat(5 - Math.floor(order.sellerRating));
        const sellerSlug = slugify(order.sellerName);
        const counterpartyHtml = `
            <div class="counterparty-info">
                <p><strong>${counterpartyLabel}:</strong> <a href="profile.html?user=${sellerSlug}">${order.sellerName}</a></p>
                <div class="counterparty-stars">${starsHtml} (${order.sellerRating})</div>
            </div>
        `;

        let actionHtml = '<p class="completed">Completed</p>';
        if (isOwner && (order.status === 'Pending' || (order.status === 'Sold' && order.role === 'buyer'))) {
            let action = order.role === 'buyer' ? 'Received' : 'Sold';
            if (order.status === 'Sold') action = 'Received';
            actionHtml = `<button onclick="markOrder('${order.title}', '${order.role}', '${action.toLowerCase()}')">Mark as ${action}</button>`;
        }
        ordersGrid.innerHTML += `
            <div class="card">
                <img src="${order.img}" alt="${order.title}">
                <h3>${order.title}</h3>
                <p class="status ${order.status.toLowerCase()}">${order.status}</p>
                <div class="price">${order.price}</div>
                ${counterpartyHtml}
                ${actionHtml}
            </div>
        `;
    });
}

renderOrders();

// Mark order status (demo: updates mock and re-renders; hook to API later)
function markOrder(title, role, newStatus) {
    if (!isOwner) return; // No actions on public
    const action = newStatus.charAt(0).toUpperCase() + newStatus.slice(1);
    showNotification(`Marked "${title}" as ${action}!`, 'success');
    const order = mockOrders.find(o => o.title === title);
    if (order) {
        order.status = action;
        renderOrders(); // Re-render to reflect change
    }
}

// Search filter (on reviews/listings/orders—dual purpose)
document.getElementById('search-input').addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    let filteredReviews = mockReviews;
    if (!isOwner) filteredReviews = filteredReviews.filter(r => r.reviewer === currentUser.name);
    filteredReviews = filteredReviews.filter(r => r.comment.toLowerCase().includes(term) || r.reviewer.toLowerCase().includes(term));
    const filteredListings = mockListings.filter(l => l.title.toLowerCase().includes(term) || l.description.toLowerCase().includes(term));
    let filteredOrders = mockOrders;
    if (!isOwner) filteredOrders = filteredOrders.filter(o => o.sellerName === currentUser.name);
    filteredOrders = filteredOrders.filter(o => o.title.toLowerCase().includes(term) || o.sellerName.toLowerCase().includes(term));
    renderReviews(filteredReviews);
    renderListings(filteredListings);
    renderOrders(filteredOrders);
});

// Floating Modals Wiring (the magic!)

// Profile Modal
function openProfileModal() {
    if (!isOwner) return;
    console.log('Opening profile modal...'); // Debug
    document.getElementById('profileName').value = currentUser.name;
    document.getElementById('profileEmail').value = currentUser.email;
    document.getElementById('profileBio').value = currentUser.bio || '';
    document.getElementById('profileAvatarPreview').src = currentUser.avatar;
    document.getElementById('editProfileModal').style.display = 'block';
}

function closeProfileModal() {
    document.getElementById('editProfileModal').style.display = 'none';
    document.getElementById('editProfileForm').reset();
}

// Avatar preview for profile
document.getElementById('profileAvatar').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => document.getElementById('profileAvatarPreview').src = ev.target.result;
        reader.readAsDataURL(file);
    }
});

// Save profile
document.getElementById('editProfileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!isOwner) return;
    const formData = new FormData(e.target);
    const updates = Object.fromEntries(formData.entries());
    if (document.getElementById('profileAvatar').files[0]) {
        updates.avatar = document.getElementById('profileAvatarPreview').src; // Base64 mock
    }
    // Update currentUser & localStorage
    Object.assign(currentUser, updates);
    localStorage.setItem('userProfile', JSON.stringify(currentUser));
    // Refresh UI
    document.getElementById('profile-name').textContent = updates.name;
    document.getElementById('profile-email').textContent = updates.email;
    document.getElementById('profile-avatar').src = updates.avatar;
    closeProfileModal();
    showNotification('Profile updated! 🎉', 'success');
});

// Listing Modal
function openEditListingModal(id) {
    if (!isOwner) return;
    editingListingId = id;
    console.log(`Opening listing modal for ID: ${id}`); // Debug
    const listing = mockListings.find(l => l.id === id);
    if (listing) {
        document.getElementById('editListingId').value = listing.id;
        document.getElementById('editTitle').value = listing.title;
        document.getElementById('editDescription').value = listing.description;
        document.getElementById('editPrice').value = listing.price.replace('P', ''); // Strip for input
        document.getElementById('editStatus').value = listing.status;
        document.getElementById('editListingModal').style.display = 'block';
    }
}

function closeEditModal() {
    document.getElementById('editListingModal').style.display = 'none';
    document.getElementById('editListingForm').reset();
    editingListingId = null;
}

// Save listing
document.getElementById('editListingForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!isOwner || !editingListingId) return;
    const formData = new FormData(e.target);
    const updates = Object.fromEntries(formData.entries());
    updates.price = `P${updates.price}`; // Re-add currency
    // Update mockListings
    const index = mockListings.findIndex(l => l.id === editingListingId);
    if (index > -1) {
        mockListings[index] = { ...mockListings[index], ...updates };
        localStorage.setItem('mockListings', JSON.stringify(mockListings)); // Persist mock
        renderListings();
        closeEditModal();
        showNotification('Listing saved! 🚀', 'success');
    }
});

// Remove listing
function removeListing(id) {
    if (!isOwner || !confirm('Delete this listing? No undo!')) return;
    const index = mockListings.findIndex(l => l.id === id);
    if (index > -1) {
        mockListings.splice(index, 1);
        localStorage.setItem('mockListings', JSON.stringify(mockListings));
        renderListings();
        showNotification('Listing removed. Back to thrifting!', 'warning');
    }
}

// Close modals on outside click
window.onclick = (e) => {
    if (e.target.id === 'editProfileModal') closeProfileModal();
    if (e.target.id === 'editListingModal') closeEditModal();
};

// Wire Edit Profile button
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('edit-profile-btn')?.addEventListener('click', openProfileModal);
    // Your existing nav stubs here...
    document.getElementById('notifications')?.addEventListener('click', () => showNotification('No new alerts (Stub)', 'info'));
    document.getElementById('profile-link')?.addEventListener('click', () => showNotification('Edit mode activated!', 'info'));
    document.getElementById('profile-bio').textContent = currentUser.bio || 'Active thrifter – no bio yet'; // Fallback if empty
});

// Logout function (owner only)
function logout() {
    if (!isOwner) return;
    if (confirm('Are you sure you want to log out?')) {
        localStorage.clear(); // Clear any stored session data
        window.location.href = 'index.html';
    }
}