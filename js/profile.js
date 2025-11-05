
// Helper: Slugify name for URL
function slugify(name) {
    return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

// Global variables
let isOwner = true;
let editingListingId = null;
let userProfile = null;

// Check authentication state
auth.onAuthStateChanged(async (user) => {
    console.log('Auth state changed:', user);
    if (user) {
        currentUser = user;
        window.currentUser = user; // Make available globally
        isOwner = true;
        console.log('User authenticated:', user.email, 'UID:', user.uid);
        await loadUserProfile();
        await loadUserListings();
        await loadUserOrders();
        
        // Load reviews using ReviewsManager
        if (window.reviewsManager) {
            await window.reviewsManager.loadReviewsForUser(user.uid);
        }
        
        setupEventListeners();
    } else {
        console.log('No user authenticated, redirecting to login');
        window.location.href = 'index.html';
    }
});

// Load user profile from Firestore
async function loadUserProfile() {
    try {
        const userDoc = await db.collection('users').doc(currentUser.uid).get();
        if (userDoc.exists) {
            userProfile = userDoc.data();
            window.userProfile = userProfile; // Make available globally
            console.log('Loaded user profile:', userProfile);
            updateProfileUI();
        } else {
            // Create default profile if doesn't exist
            userProfile = {
                name: currentUser.displayName || currentUser.email.split('@')[0] || 'User',
                email: currentUser.email,
                bio: '',
                avatar: currentUser.photoURL || '',
                rating: 0,
                reviewCount: 0,
                salesCount: 0,
                purchaseCount: 0
            };
            await db.collection('users').doc(currentUser.uid).set(userProfile);
            window.userProfile = userProfile;
            console.log('Created new user profile:', userProfile);
            updateProfileUI();
        }
    } catch (error) {
        console.error('Error loading user profile:', error);
    }
}

// Update profile UI with user data
function updateProfileUI() {
    if (!userProfile) return;
    
    document.getElementById('profile-name').textContent = userProfile.name;
    document.getElementById('profile-email').textContent = userProfile.email;
    document.getElementById('profile-bio').textContent = userProfile.bio || 'No bio yet';
    
    // Handle avatar loading
    const avatarImg = document.getElementById('profile-avatar');
    const avatarPlaceholder = document.getElementById('avatar-placeholder');
    
    if (userProfile.avatar && userProfile.avatar !== '') {
        avatarImg.src = userProfile.avatar;
        avatarImg.style.display = 'block';
        avatarPlaceholder.style.display = 'none';
    } else {
        avatarImg.style.display = 'none';
        avatarPlaceholder.style.display = 'flex';
    }
}

// Load user listings from Firestore
async function loadUserListings() {
    try {
        console.log('Loading listings for user:', currentUser.uid);
        
        let listingsSnapshot = await db.collection('listings')
            .where('sellerId', '==', currentUser.uid)
            .get();
        
        let listings = [];
        listingsSnapshot.forEach(doc => {
            listings.push({ id: doc.id, ...doc.data() });
        });
        
        console.log('Found listings:', listings.length);
        
        // Update sellerId if needed
        if (listings.length > 0) {
            const updatePromises = listings.map(async (listing) => {
                if (listing.sellerId !== currentUser.uid) {
                    try {
                        await db.collection('listings').doc(listing.id).update({
                            sellerId: currentUser.uid
                        });
                        console.log('Updated sellerId for listing:', listing.title);
                    } catch (error) {
                        console.error('Error updating sellerId:', error);
                    }
                }
            });
            await Promise.all(updatePromises);
        }
        
        renderListings(listings);
    } catch (error) {
        console.error('Error loading listings:', error);
    }
}

// Load user orders from Firestore
async function loadUserOrders() {
    try {
        const buyerQ = db.collection('orders')
            .where('buyerId', '==', currentUser.uid)
            .get();
        const sellerQ = db.collection('orders')
            .where('sellerId', '==', currentUser.uid)
            .get();
        const [buyerSnap, sellerSnap] = await Promise.all([buyerQ, sellerQ]);
        
        const ordersMap = new Map();
        buyerSnap.forEach(doc => ordersMap.set(doc.id, { id: doc.id, role: 'buyer', ...doc.data() }));
        sellerSnap.forEach(doc => {
            if (!ordersMap.has(doc.id)) {
                ordersMap.set(doc.id, { id: doc.id, role: 'seller', ...doc.data() });
            }
        });
        const orders = Array.from(ordersMap.values());
        orders.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        renderOrders(orders);
    } catch (error) {
        console.error('Orders load error:', error);
        renderOrders([]);
    }
}

// Render listings
function renderListings(listings = []) {
    const listingsGrid = document.getElementById('listings-grid');
    if (!listingsGrid) return;
    
    if (listings.length === 0) {
        listingsGrid.innerHTML = `
            <div class="no-listings-message">
                <i class="fas fa-box-open"></i>
                <p>No listings yet</p>
                <small>Start selling by creating your first listing</small>
            </div>
        `;
        return;
    }
    
    listingsGrid.innerHTML = '';
    listings.forEach(listing => {
        const actionsHtml = `
            <div class="listing-actions">
                <button class="edit-listing-btn" onclick="openEditListingModal('${listing.id}')">Edit</button>
                <button class="remove-btn" onclick="removeListing('${listing.id}')">Remove</button>
            </div>
        `;
        
        const displayImage = listing.imageUrls && listing.imageUrls.length > 0 
            ? listing.imageUrls[0] 
            : listing.imageUrl;
        
        const statusMap = {
            'available': 'Active',
            'pending': 'Pending', 
            'sold': 'Sold'
        };
        const displayStatus = statusMap[listing.status] || listing.status;
        
        listingsGrid.innerHTML += `
            <div class="card">
                <img src="${displayImage}" alt="${listing.title}">
                <h3>${listing.title}</h3>
                <p class="status ${listing.status.toLowerCase()}">${displayStatus}</p>
                <p class="category">${listing.category || 'General'}</p>
                <p class="condition">Condition: ${listing.condition || 'Not specified'}</p>
                <p>${listing.description}</p>
                <div class="price">₱${listing.price}</div>
                <div class="views">Views: ${listing.views || 0}</div>
                ${actionsHtml}
            </div>
        `;
    });
}

// Render orders
function renderOrders(orders = []) {
    const ordersGrid = document.getElementById('orders-grid');
    if (!ordersGrid) return;
    
    if (orders.length === 0) {
        ordersGrid.innerHTML = `
            <div class="no-orders-message">
                <i class="fas fa-shopping-cart"></i>
                <p>No orders yet</p>
                <small>Your purchase and sale history will appear here</small>
            </div>
        `;
        return;
    }
    
    ordersGrid.innerHTML = '';
    orders.forEach(order => {
        const statusInfo = window.OrderSystem ? window.OrderSystem.getOrderStatusInfo(order.status) : { label: order.status, color: '#7f8c8d' };
        const counterpartyLabel = order.role === 'buyer' ? 'Seller' : 'Buyer';
        const title = order.listingTitle || order.title || 'Listing';
        const image = order.listingImage || order.imageUrl || 'https://via.placeholder.com/120';
        const isBuyer = order.role === 'buyer';
        const showCancel = isBuyer && (order.status === 'pending' || order.status === 'confirmed');
        const showReceived = isBuyer && (order.status === 'to_receive');
        const showDelete = order.status === 'cancelled';
        const actionsHtml = `
            <div class="order-actions-inline" style="margin-top:.5rem; display:flex; gap:.5rem;">
                ${showCancel ? `<button class="order-action-btn btn-cancel" onclick="profileCancelOrder('${order.id}')">Cancel</button>` : ''}
                ${showReceived ? `<button class="order-action-btn btn-received" onclick="profileConfirmReceived('${order.id}')">Order Received</button>` : ''}
                ${showDelete ? `<button class="order-action-btn btn-rated" style="background:#ecf0f1;color:#2c3e50" onclick="profileDeleteOrder('${order.id}')">Delete</button>` : ''}
            </div>
        `;
        ordersGrid.innerHTML += `
            <div class="card">
                <img src="${image}" alt="${title}">
                <h3>${title}</h3>
                <p class="status" style="color:${statusInfo.color}">${statusInfo.label}</p>
                 <div class="price">₱${order.price}</div>
                <div class="counterparty-info">
                    <p><strong>${counterpartyLabel}:</strong> ${isBuyer ? order.sellerName : order.buyerName || ''}</p>
                </div>
                ${actionsHtml}
            </div>
        `;
    });
}

// Profile page actions wiring to OrderSystem
async function profileCancelOrder(orderId) {
    try {
        await window.OrderSystem.updateOrderStatus(orderId, 'cancelled', currentUser.uid, { cancelledBy: currentUser.uid });
        await loadUserOrders();
    } catch (e) {
        console.error('Cancel order error:', e);
    }
}

async function profileConfirmReceived(orderId) {
    try {
        await window.OrderSystem.updateOrderStatus(orderId, 'completed', currentUser.uid);
        await loadUserOrders();
    } catch (e) {
        console.error('Confirm received error:', e);
    }
}

async function profileDeleteOrder(orderId) {
    if (!confirm('Delete this cancelled order from your history?')) return;
    try {
        await db.collection('orders').doc(orderId).delete();
        await loadUserOrders();
    } catch (e) {
        console.error('Delete order error:', e);
    }
}

// Remove listing
async function removeListing(listingId) {
    if (!confirm('Are you sure you want to delete this listing?')) return;
    
    try {
        await db.collection('listings').doc(listingId).delete();
        await loadUserListings();
    } catch (error) {
        console.error('Error removing listing:', error);
    }
}

// Profile Modal Functions
function openProfileModal() {
    if (!isOwner) return;
    
    document.getElementById('profileName').value = userProfile.name;
    document.getElementById('profileEmail').value = userProfile.email;
    document.getElementById('profileBio').value = userProfile.bio || '';
    document.getElementById('profileAvatarPreview').src = userProfile.avatar || 'https://via.placeholder.com/100';
    document.getElementById('editProfileModal').style.display = 'block';
}

function closeProfileModal() {
    document.getElementById('editProfileModal').style.display = 'none';
    document.getElementById('editProfileForm').reset();
}

// Avatar preview for profile
document.addEventListener('DOMContentLoaded', () => {
    const profileAvatarInput = document.getElementById('profileAvatar');
    if (profileAvatarInput) {
        profileAvatarInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (ev) => document.getElementById('profileAvatarPreview').src = ev.target.result;
                reader.readAsDataURL(file);
            }
        });
    }
});

