// ===== AUTH CHECK & LOAD LISTING =====
auth.onAuthStateChanged(async (user) => {
    if (user) {
        currentUser = user;
        console.log('User authenticated:', user.email);
        
        // Update profile avatar in header
        await updateHeaderAvatar(user);
        
        // Get listing ID from URL
        const urlParams = new URLSearchParams(window.location.search);
        listingId = urlParams.get('id');
        
        if (!listingId) {
            showError('No listing ID provided!');
            setTimeout(() => window.location.href = 'dashboard.html', 2000);
            return;
        }
        
        // Load listing data
        await loadListing(listingId);
        
    } else {
        // Not logged in - redirect to login
        console.log('No user logged in, redirecting...');
        window.location.href = 'index.html';
    }
});

// ===== UPDATE HEADER AVATAR =====
async function updateHeaderAvatar(user) {
    try {
        const userDoc = await db.collection('users').doc(user.uid).get();
        
        if (userDoc.exists) {
            const userData = userDoc.data();
            const avatarImg = document.getElementById('profile-avatar');
            const initialsDiv = document.getElementById('profile-initials');
            
            if (userData.avatar) {
                // Show avatar image
                avatarImg.src = userData.avatar;
                avatarImg.alt = userData.name || 'Profile';
                avatarImg.style.display = 'block';
                if (initialsDiv) initialsDiv.style.display = 'none';
            } else {
                // Show initials
                const initials = getInitials(userData.name || user.email);
                if (initialsDiv) {
                    initialsDiv.textContent = initials;
                    initialsDiv.style.display = 'flex';
                }
                if (avatarImg) avatarImg.style.display = 'none';
            }
        }
    } catch (error) {
        console.error('Error loading user avatar:', error);
        // Fallback to email initials
        const initialsDiv = document.getElementById('profile-initials');
        if (initialsDiv) {
            initialsDiv.textContent = getInitials(user.email);
            initialsDiv.style.display = 'flex';
        }
    }
}

