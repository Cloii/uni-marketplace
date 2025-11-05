class DashboardManager {
    constructor() {
        this.allListings = [];
        this.filteredListings = [];
        this.currentUser = null;
        this.currentSort = 'recent';
        this.currentFilters = {
            category: 'all',
            priceMin: null,
            priceMax: null,
            searchTerm: ''
        };
        this.isLoading = false;
        this.lastVisible = null;
        this.pageSize = 12;
        this.hasMoreData = true;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupAuthListener();
    }

    setupAuthListener() {
auth.onAuthStateChanged(async (user) => {
    const loadingScreen = document.getElementById('loading-screen');
    const mainContent = document.getElementById('main-content');
    
    if (user) {
                this.currentUser = user;
        console.log('User logged in:', user.email);
        
                try {
        // Get user data from Firestore
            const userDoc = await db.collection('users').doc(user.uid).get();
            if (userDoc.exists) {
                const userData = userDoc.data();
                        this.updateUserWelcome(userData);
                    this.updateProfileAvatar(userData);
                }
                    
                    // Show main content with animation
                    this.showMainContent(loadingScreen, mainContent);
                    
                    // Load initial data
                    await this.loadInitialData();
                    
                } catch (error) {
                    console.error('Error during auth setup:', error);
                    this.showError('Failed to load user data. Please refresh the page.');
                }
                
            } else {
                console.log('No user logged in, redirecting...');
                window.location.href = 'index.html';
            }
        });
    }

    updateUserWelcome(userData) {
        const userNameEl = document.getElementById('user-name');
        if (userNameEl) {
            userNameEl.textContent = userData.name || 'Student';
        }
    }

    updateProfileAvatar(userData) {
        const img = document.getElementById('profile-avatar');
        const initialsDiv = document.getElementById('profile-initials');
        if (userData.avatar) {
            img.src = userData.avatar;
            img.alt = userData.name || 'Profile Avatar';
            img.style.display = '';
            if (initialsDiv) initialsDiv.style.display = 'none';
        } else {
            // Generate initials if avatar is missing
            const initials = this.getInitials(userData.name || '');
            if (initialsDiv) {
                initialsDiv.textContent = initials;
                initialsDiv.style.display = 'flex';
            }
            if (img) img.style.display = 'none';
        }
    }

    getInitials(name) {
        if (!name) return '?';
        const parts = name.trim().split(' ');
        if (parts.length === 1) return parts[0][0].toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }

    showMainContent(loadingScreen, mainContent) {
        loadingScreen.style.display = 'none';
        mainContent.style.display = 'block';
        mainContent.style.opacity = '0';
        mainContent.style.transform = 'translateY(20px)';
        
        // Animate in
        requestAnimationFrame(() => {
            mainContent.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
            mainContent.style.opacity = '1';
            mainContent.style.transform = 'translateY(0)';
        });
    }

    async loadInitialData() {
        try {
            await Promise.all([
                this.loadListings(),
                this.loadStats()
            ]);
        } catch (error) {
            console.error('Error loading initial data:', error);
            this.showError('Failed to load marketplace data. Please refresh the page.');
        }
    }


    async loadListings() {
        if (this.isLoading) return;
        
        this.isLoading = true;
    const loadingEl = document.getElementById('listings-loading');
    const emptyState = document.getElementById('empty-state');
    const grid = document.getElementById('feed-grid');
        const resultsInfo = document.getElementById('results-info');
    
    try {
            this.showLoading(loadingEl, emptyState, grid, resultsInfo);
        
            // Query Firestore for listings with pagination
            let query = db.collection('listings')
            .orderBy('createdAt', 'desc')
                .limit(this.pageSize);
            
            if (this.lastVisible) {
                query = query.startAfter(this.lastVisible);
            }
            
            const snapshot = await query.get();
            
            if (this.lastVisible === null) {
                this.allListings = [];
            }
            
            const newListings = [];
        snapshot.forEach(doc => {
                newListings.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
            this.allListings.push(...newListings);
            this.hasMoreData = newListings.length === this.pageSize;
            
            if (snapshot.docs.length > 0) {
                this.lastVisible = snapshot.docs[snapshot.docs.length - 1];
            }
            
            console.log(`Loaded ${newListings.length} new listings (Total: ${this.allListings.length})`);
            
            this.hideLoading(loadingEl);
            this.applyFilters();
            
        } catch (error) {
            console.error('Error loading listings:', error);
            this.showError('Failed to load listings. Please try again.');
        } finally {
            this.isLoading = false;
        }
    }

    async loadStats() {
        try {
            // Load total listings count
            const totalSnapshot = await db.collection('listings').get();
            const totalListings = totalSnapshot.size;
            
            // Load today's new listings
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const todaySnapshot = await db.collection('listings')
                .where('createdAt', '>=', today)
                .get();
            const newToday = todaySnapshot.size;
            
            // Update stats display
            this.updateStats(totalListings, newToday);
            
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    }

    updateStats(total, newToday) {
        const totalEl = document.getElementById('total-listings');
        const newTodayEl = document.getElementById('new-today');
        
        if (totalEl) totalEl.textContent = total;
        if (newTodayEl) newTodayEl.textContent = newToday;
    }

    showLoading(loadingEl, emptyState, grid, resultsInfo) {
        if (loadingEl) loadingEl.style.display = 'block';
        if (emptyState) emptyState.style.display = 'none';
        if (resultsInfo) resultsInfo.style.display = 'none';
        if (this.lastVisible === null && grid) grid.innerHTML = '';
    }

    hideLoading(loadingEl) {
        if (loadingEl) loadingEl.style.display = 'none';
    }


    applyFilters() {
        let filtered = [...this.allListings];
        
        // Apply search filter
        if (this.currentFilters.searchTerm) {
            const term = this.currentFilters.searchTerm.toLowerCase();
            filtered = filtered.filter(item => 
                item.title.toLowerCase().includes(term) || 
                (item.description && item.description.toLowerCase().includes(term)) ||
                (item.category && item.category.toLowerCase().includes(term))
            );
        }
        
        // Apply category filter
        if (this.currentFilters.category !== 'all') {
            filtered = filtered.filter(item => 
                item.category && item.category.toLowerCase() === this.currentFilters.category.toLowerCase()
            );
        }
        
        // Apply price filter
        if (this.currentFilters.priceMin !== null) {
            filtered = filtered.filter(item => item.price >= this.currentFilters.priceMin);
        }
        if (this.currentFilters.priceMax !== null) {
            filtered = filtered.filter(item => item.price <= this.currentFilters.priceMax);
        }
        
        // Apply sorting
        filtered = this.sortListings(filtered, this.currentSort);
        
        this.filteredListings = filtered;
        this.renderCards(filtered);
        this.updateResultsInfo(filtered.length);
    }

    sortListings(listings, sortType) {
        const sorted = [...listings];
        
        switch (sortType) {
            case 'recent':
                return sorted.sort((a, b) => 
                    (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0)
                );
            case 'popular':
                return sorted.sort((a, b) => 
                    (b.views || 0) - (a.views || 0)
                );
            case 'price-low':
                return sorted.sort((a, b) => a.price - b.price);
            case 'price-high':
                return sorted.sort((a, b) => b.price - a.price);
            default:
                return sorted;
        }
    }

    renderCards(items) {
        const grid = document.getElementById('feed-grid');
        const emptyState = document.getElementById('empty-state');
        
        if (this.lastVisible === null) {
    grid.innerHTML = '';
        }
    
        if (items.length === 0 && this.lastVisible === null) {
            emptyState.style.display = 'block';
        return;

    }
    
        emptyState.style.display = 'none';
        
        items.forEach((item, index) => {
            const card = this.createCard(item);
            grid.appendChild(card);
            
            // Add animation delay for staggered effect
            card.style.opacity = '0';
            card.style.transform = 'translateY(20px)';
            
            setTimeout(() => {
                card.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            }, index * 50);
        });
        
        this.updateLoadMoreButton();
    }

    createCard(item) {
        const card = document.createElement('div');
        card.className = 'card';
        card.setAttribute('role', 'article');
        card.setAttribute('aria-label', `Listing: ${item.title}`);
        
        const timeAgo = this.getTimeAgo(item.createdAt);
        const categoryIcon = this.getCategoryIcon(item.category);
        
        card.innerHTML = `
            <div class="card-image-container">
            <img src="${item.imageUrl || 'https://via.placeholder.com/400x250?text=No+Image'}" 
                 alt="${item.title}"
                     class="card-image"
                     loading="lazy"
                     onerror="this.src='https://via.placeholder.com/400x250?text=No+Image'">
                ${item.status === 'sold' ? '<div class="sold-overlay">SOLD</div>' : ''}
                <div class="card-overlay">
                    <button class="quick-view-btn" onclick="viewListing('${item.id}')" aria-label="Quick view">
                        <i class="fas fa-eye"></i>
                    </button>
                </div>
                <div class="card-badge">
                    <span class="category-badge">${categoryIcon} ${item.category || 'General'}</span>
                </div>
            </div>
            <div class="card-content">
                <h3 class="card-title">${item.title}</h3>
                <p class="card-description">${this.truncateText(item.description || 'No description', 100)}</p>
                <div class="card-meta">
                    <span class="card-time">${timeAgo}</span>
                    <span class="card-views">${item.views || 0} views</span>
                </div>
                <div class="card-footer">
                    <div class="price">₱${this.formatPrice(item.price)}</div>
                    <button class="view-btn" onclick="viewListing('${item.id}')">
                        <i class="fas fa-arrow-right"></i>
                        View Details
                    </button>
                </div>
            </div>
        `;
        
        return card;
    }

    getTimeAgo(timestamp) {
        if (!timestamp) return 'Unknown time';
        
        const now = new Date();
        const time = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        const diffInSeconds = Math.floor((now - time) / 1000);
        
        if (diffInSeconds < 60) return 'Just now';
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
        return `${Math.floor(diffInSeconds / 86400)}d ago`;
    }

    getCategoryIcon(category) {
        const icons = {
            'books': '📚',
            'uniforms': '👔',
            'electronics': '📱',
            'clothing': '👕',
            'accessories': '👜',
            'furniture': '🪑',
            'sports': '⚽'
        };
        return icons[category?.toLowerCase()] || '📦';
    }

    truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }

    formatPrice(price) {
        return new Intl.NumberFormat('en-PH').format(price);
    }

    updateResultsInfo(count) {
        const resultsInfo = document.getElementById('results-info');
        const resultsCount = document.getElementById('results-count');
        
        if (resultsInfo && resultsCount) {
            resultsCount.textContent = count;
            resultsInfo.style.display = count > 0 ? 'block' : 'none';
        }
    }

    updateLoadMoreButton() {
        const loadMoreContainer = document.getElementById('load-more-container');
        const loadMoreBtn = document.getElementById('load-more');
        
        if (loadMoreContainer && loadMoreBtn) {
            if (this.hasMoreData && this.filteredListings.length > 0) {
                loadMoreContainer.style.display = 'block';
                loadMoreBtn.disabled = this.isLoading;
                loadMoreBtn.innerHTML = this.isLoading ? 
                    '<i class="fas fa-spinner fa-spin"></i> Loading...' : 
                    '<i class="fas fa-plus"></i> Load More Listings';
            } else {
                loadMoreContainer.style.display = 'none';
            }
        }
    }


    setupEventListeners() {
        // Search functionality
        this.setupSearch();
        
        // Filter controls
        this.setupFilters();
        
        // Tab sorting
        this.setupTabs();
        
        // Load more functionality
        this.setupLoadMore();
        
        // Navigation
        this.setupNavigation();
        
        // Quick actions
        this.setupQuickActions();
    }

    setupSearch() {
        const searchInput = document.getElementById('search-input');
        const clearSearch = document.getElementById('clear-search');
        
        if (searchInput) {
            let searchTimeout;
            
            searchInput.addEventListener('input', (e) => {
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    this.currentFilters.searchTerm = e.target.value.trim();
                    this.lastVisible = null; // Reset pagination
                    this.loadListings();
                }, 300); // Debounce search
                
                // Show/hide clear button
                if (clearSearch) {
                    clearSearch.style.display = e.target.value ? 'block' : 'none';
                }
            });
            
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.currentFilters.searchTerm = e.target.value.trim();
                    this.lastVisible = null;
                    this.loadListings();
                }
            });
        }
        
        if (clearSearch) {
            clearSearch.addEventListener('click', () => {
                if (searchInput) {
                    searchInput.value = '';
                    searchInput.focus();
                }
                this.currentFilters.searchTerm = '';
                this.lastVisible = null;
                this.loadListings();
            });
        }
    }

    setupFilters() {
        const categorySelect = document.getElementById('category-select');
        const priceMin = document.getElementById('price-min');
        const priceMax = document.getElementById('price-max');
        const applyFilters = document.getElementById('apply-filters');
        const clearFilters = document.getElementById('clear-filters');
        
        if (categorySelect) {
            categorySelect.addEventListener('change', (e) => {
                this.currentFilters.category = e.target.value;
                this.lastVisible = null;
                this.loadListings();
            });
        }
        
        if (applyFilters) {
            applyFilters.addEventListener('click', () => {
                this.currentFilters.priceMin = priceMin?.value ? parseFloat(priceMin.value) : null;
                this.currentFilters.priceMax = priceMax?.value ? parseFloat(priceMax.value) : null;
                this.lastVisible = null;
                this.loadListings();
                this.toggleClearFilters(true);
            });
        }
        
        if (clearFilters) {
            clearFilters.addEventListener('click', () => {
                this.currentFilters = {
                    category: 'all',
                    priceMin: null,
                    priceMax: null,
                    searchTerm: this.currentFilters.searchTerm
                };
                
                if (categorySelect) categorySelect.value = 'all';
                if (priceMin) priceMin.value = '';
                if (priceMax) priceMax.value = '';
                
                this.lastVisible = null;
                this.loadListings();
                this.toggleClearFilters(false);
            });
        }
    }

    setupTabs() {
        const tabButtons = document.querySelectorAll('.tab-btn');
        
        tabButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                // Update active state
                tabButtons.forEach(b => {
                    b.classList.remove('active');
                    b.setAttribute('aria-selected', 'false');
                });
                btn.classList.add('active');
                btn.setAttribute('aria-selected', 'true');
                
                this.currentSort = btn.dataset.sort;
                this.lastVisible = null;
                this.loadListings();
            });
        });
    }

    setupLoadMore() {
        const loadMoreBtn = document.getElementById('load-more');
        
        if (loadMoreBtn) {
            loadMoreBtn.addEventListener('click', () => {
                this.loadListings();
            });
        }
    }

    setupNavigation() {
        const profileLink = document.getElementById('profile-link');
        const chatLink = document.getElementById('chat-link');
        const logoutBtn = document.getElementById('logout-btn');
        const notifications = document.getElementById('notifications');
        
        if (profileLink) {
            profileLink.addEventListener('click', () => {
                window.location.href = 'profile.html';
            });
        }
        
        if (notifications) {
            notifications.addEventListener('click', () => {
                // TODO: Implement notifications panel
            });
        }
        
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                // Create styled confirmation toast
                const confirmToast = document.createElement('div');
                confirmToast.className = 'toast confirmation-toast';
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
                confirmBtn.addEventListener('click', async () => {
                    try {
                        await auth.signOut();
                        window.location.href = 'index.html';
                    } catch (error) {
                        console.error('Logout error:', error);
                        this.showError('Failed to logout. Please try again.');
                    }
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
            });
        }
    }

    setupQuickActions() {
        const toggleFilters = document.getElementById('toggle-filters');
        const quickActions = document.getElementById('quick-actions');
        
        if (toggleFilters) {
            toggleFilters.addEventListener('click', () => {
                const filterControls = document.querySelector('.filter-controls');
                if (filterControls) {
                    const isVisible = filterControls.style.display !== 'none';
                    filterControls.style.display = isVisible ? 'none' : 'flex';
                    quickActions.style.display = isVisible ? 'none' : 'block';
                }
            });
        }
    }

    toggleClearFilters(show) {
        const clearFilters = document.getElementById('clear-filters');
        if (clearFilters) {
            clearFilters.style.display = show ? 'block' : 'none';
        }
    }

    showError(message) {
        // Create or update error toast
        let errorToast = document.getElementById('error-toast');
        if (!errorToast) {
            errorToast = document.createElement('div');
            errorToast.id = 'error-toast';
            errorToast.className = 'toast error-toast';
            document.body.appendChild(errorToast);
        }
        
        errorToast.innerHTML = `
            <i class="fas fa-exclamation-circle"></i>
            <span>${message}</span>
            <button onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        errorToast.style.display = 'block';
        setTimeout(() => {
            if (errorToast.parentElement) {
                errorToast.remove();
            }
        }, 5000);
    }

    showComingSoon(message) {
        // Create coming soon toast
        const toast = document.createElement('div');
        toast.className = 'toast info-toast';
        toast.innerHTML = `
            <i class="fas fa-info-circle"></i>
            <span>${message}</span>
            <button onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        document.body.appendChild(toast);
        setTimeout(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, 3000);
    }
}

// ===== VIEW LISTING DETAILS =====
window.viewListing = function(listingId) {
    window.location.href = `product-detail.html?id=${listingId}`;
}

// ===== INITIALIZE DASHBOARD =====
let dashboard;

document.addEventListener('DOMContentLoaded', () => {
    dashboard = new DashboardManager();
});

// ===== REAL-TIME UPDATES =====
// Listen for new listings in real-time
if (typeof db !== 'undefined') {
    db.collection('listings').onSnapshot((snapshot) => {
        snapshot.docChanges().forEach((change) => {
            if (change.type === 'added' && dashboard) {
                console.log('New listing added:', change.doc.data().title);
                
            }
        });
    });
}