// Save profile with Firebase integration
document.addEventListener('DOMContentLoaded', () => {
    const editProfileForm = document.getElementById('editProfileForm');
    if (editProfileForm) {
        editProfileForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!isOwner) return;
            
            const formData = new FormData(e.target);
            const updates = {};
            
            updates.name = formData.get('name');
            updates.bio = formData.get('bio');
            
            const newPassword = formData.get('password');
            if (newPassword && newPassword.trim() !== '') {
                try {
                    await currentUser.updatePassword(newPassword);
                } catch (error) {
                    console.error('Error updating password:', error);
                    return;
                }
            }
            
            const avatarFile = document.getElementById('profileAvatar').files[0];
            if (avatarFile) {
                try {
                    const avatarUrl = await uploadToCloudinary(avatarFile);
                    updates.avatar = avatarUrl;
                } catch (error) {
                    console.error('Error uploading avatar:', error);
                    return;
                }
            }
            
            try {
                await db.collection('users').doc(currentUser.uid).update(updates);
                Object.assign(userProfile, updates);
                window.userProfile = userProfile;
                updateProfileUI();
                closeProfileModal();
            } catch (error) {
                console.error('Error updating profile:', error);
            }
        });
    }
});

// Listing Modal Functions
function openEditListingModal(listingId) {
    if (!isOwner) return;
    editingListingId = listingId;
    
    db.collection('listings').doc(listingId).get().then(doc => {
        if (doc.exists) {
            const listing = doc.data();
            document.getElementById('editListingId').value = listingId;
            document.getElementById('editTitle').value = listing.title;
            document.getElementById('editDescription').value = listing.description;
            document.getElementById('editPrice').value = listing.price;
            document.getElementById('editStatus').value = listing.status;
            document.getElementById('editCategory').value = listing.category || '';
            document.getElementById('editCondition').value = listing.condition || '';
            document.getElementById('editListingModal').style.display = 'block';
        }
    }).catch(error => {
        console.error('Error loading listing:', error);
    });
}