// ===== GET INITIALS FROM NAME =====
function getInitials(name) {
    if (!name) return '?';
    const parts = name.trim().split(/[\s@]+/);
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// ===== LOAD LISTING FROM FIRESTORE =====
async function loadListing(id) {
    const loadingScreen = document.getElementById('loading-screen');
    const mainContent = document.getElementById('main-content');
    
    try {
        // Fetch listing from Firestore
        const doc = await db.collection('listings').doc(id).get();
        
        if (!doc.exists) {
            showError('Listing not found!');
            setTimeout(() => window.location.href = 'dashboard.html', 2000);
            return;
        }
        
        currentListing = { id: doc.id, ...doc.data() };
        console.log('Loaded listing:', currentListing);
        
        // Try to increment view count
        try {
            await db.collection('listings').doc(id).update({
                views: firebase.firestore.FieldValue.increment(1)
            });
            // Update local copy
            currentListing.views = (currentListing.views || 0) + 1;
        } catch (viewError) {
            console.log('Could not update view count:', viewError.message);
        }
        
        // Render the listing
        renderListing(currentListing);
        
        // Setup share functionality
        setupShareButtons();
        
        // Show main content
        loadingScreen.style.display = 'none';
        mainContent.style.display = 'block';
        mainContent.style.opacity = '0';
        
        // Fade in animation
        requestAnimationFrame(() => {
            mainContent.style.transition = 'opacity 0.5s ease';
            mainContent.style.opacity = '1';
        });
        
    } catch (error) {
        console.error('Error loading listing:', error);
        showError('Error loading listing: ' + error.message);
        setTimeout(() => window.location.href = 'dashboard.html', 3000);
    }
}

// ===== RENDER LISTING DATA =====
function renderListing(listing) {
    // Update page title
    document.title = `${listing.title} - UniThrift`;
    
    // Product info
    document.getElementById('title').textContent = listing.title;
    document.getElementById('description').textContent = listing.description || 'No description provided';
    document.getElementById('price').textContent = `₱${formatPrice(listing.price)}`;
    document.getElementById('category').textContent = listing.category || 'Uncategorized';
    document.getElementById('condition').textContent = formatCondition(listing.condition);
    document.getElementById('views').textContent = listing.views || 0;
    
    // Format date
    if (listing.createdAt) {
        const date = listing.createdAt.toDate();
        const formattedDate = date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        document.getElementById('date-listed').textContent = `Listed on ${formattedDate}`;
    }
    
    // Main image
    const mainImage = document.getElementById('main-image');
    if (listing.imageUrl) {
        mainImage.src = listing.imageUrl;
        mainImage.alt = listing.title;
        mainImage.onerror = () => {
            mainImage.src = 'https://via.placeholder.com/800x600?text=Image+Not+Available';
        };
    } else {
        mainImage.src = 'https://via.placeholder.com/800x600?text=No+Image';
        mainImage.alt = 'No image available';
    }
    
    // Thumbnails (support multiple images)
    renderThumbnails(listing);
    
    // Seller info - make name clickable
    const sellerNameElement = document.getElementById('seller-name');
    sellerNameElement.textContent = listing.sellerName || 'Unknown Seller';
    sellerNameElement.style.cursor = 'pointer';
    sellerNameElement.style.transition = 'color 0.3s ease';
    sellerNameElement.addEventListener('click', () => viewSellerProfile(listing.sellerId));
    sellerNameElement.addEventListener('mouseenter', (e) => {
        e.target.style.color = '#0038A8';
        e.target.style.textDecoration = 'underline';
    });
    sellerNameElement.addEventListener('mouseleave', (e) => {
        e.target.style.color = '';
        e.target.style.textDecoration = 'none';
    });
    
    document.getElementById('seller-email').textContent = listing.sellerEmail || '';
    
    // Generate or fetch seller avatar
    updateSellerAvatar(listing);
    
    // Contact button - hide if user is the owner
    const contactBtn = document.getElementById('contact-btn');
    
    if (currentUser && currentUser.uid === listing.sellerId) {
        // User is the owner - hide contact button, show edit/delete
        contactBtn.style.display = 'none';
        const ownerActions = document.getElementById('owner-actions');
        ownerActions.classList.add('show');
        document.getElementById('report-listing').style.display = 'none';
        
        console.log('Owner detected, showing action buttons');
        
        // Remove onclick attributes and add event listeners directly
        const editBtn = ownerActions.querySelector('button:first-child');
        const deleteBtn = ownerActions.querySelector('button:last-child');
        
        if (editBtn) {
            console.log('Setting up edit button');
            // Remove onclick attribute
            editBtn.removeAttribute('onclick');
            // Add event listener
            editBtn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('Edit button clicked!');
                window.editListing();
            });
            console.log('Edit button is ready');
        }
        
        if (deleteBtn) {
            console.log('Setting up delete button');
            // Remove onclick attribute
            deleteBtn.removeAttribute('onclick');
            // Add event listener
            deleteBtn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('Delete button clicked!');
                window.deleteListing();
            });
            console.log('Delete button is ready');
        }
    } else {
        // User is not the owner - show contact button
        contactBtn.style.display = 'flex';
        contactBtn.onclick = () => contactSeller(listing);
        document.getElementById('report-listing').style.display = 'inline-flex';
    }
}

// ===== VIEW SELLER PROFILE =====
function viewSellerProfile(sellerId) {
    if (!sellerId) {
        showError('Seller information not available');
        return;
    }
    window.location.href = `seller-profile.html?id=${encodeURIComponent(sellerId)}`;
}

// ===== RENDER THUMBNAILS =====
function renderThumbnails(listing) {
    const thumbsContainer = document.getElementById('image-thumbs');
    thumbsContainer.innerHTML = '';
    
    const images = listing.imageUrls || (listing.imageUrl ? [listing.imageUrl] : []);
    
    if (images.length > 1) {
        images.forEach((url, index) => {
            const thumb = document.createElement('img');
            thumb.src = url;
            thumb.alt = `${listing.title} - Image ${index + 1}`;
            thumb.dataset.image = url;
            if (index === 0) thumb.classList.add('active');
            
            thumb.addEventListener('click', () => {
                // Remove active from all
                thumbsContainer.querySelectorAll('img').forEach(t => t.classList.remove('active'));
                thumb.classList.add('active');
                
                // Update main image with fade effect
                const mainImage = document.getElementById('main-image');
                mainImage.style.opacity = '0';
                setTimeout(() => {
                    mainImage.src = url;
                    mainImage.alt = thumb.alt;
                    mainImage.style.opacity = '1';
                }, 150);
            });
            
            thumbsContainer.appendChild(thumb);
        });
    }
}