function closeEditModal() {
    document.getElementById('editListingModal').style.display = 'none';
    document.getElementById('editListingForm').reset();
    editingListingId = null;
}

// Save listing
document.addEventListener('DOMContentLoaded', () => {
    const editListingForm = document.getElementById('editListingForm');
    if (editListingForm) {
        editListingForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!isOwner || !editingListingId) return;
            
            const formData = new FormData(e.target);
            const updates = {
                title: formData.get('title'),
                description: formData.get('description'),
                price: parseFloat(formData.get('price')),
                status: formData.get('status'),
                category: formData.get('category'),
                condition: formData.get('condition'),
                updatedAt: new Date()
            };
            
            try {
                await db.collection('listings').doc(editingListingId).update(updates);
                await loadUserListings();
                closeEditModal();
            } catch (error) {
                console.error('Error updating listing:', error);
            }
        });
    }
});

// Search functionality
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', async (e) => {
            const term = e.target.value.toLowerCase();
            
            try {
                const listingsSnapshot = await db.collection('listings')
                    .where('sellerId', '==', currentUser.uid)
                    .get();
                
                const filteredListings = listingsSnapshot.docs
                    .map(doc => ({ id: doc.id, ...doc.data() }))
                    .filter(listing => 
                        listing.title.toLowerCase().includes(term) || 
                        listing.description.toLowerCase().includes(term)
                    );
                
                renderListings(filteredListings);
            } catch (error) {
                console.error('Error searching listings:', error);
            }
        });
    }
});

// Logout function
function logout() {
    if (!isOwner) return;

    // Create styled confirmation toast
    const confirmToast = document.createElement('div');
    confirmToast.className = 'toast confirmation-toast';
    confirmToast.style.position = 'fixed';
    confirmToast.style.top = '20px';
    confirmToast.style.right = '20px';
    confirmToast.style.zIndex = '10000';
    confirmToast.style.maxWidth = '400px';
    confirmToast.style.width = '90%';
    confirmToast.innerHTML = `
        <div class="toast-content" style="display: flex; align-items: center; gap: 15px; background: #fff; padding: 15px 20px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); border-left: 4px solid #e74c3c;">
            <i class="fas fa-sign-out-alt" style="color: #e74c3c; font-size: 24px;"></i>
            <div style="flex-grow: 1;">
                <div style="font-weight: 600; margin-bottom: 4px; color: #333;">Confirm Logout</div>
                <div style="font-size: 14px; color: #666;">Are you sure you want to logout?</div>
            </div>
            <div style="display: flex; gap: 8px; margin-left: 15px;">
                <button class="logout-confirm" style="padding: 6px 12px; background: #e74c3c; color: white; border: none; border-radius: 4px; cursor: pointer; transition: all 0.2s;">Logout</button>
                <button class="logout-cancel" style="padding: 6px 12px; background: #eee; color: #666; border: none; border-radius: 4px; cursor: pointer; transition: all 0.2s;">Cancel</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(confirmToast);

    // Add hover effects
    const confirmBtn = confirmToast.querySelector('.logout-confirm');
    const cancelBtn = confirmToast.querySelector('.logout-cancel');

    confirmBtn.addEventListener('mouseenter', () => confirmBtn.style.background = '#c0392b');
    confirmBtn.addEventListener('mouseleave', () => confirmBtn.style.background = '#e74c3c');
    cancelBtn.addEventListener('mouseenter', () => cancelBtn.style.background = '#ddd');
    cancelBtn.addEventListener('mouseleave', () => cancelBtn.style.background = '#eee');

    // Handle logout confirmation
    confirmBtn.addEventListener('click', () => {
        auth.signOut().then(() => {
            window.location.href = 'index.html';
        }).catch(error => {
            console.error('Error signing out:', error);
            const errorToast = document.createElement('div');
            errorToast.className = 'toast error-toast';
            errorToast.innerHTML = `
                <div style="display: flex; align-items: center; gap: 10px;">
                    <i class="fas fa-exclamation-circle" style="color: #e74c3c;"></i>
                    <span>Failed to logout. Please try again.</span>
                </div>
            `;
            document.body.appendChild(errorToast);
            setTimeout(() => errorToast.remove(), 3000);
        });
        confirmToast.remove();
    });

    // Handle cancel
    cancelBtn.addEventListener('click', () => {
        confirmToast.remove();
    });

    // Auto-dismiss after 10 seconds
    setTimeout(() => {
        if (confirmToast.parentElement) {
            confirmToast.style.opacity = '0';
            setTimeout(() => confirmToast.remove(), 300);
        }
    }, 10000);

    // Add fade-in animation
    requestAnimationFrame(() => {
        confirmToast.style.opacity = '0';
        confirmToast.style.transform = 'translateY(-20px)';
        confirmToast.style.transition = 'all 0.3s ease';
        
        requestAnimationFrame(() => {
            confirmToast.style.opacity = '1';
            confirmToast.style.transform = 'translateY(0)';
        });
    });
}

// Close modals on outside click
window.onclick = (e) => {
    if (e.target.id === 'editProfileModal') closeProfileModal();
    if (e.target.id === 'editListingModal') closeEditModal();
};

// Setup event listeners
function setupEventListeners() {
    const editProfileBtn = document.getElementById('edit-profile-btn');
    if (editProfileBtn) {
        editProfileBtn.addEventListener('click', openProfileModal);
    }
}