// ===== UPDATE SELLER AVATAR =====
async function updateSellerAvatar(listing) {
    const avatarImg = document.getElementById('seller-avatar');
    
    try {
        // Try to fetch seller's actual avatar from users collection
        if (listing.sellerId) {
            const sellerDoc = await db.collection('users').doc(listing.sellerId).get();
            if (sellerDoc.exists && sellerDoc.data().avatar) {
                avatarImg.src = sellerDoc.data().avatar;
                avatarImg.alt = listing.sellerName;
                return;
            }
        }
    } catch (error) {
        console.log('Could not fetch seller avatar:', error);
    }
    
    // Fallback to generated avatar
    const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(listing.sellerName || 'User')}&background=0038A8&color=fff&size=70&bold=true`;
    avatarImg.src = avatarUrl;
    avatarImg.alt = listing.sellerName;
}

// ===== FORMAT FUNCTIONS =====
function formatCondition(condition) {
    const conditionMap = {
        'brand-new': 'Brand New',
        'like-new': 'Like New',
        'good': 'Good',
        'fair': 'Fair',
        'poor': 'Poor'
    };
    return conditionMap[condition] || condition || 'Not specified';
}

function formatPrice(price) {
    return new Intl.NumberFormat('en-PH').format(price || 0);
}

// ===== CONTACT SELLER - INTEGRATED WITH CHAT =====
async function contactSeller(listing) {
    if (!currentUser) {
        showError('Please log in to contact the seller');
        setTimeout(() => window.location.href = 'index.html', 2000);
        return;
    }
    
    if (currentUser.uid === listing.sellerId) {
        showError('You cannot contact yourself!');
        return;
    }
    
    // Check if chat.js is loaded
    if (typeof window.startChatFromListing !== 'function') {
        console.error('Chat feature not loaded');
        showError('Chat feature is not available. Please refresh the page.');
        return;
    }
    
    try {
        // Get seller avatar
        let sellerAvatar = null;
        try {
            const sellerDoc = await db.collection('users').doc(listing.sellerId).get();
            if (sellerDoc.exists) {
                sellerAvatar = sellerDoc.data().avatar || null;
            }
        } catch (error) {
            console.log('Could not fetch seller avatar:', error);
        }
        
        // Fallback avatar
        if (!sellerAvatar) {
            sellerAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(listing.sellerName)}&background=0038A8&color=fff&size=70`;
        }
        
        // Start chat (pass listingId so an order can be created in chat)
        window.startChatFromListing(
            listing.id,
            listing.sellerId,
            listing.sellerName,
            sellerAvatar,
            listing.title
        );
        
    } catch (error) {
        console.error('Error starting chat:', error);
        showError('Failed to start chat. Please try again.');
    }
}

// ===== EDIT LISTING =====
window.editListing = function() {
    if (!listingId || !currentListing) {
        showError('No product ID found.');
        return;
    }
    
    // Verify ownership
    if (!currentUser || currentUser.uid !== currentListing.sellerId) {
        showError('You do not have permission to edit this listing.');
        return;
    }
    
    console.log('Redirecting to edit listing:', listingId);
    // Redirect to create-listing page with edit mode
    window.location.href = `create-listing.html?id=${encodeURIComponent(listingId)}`;
}

// ===== DELETE LISTING =====
window.deleteListing = async function() {
    if (!listingId || !currentListing) {
        showError('No product ID found.');
        return;
    }
    
    // Verify ownership
    if (!currentUser || currentUser.uid !== currentListing.sellerId) {
        showError('You do not have permission to delete this listing.');
        return;
    }
    
    // Confirm deletion
    if (!window.confirm('Are you sure you want to delete this listing? This action cannot be undone.')) {
        return;
    }
    
    try {
        console.log('Deleting listing:', listingId);
        
        // Show loading state
        const deleteBtn = document.querySelector('#owner-actions button:last-child');
        if (deleteBtn) {
            const originalText = deleteBtn.innerHTML;
            deleteBtn.disabled = true;
            deleteBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Deleting...';
        }
        
        // Delete from Firestore
        await db.collection('listings').doc(listingId).delete();
        
        showSuccess('Listing deleted successfully. Redirecting...');
        
        // Redirect after a short delay
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1500);
        
    } catch (err) {
        console.error('Delete error:', err);
        showError('Failed to delete listing: ' + (err.message || 'Unknown error'));
        
        // Restore button state
        const deleteBtn = document.querySelector('#owner-actions button:last-child');
        if (deleteBtn) {
            deleteBtn.disabled = false;
            deleteBtn.innerHTML = '<i class="fas fa-trash"></i> Delete Listing';
        }
    }
}

// ===== REPORT LISTING =====
document.getElementById('report-listing')?.addEventListener('click', async () => {
    if (!currentUser) {
        showError('Please log in to report listings');
        return;
    }
    
    const reason = prompt('Please enter the reason for reporting this listing:');
    
    if (!reason || reason.trim() === '') {
        return;
    }
    
    try {
        await db.collection('reports').add({
            listingId: listingId,
            listingTitle: currentListing.title,
            reportedBy: currentUser.uid,
            reporterEmail: currentUser.email,
            sellerId: currentListing.sellerId,
            reason: reason.trim(),
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        showSuccess('Thank you for your report. We will review it shortly.');
    } catch (error) {
        console.error('Error reporting listing:', error);
        showError('Failed to submit report. Please try again.');
    }
});

// ===== SHARE FUNCTIONALITY =====
function setupShareButtons() {
    const currentUrl = window.location.href;
    const title = currentListing?.title || 'Check out this item';
    const description = currentListing?.description || 'Found on UniThrift';
    
    document.getElementById('share-url').value = currentUrl;
    
    // Facebook
    document.getElementById('share-facebook').href = 
        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`;
    
    // Twitter
    document.getElementById('share-twitter').href = 
        `https://twitter.com/intent/tweet?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(title)}`;
    
    // Messenger
    document.getElementById('share-messenger').href = 
        `fb-messenger://share/?link=${encodeURIComponent(currentUrl)}`;
    
    // WhatsApp
    document.getElementById('share-whatsapp').href = 
        `https://wa.me/?text=${encodeURIComponent(title + ' - ' + currentUrl)}`;
    
    // Email
    document.getElementById('share-email').href = 
        `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(description + '\n\n' + currentUrl)}`;
}

function openShareModal() {
    document.getElementById('share-modal').classList.add('active');
}

function closeShareModal() {
    document.getElementById('share-modal').classList.remove('active');
}

window.copyLink = function() {
    const input = document.getElementById('share-url');
    input.select();
    document.execCommand('copy');
    showSuccess('Link copied to clipboard!');
}

// Close modal on outside click
document.getElementById('share-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'share-modal') {
        closeShareModal();
    }
});

// ===== NAVIGATION HANDLERS =====
document.getElementById('notifications')?.addEventListener('click', () => {
});

document.getElementById('profile-link')?.addEventListener('click', () => {
    window.location.href = 'profile.html';
});

document.getElementById('logout-btn')?.addEventListener('click', async () => {
    const confirmLogout = confirm('Are you sure you want to logout?');
    
    if (confirmLogout) {
        try {
            await auth.signOut();
            window.location.href = 'index.html';
        } catch (error) {
            console.error('Logout error:', error);
            showError('Error logging out. Please try again.');
        }
    }
});

// Search functionality
document.getElementById('search-input')?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const searchTerm = e.target.value.trim();
        if (searchTerm) {
            window.location.href = `dashboard.html?search=${encodeURIComponent(searchTerm)}`;
        }
    }
});

// ===== TOAST NOTIFICATIONS =====
function showError(message) {
    showToast(message, 'error');
}

function showSuccess(message) {
    showToast(message, 'success');
}

function showInfo(message) {
    showToast(message, 'info');
}

function showToast(message, type = 'info') {
    // Remove existing toasts
    document.querySelectorAll('.toast').forEach(t => t.remove());
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}-toast`;
    toast.style.cssText = `
        position: fixed;
        top: 2rem;
        right: 2rem;
        background: white;
        padding: 1rem 1.5rem;
        border-radius: 12px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
        display: flex;
        align-items: center;
        gap: 0.75rem;
        z-index: 10000;
        max-width: 400px;
        animation: slideIn 0.3s ease;
        border-left: 4px solid ${type === 'error' ? '#e74c3c' : type === 'success' ? '#27ae60' : '#0038A8'};
    `;
    
    const icon = type === 'error' ? 'fa-exclamation-circle' : 
                 type === 'success' ? 'fa-check-circle' : 'fa-info-circle';
    const iconColor = type === 'error' ? '#e74c3c' : 
                      type === 'success' ? '#27ae60' : '#0038A8';
    
    toast.innerHTML = `
        <i class="fas ${icon}" style="color: ${iconColor}; font-size: 1.2rem;"></i>
        <span style="flex: 1; color: #2c3e50; font-weight: 500;">${message}</span>
        <button onclick="this.parentElement.remove()" style="background: none; border: none; color: #7f8c8d; cursor: pointer; font-size: 1.2rem; padding: 0;">&times;</button>
    `;
    
    document.body.appendChild(toast);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (toast.parentElement) {
            toast.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }
    }, 5000);
}

// Add animations to existing styles
const styleSheet = document.styleSheets[0];
styleSheet.insertRule(`
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
`, styleSheet.cssRules.length);

styleSheet.insertRule(`
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`, styleSheet.cssRules.length);

