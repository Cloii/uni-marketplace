class NotificationManager {
    constructor() {
        this.notifications = [];
        this.unreadCount = 0;
        this.listeners = [];
        this.lastNotificationTime = Date.now();
        this.init();
    }

    init() {
        this.createNotificationUI();
        // Clean up any notifications older than 7 days on startup
        try { this.pruneOldNotifications(); } catch (e) { console.warn('pruneOldNotifications failed', e); }
        setTimeout(() => this.setupRealtimeListeners(), 1000);
    }

    // Remove notifications older than 7 days and update unreadCount/badge
    pruneOldNotifications() {
        const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
        const cutoff = Date.now() - SEVEN_DAYS_MS;
        const before = this.notifications.length;
        this.notifications = this.notifications.filter(n => {
            try {
                const t = n.timestamp?.toDate ? n.timestamp.toDate().getTime() : new Date(n.timestamp).getTime();
                return t >= cutoff;
            } catch (e) {
                // If timestamp parsing fails, keep the notification
                return true;
            }
        });

        // Recompute unread count
        this.unreadCount = this.notifications.reduce((acc, n) => acc + (n.read ? 0 : 1), 0);
        if (this.notifications.length !== before) {
            this.updateBadge();
        }
    }

    createNotificationUI() {
        const bell = document.getElementById('notifications');
        if (!bell) return;

        // Add badge for unread count
        if (!bell.querySelector('.notification-badge')) {
            const badge = document.createElement('span');
            badge.className = 'notification-badge';
            badge.style.cssText = `
                position: absolute;
                top: -3px;
                right: -3px;
                background: #e74c3c;
                color: white;
                border-radius: 10px;
                min-width: 16px;
                height: 16px;
                padding: 0 4px;
                font-size: 10px;
                font-weight: bold;
                display: none;
                align-items: center;
                justify-content: center;
                line-height: 1;
            `;
            bell.style.position = 'relative';
            bell.appendChild(badge);
        }

        // Create dropdown panel
        if (!document.getElementById('notification-panel')) {
            const panel = document.createElement('div');
            panel.id = 'notification-panel';
            panel.className = 'notification-panel';
            panel.style.cssText = `
                position: fixed;
                top: 70px;
                right: 20px;
                width: 360px;
                max-height: 500px;
                background: white;
                border-radius: 12px;
                box-shadow: 0 8px 32px rgba(0,0,0,0.2);
                display: none;
                flex-direction: column;
                z-index: 10000;
                overflow: hidden;
            `;
            
            panel.innerHTML = `
                <div style="padding: 16px 20px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;">
                    <h3 style="margin: 0; font-size: 16px; font-weight: 600;">
                        <i class="fas fa-bell" style="margin-right: 8px;"></i>
                        Notifications
                    </h3>
                    <button id="mark-all-read" style="background: rgba(255,255,255,0.2); border: none; color: white; cursor: pointer; font-size: 11px; padding: 5px 10px; border-radius: 4px; font-weight: 500; transition: all 0.2s;">
                        Mark all read
                    </button>
                </div>
                <div id="notification-list" style="overflow-y: auto; max-height: 420px;">
                    <div style="padding: 40px 20px; text-align: center; color: #95a5a6;">
                        <i class="fas fa-bell-slash" style="font-size: 48px; margin-bottom: 12px; opacity: 0.5;"></i>
                        <p style="margin: 0; font-size: 14px;">No notifications yet</p>
                    </div>
                </div>
            `;
            
            document.body.appendChild(panel);

            // Setup click handlers
            bell.addEventListener('click', (e) => {
                e.stopPropagation();
                this.togglePanel();
            });

            const markAllBtn = document.getElementById('mark-all-read');
            markAllBtn.addEventListener('mouseenter', () => {
                markAllBtn.style.background = 'rgba(255,255,255,0.3)';
            });
            markAllBtn.addEventListener('mouseleave', () => {
                markAllBtn.style.background = 'rgba(255,255,255,0.2)';
            });
            markAllBtn.addEventListener('click', () => {
                this.markAllAsRead();
            });

            // Close panel when clicking outside
            document.addEventListener('click', (e) => {
                if (!panel.contains(e.target) && e.target !== bell) {
                    panel.style.display = 'none';
                }
            });
        }
    }

    togglePanel() {
        const panel = document.getElementById('notification-panel');
        if (panel) {
            const isVisible = panel.style.display === 'flex';
            panel.style.display = isVisible ? 'none' : 'flex';
            
            if (!isVisible) {
                this.renderNotifications();
            }
        }
    }

    setupRealtimeListeners() {
        // Use the globally-set current user (other modules set window.currentUser)
        const user = window.currentUser || null;
        if (!db || !user) return;

        // Set initial timestamp to avoid loading old notifications
        // We'll fetch missed notifications within a lookback window, then set lastNotificationTime
        const LOOKBACK_MS = 24 * 60 * 60 * 1000; // 24 hours
        // Fetch missed notifications first
        this.fetchMissedNotifications(user, LOOKBACK_MS).catch(err => console.error('fetchMissedNotifications error:', err));
        // After attempting to fetch missed, set lastNotificationTime to now to avoid duplicates with live listeners
        this.lastNotificationTime = Date.now();

        // Listen for new orders (as buyer)
        db.collection('orders')
            .where('buyerId', '==', user.uid)
            .onSnapshot(snapshot => {
                snapshot.docChanges().forEach(change => {
                    const order = { id: change.doc.id, ...change.doc.data() };
                    const orderTime = order.createdAt?.toMillis?.() || order.updatedAt?.toMillis?.() || Date.now();
                    
                    // Only process recent changes
                    if (orderTime > this.lastNotificationTime - 5000) {
                        this.handleOrderNotification(order, change.type, 'buyer');
                    }
                });
            });

        // Listen for new orders (as seller)
        db.collection('orders')
            .where('sellerId', '==', user.uid)
            .onSnapshot(snapshot => {
                snapshot.docChanges().forEach(change => {
                    const order = { id: change.doc.id, ...change.doc.data() };
                    const orderTime = order.createdAt?.toMillis?.() || order.updatedAt?.toMillis?.() || Date.now();
                    
                    // Only process recent changes
                    if (orderTime > this.lastNotificationTime - 5000) {
                        this.handleOrderNotification(order, change.type, 'seller');
                    }
                });
            });

        // Listen for new ratings
        db.collection('ratings')
            .where('ratedUserId', '==', user.uid)
            .onSnapshot(snapshot => {
                snapshot.docChanges().forEach(change => {
                    if (change.type === 'added') {
                        const rating = change.doc.data();
                        const timestamp = rating.createdAt?.toMillis?.() || Date.now();
                        
                        if (timestamp > this.lastNotificationTime) {
                            this.addNotification({
                                type: 'rating',
                                title: 'New Review Received',
                                message: `You received a ${rating.rating}-star rating${rating.review ? ' with a review!' : '!'}`,
                                timestamp: rating.createdAt || new Date(),
                                icon: 'fa-star',
                                color: '#f39c12',
                                // meta for routing
                                meta: { tab: 'reviews' },
                                action: () => {
                                    // Open reviews tab on profile
                                    window.location.href = 'profile.html?tab=reviews';
                                }
                            });
                            
                            // Reload reviews if on profile page
                            if (window.reviewsManager && window.location.pathname.includes('profile.html')) {
                                setTimeout(() => {
                                    window.reviewsManager.loadReviewsForUser(currentUser.uid);
                                }, 1000);
                            }
                        }
                    }
                });
            });

        // Listen for new messages
        db.collection('chats')
            .where('participants', 'array-contains', user.uid)
            .onSnapshot(snapshot => {
                snapshot.docChanges().forEach(change => {
                    if (change.type === 'modified') {
                        const chat = change.doc.data();
                        const unreadCount = chat.unreadCount?.[currentUser.uid] || 0;
                        const messageTime = chat.lastMessageTime?.toMillis?.() || Date.now();
                        
                        if (unreadCount > 0 && messageTime > this.lastNotificationTime) {
                            const otherUserId = chat.participants.find(p => p !== currentUser.uid);
                            const otherUserName = chat.participantNames?.[otherUserId] || 'Someone';
                            
                            this.addNotification({
                                type: 'message',
                                title: 'New Message',
                                message: `${otherUserName}: ${chat.lastMessage}`,
                                timestamp: chat.lastMessageTime || new Date(),
                                icon: 'fa-comment',
                                color: '#3498db',
                                action: () => {
                                    // Open chat modal and select the conversation (pass avatar if available)
                                    if (window.toggleChatModal) {
                                        toggleChatModal();
                                        setTimeout(() => {
                                            if (window.selectChat) {
                                                selectChat(change.doc.id, otherUserName, chat.participantAvatars?.[otherUserId]);
                                            }
                                        }, 100);
                                    }
                                }
                            });
                        }
                    }
                });
            });
    }

    // Fetch recent events that occurred while the user was offline (or missed by realtime listeners)
    async fetchMissedNotifications(user, lookbackMs = 24 * 60 * 60 * 1000) {
        if (!db || !user) return;
        const cutoff = Date.now() - lookbackMs;
        const cutoffTs = firebase.firestore.Timestamp.fromDate(new Date(cutoff));

        try {
            // Orders as buyer (placed recently)
            const buyerSnap = await db.collection('orders')
                .where('buyerId', '==', user.uid)
                .where('createdAt', '>=', cutoffTs)
                .get();
            buyerSnap.forEach(doc => {
                const order = { id: doc.id, ...doc.data() };
                const title = 'Order Placed';
                this.addNotification({
                    type: 'order_missed',
                    title,
                    message: `Your order for "${order.listingTitle || 'an item'}" was placed.`,
                    timestamp: order.createdAt || new Date(),
                    icon: 'fa-shopping-cart',
                    color: '#27ae60',
                    action: () => {
                        // Prefer opening the listing if available, otherwise go to orders tab
                        if (order.listingId) {
                            window.location.href = 'product-detail.html?id=' + encodeURIComponent(order.listingId);
                        } else {
                            window.location.href = 'profile.html?tab=orders&orderId=' + order.id;
                        }
                    }
                });
            });

            // Orders as seller (placed recently)
            const sellerSnap = await db.collection('orders')
                .where('sellerId', '==', user.uid)
                .where('createdAt', '>=', cutoffTs)
                .get();
            sellerSnap.forEach(doc => {
                const order = { id: doc.id, ...doc.data() };
                this.addNotification({
                    type: 'order_missed',
                    title: 'New Order Received',
                    message: `${order.buyerName || 'A buyer'} ordered "${order.listingTitle || 'an item'}"`,
                    timestamp: order.createdAt || new Date(),
                    icon: 'fa-bell',
                    color: '#e67e22',
                    action: () => {
                        if (order.listingId) {
                            window.location.href = 'product-detail.html?id=' + encodeURIComponent(order.listingId);
                        } else {
                            window.location.href = 'profile.html?tab=orders&orderId=' + order.id;
                        }
                    }
                });
            });

            // Orders completed during lookback window (buyer)
            try {
                const buyerCompletedSnap = await db.collection('orders')
                    .where('buyerId', '==', user.uid)
                    .where('completedAt', '>=', cutoffTs)
                    .get();
                buyerCompletedSnap.forEach(doc => {
                    const order = { id: doc.id, ...doc.data() };
                    this.addNotification({
                        type: 'order_completed_missed',
                        title: 'Order Completed',
                        message: `Your order for "${order.listingTitle || 'an item'}" was marked received.`,
                        timestamp: order.completedAt || new Date(),
                        icon: 'fa-check-circle',
                        color: '#27ae60',
                        action: () => { window.location.href = 'profile.html?tab=orders&orderId=' + order.id; }
                    });
                });

                // Orders completed during lookback window (seller)
                const sellerCompletedSnap = await db.collection('orders')
                    .where('sellerId', '==', user.uid)
                    .where('completedAt', '>=', cutoffTs)
                    .get();
                sellerCompletedSnap.forEach(doc => {
                    const order = { id: doc.id, ...doc.data() };
                    this.addNotification({
                        type: 'order_completed_missed',
                        title: 'Sale Completed',
                        message: `${order.buyerName || 'A buyer'} confirmed receipt for "${order.listingTitle || 'an item'}".`,
                        timestamp: order.completedAt || new Date(),
                        icon: 'fa-check-circle',
                        color: '#27ae60',
                        action: () => { window.location.href = 'profile.html?tab=orders&orderId=' + order.id; }
                    });
                });
            } catch (e) {
                console.warn('completedAt queries may require an index or field may not exist', e);
            }

            // Ratings
            const ratingsSnap = await db.collection('ratings')
                .where('ratedUserId', '==', user.uid)
                .where('createdAt', '>=', cutoffTs)
                .get();
            ratingsSnap.forEach(doc => {
                const rating = doc.data();
                this.addNotification({
                    type: 'rating_missed',
                    title: 'New Review Received',
                    message: `You received a ${rating.rating}-star rating${rating.review ? ' with a review' : ''}`,
                    timestamp: rating.createdAt || new Date(),
                    icon: 'fa-star',
                    color: '#f39c12',
                    action: () => { window.location.href = 'profile.html?tab=reviews'; }
                });
            });

            // Chats with unread messages
            const chatsSnap = await db.collection('chats')
                .where('participants', 'array-contains', user.uid)
                .where('lastMessageTime', '>=', cutoffTs)
                .get();
            chatsSnap.forEach(doc => {
                const chat = doc.data();
                const otherId = (chat.participants || []).find(p => p !== user.uid);
                const otherName = chat.participantNames?.[otherId] || 'Someone';
                const unread = chat.unreadCount?.[user.uid] || 0;
                if (unread > 0) {
                    this.addNotification({
                        type: 'message',
                        title: 'New Message',
                        message: `${otherName}: ${chat.lastMessage || 'New message'}`,
                        timestamp: chat.lastMessageTime || new Date(),
                        icon: 'fa-comment',
                        color: '#3498db',
                        chatId: doc.id,
                        otherUserId: otherId,
                        otherUserName: otherName,
                        otherUserAvatar: chat.participantAvatars?.[otherId],
                        action: () => {
                            if (window.toggleChatModal) toggleChatModal();
                            setTimeout(() => { if (window.selectChat) selectChat(doc.id, otherName, chat.participantAvatars?.[otherId]); }, 100);
                        }
                    });
                }
            });

            console.debug('fetchMissedNotifications: completed');
        } catch (error) {
            console.error('Error fetching missed notifications:', error);
        }
    }

    addNotification(notification) {
        // Prevent duplicates within 5 seconds
        const isDuplicate = this.notifications.some(n => 
            n.type === notification.type &&
            n.message === notification.message &&
            Math.abs(Date.now() - (n.timestamp?.toDate?.() || n.timestamp).getTime()) < 5000
        );

        if (isDuplicate) return;

        notification.id = Date.now() + Math.random();
        notification.read = false;
        this.notifications.unshift(notification);
        this.unreadCount++;
        this.updateBadge();
        this.showToast(notification);

        // Prune notifications older than 7 days so "mark all read" stays useful
        this.pruneOldNotifications();
    }

    showToast(notification) {
        const toast = document.createElement('div');
        toast.className = 'notification-toast';
        toast.style.cssText = `
            position: fixed;
            top: 90px;
            right: 20px;
            background: white;
            padding: 16px 20px;
            border-radius: 12px;
            box-shadow: 0 8px 24px rgba(0,0,0,0.2);
            max-width: 360px;
            z-index: 10001;
            display: flex;
            gap: 14px;
            align-items: start;
            cursor: pointer;
            animation: slideIn 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55);
            border-left: 4px solid ${notification.color};
        `;

        toast.innerHTML = `
            <div style="width: 36px; height: 36px; border-radius: 50%; background: ${notification.color}15; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                <i class="fas ${notification.icon}" style="color: ${notification.color}; font-size: 16px;"></i>
            </div>
            <div style="flex: 1; min-width: 0;">
                <div style="font-weight: 600; margin-bottom: 4px; font-size: 14px; color: #2c3e50;">${notification.title}</div>
                <div style="font-size: 13px; color: #7f8c8d; line-height: 1.4; word-wrap: break-word;">${notification.message}</div>
            </div>
            <button style="background: none; border: none; cursor: pointer; color: #bdc3c7; font-size: 20px; padding: 0; line-height: 1; flex-shrink: 0;">&times;</button>
        `;

        document.body.appendChild(toast);

        const closeBtn = toast.querySelector('button');
        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toast.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        });

        if (notification.action) {
            toast.addEventListener('click', () => {
                notification.action();
                toast.style.animation = 'slideOut 0.3s ease';
                setTimeout(() => toast.remove(), 300);
            });
        }

        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 6000);
    }

    updateBadge() {
        const bell = document.getElementById('notifications');
        if (!bell) return;

        const badge = bell.querySelector('.notification-badge');
        if (badge) {
            const count = this.unreadCount > 99 ? '99+' : this.unreadCount;
            badge.textContent = count;
            badge.style.display = this.unreadCount > 0 ? 'flex' : 'none';
        }
    }

    renderNotifications() {
        const list = document.getElementById('notification-list');
        if (!list) return;

        if (this.notifications.length === 0) {
            list.innerHTML = `
                <div style="padding: 40px 20px; text-align: center; color: #95a5a6;">
                    <i class="fas fa-bell-slash" style="font-size: 48px; margin-bottom: 12px; opacity: 0.5;"></i>
                    <p style="margin: 0; font-size: 14px;">No notifications yet</p>
                </div>
            `;
            return;
        }

        list.innerHTML = this.notifications.map(n => `
            <div class="notification-item ${n.read ? 'read' : 'unread'}" 
                 data-id="${n.id}"
                 style="padding: 16px 20px; border-bottom: 1px solid #f0f0f0; cursor: pointer; background: ${n.read ? 'white' : '#f8f9ff'}; transition: all 0.2s;">
                <div style="display: flex; gap: 14px; align-items: start;">
                    <div style="width: 36px; height: 36px; border-radius: 50%; background: ${n.color}15; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                        <i class="fas ${n.icon}" style="color: ${n.color}; font-size: 16px;"></i>
                    </div>
                    <div style="flex: 1; min-width: 0;">
                        <div style="font-weight: 600; font-size: 13px; margin-bottom: 3px; color: #2c3e50;">${n.title}</div>
                        <div style="font-size: 13px; color: #7f8c8d; margin-bottom: 6px; line-height: 1.4; word-wrap: break-word;">${n.message}</div>
                        <div style="font-size: 11px; color: #bdc3c7;">${this.getTimeAgo(n.timestamp)}</div>
                    </div>
                    ${!n.read ? '<div style="width: 8px; height: 8px; background: #667eea; border-radius: 50%; flex-shrink: 0; margin-top: 14px;"></div>' : ''}
                </div>
            </div>
        `).join('');

        // Add hover effect and click handlers
        list.querySelectorAll('.notification-item').forEach(item => {
            item.addEventListener('mouseenter', () => {
                item.style.background = item.classList.contains('read') ? '#f8f9fa' : '#f0f3ff';
            });
            item.addEventListener('mouseleave', () => {
                item.style.background = item.classList.contains('read') ? 'white' : '#f8f9ff';
            });
            item.addEventListener('click', () => {
                const id = parseFloat(item.dataset.id);
                const notification = this.notifications.find(n => n.id === id);
                if (notification && !notification.read) {
                    this.markAsRead(id);
                }
                if (notification?.action) {
                    notification.action();
                    document.getElementById('notification-panel').style.display = 'none';
                }
            });
        });
    }

    markAsRead(notificationId) {
        const notification = this.notifications.find(n => n.id === notificationId);
        if (notification && !notification.read) {
            notification.read = true;
            this.unreadCount = Math.max(0, this.unreadCount - 1);
            this.updateBadge();
            this.renderNotifications();
        }
    }

    markAllAsRead() {
        this.notifications.forEach(n => n.read = true);
        this.unreadCount = 0;
        this.updateBadge();
        this.renderNotifications();
    }

    getTimeAgo(timestamp) {
        const now = new Date();
        const time = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
        const diff = Math.floor((now - time) / 1000);

        if (diff < 60) return 'Just now';
        if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
        if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
        return time.toLocaleDateString();
    }
}

// ============================================
// REVIEWS INTEGRATION FOR PROFILE
// ============================================

class ReviewsManager {
    constructor() {
        this.reviews = [];
        this.userRating = 0;
    }

    async loadReviewsForUser(userId) {
        const container = document.getElementById('reviews-list') || this.createReviewsContainer();
        if (!container) return [];

        // Show loading state
        container.innerHTML = `
            <div style="text-align: center; padding: 40px 20px; color: #7f8c8d;">
                <i class="fas fa-spinner fa-spin" style="font-size: 32px; margin-bottom: 12px;"></i>
                <p style="margin: 0; font-size: 14px;">Loading reviews...</p>
            </div>
        `;

        try {
            // First try with orderBy
            let snapshot;
            try {
                snapshot = await db.collection('ratings')
                    .where('ratedUserId', '==', userId)
                    .orderBy('createdAt', 'desc')
                    .get();
            } catch (indexError) {
                // If index doesn't exist, fetch without orderBy and sort client-side
                console.log('Index not found, fetching without orderBy...');
                snapshot = await db.collection('ratings')
                    .where('ratedUserId', '==', userId)
                    .get();
            }

            this.reviews = [];
            snapshot.forEach(doc => {
                this.reviews.push({ id: doc.id, ...doc.data() });
            });

            // Sort client-side if we didn't use orderBy
            this.reviews.sort((a, b) => {
                const aTime = a.createdAt?.toMillis?.() || 0;
                const bTime = b.createdAt?.toMillis?.() || 0;
                return bTime - aTime;
            });

            console.log('Loaded reviews:', this.reviews);

            this.calculateAverageRating();
            this.renderReviews();
            this.updateProfileRatingDisplay();

            return this.reviews;
        } catch (error) {
            console.error('Error loading reviews:', error);
            
            // Check if it's an index error
            const isIndexError = error.message.includes('index') || error.message.includes('composite');
            
            container.innerHTML = `
                <div style="text-align: center; padding: 40px 20px; color: ${isIndexError ? '#f39c12' : '#e74c3c'};">
                    <i class="fas fa-${isIndexError ? 'database' : 'exclamation-circle'}" style="font-size: 32px; margin-bottom: 12px;"></i>
                    <p style="margin: 0 0 8px 0; font-size: 14px; font-weight: 600;">${isIndexError ? 'Database Index Required' : 'Unable to load reviews'}</p>
                    <p style="margin: 0 0 12px 0; font-size: 12px; color: #7f8c8d; max-width: 500px; margin-left: auto; margin-right: auto;">
                        ${isIndexError ? 'Please create the Firestore index by clicking the link in the error message above, or reviews will load without sorting.' : error.message}
                    </p>
                    <button onclick="window.reviewsManager.loadReviewsForUser('${userId}')" style="margin-top: 12px; padding: 8px 16px; background: #3498db; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 13px;">
                        <i class="fas fa-redo"></i> Try Again
                    </button>
                </div>
            `;
            return [];
        }
    }

    calculateAverageRating() {
        if (this.reviews.length === 0) {
            this.userRating = 0;
            return;
        }

        const sum = this.reviews.reduce((acc, review) => acc + (review.rating || 0), 0);
        this.userRating = sum / this.reviews.length;
    }

    renderReviews() {
        const container = document.getElementById('reviews-list');
        if (!container) return;
        if (this.reviews.length === 0) {
            container.innerHTML = `
                <div class="no-reviews-message">
                    <i class="fas fa-comment-slash"></i>
                    <p>No reviews yet</p>
                    <small>Reviews will appear here once you start trading</small>
                </div>
            `;
            return;
        }

        container.innerHTML = '';
        this.reviews.forEach(review => {
            const reviewerName = review.reviewerName || review.reviewer || 'Anonymous';
            const rating = Number(review.rating) || 0;
            const comment = this.escapeHtml(review.review || review.comment || '');
            const date = this.formatDate(review.createdAt || review.timestamp || new Date());
            const role = (review.raterRole || review.reviewerRole || review.role || 'user').toLowerCase();
            const itemTitle = review.listingTitle || review.itemTitle || '';
            const itemId = review.listingId || review.itemId || '';

            const card = document.createElement('div');
            card.className = 'review-card';

            card.innerHTML = `
                <div class="review-left">
                    <div class="review-avatar">
                        <img src="${review.reviewerAvatar || review.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(reviewerName)}&background=FCD116&color=fff&size=72`}" alt="${this.escapeHtml(reviewerName)}">
                    </div>
                </div>
                <div class="review-right">
                    <div class="review-header">
                        <div>
                            <div class="reviewer-name">${this.escapeHtml(reviewerName)}</div>
                            <div class="review-badge ${role}">${role === 'seller' ? 'SELLER' : role === 'buyer' ? 'BUYER' : role.toUpperCase()}</div>
                        </div>
                        <div class="review-meta">
                            <div class="review-stars">${this.renderStars(rating)}</div>
                            <div class="rating-number">${rating.toFixed(1)}/5</div>
                        </div>
                    </div>
                    <div class="review-body">
                        <p class="review-text">${comment ? `"${comment}"` : '<em>No comment provided.</em>'}</p>
                    </div>
                    <div class="review-footer">
                        ${itemTitle ? `<a class="review-item-link" href="product-detail.html?id=${encodeURIComponent(itemId)}">${this.escapeHtml(itemTitle)}</a>` : ''}
                        <div class="review-date">${date}</div>
                    </div>
                </div>
            `;

            container.appendChild(card);
        });

        // Ensure hover style exists
        if (!document.getElementById('review-card-styles')) {
            const s = document.createElement('style');
            s.id = 'review-card-styles';
            s.textContent = `
                .review-card { display: flex; gap: 16px; align-items: flex-start; background: var(--bg-light, #fff); padding: 18px; border-radius: 12px; margin-bottom: 16px; box-shadow: var(--shadow, 0 2px 8px rgba(0,0,0,0.08)); border: 1px solid var(--border-light, #f0f0f0); }
                .review-left { flex: 0 0 72px; }
                .review-avatar img { width: 72px; height: 72px; border-radius: 12px; object-fit: cover; border: 4px solid var(--bg-light, #fff); }
                .review-right { flex: 1; display: flex; flex-direction: column; gap: 8px; }
                .review-header { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
                .reviewer-name { font-weight: 700; color: var(--text); }
                .review-badge { display: inline-block; padding: 6px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; color: white; }
                .review-badge.seller { background: var(--primary); }
                .review-badge.buyer { background: var(--accent); color: #2c3e50; }
                .review-meta { display: flex; align-items: center; gap: 8px; }
                .review-stars i { color: var(--accent); margin-right: 2px; }
                .rating-number { color: var(--text-light); font-size: 13px; font-weight: 600; }
                .review-body { padding: 8px 0; }
                .review-text { color: var(--text); font-size: 14px; line-height: 1.6; margin: 0; }
                .review-footer { display: flex; justify-content: space-between; align-items: center; gap: 12px; border-top: 1px solid var(--border-light); padding-top: 10px; margin-top: 6px; }
                .review-item-link { color: var(--text-light); text-decoration: none; font-weight: 600; }
                .review-item-link:hover { color: var(--primary); }
                .review-date { color: var(--text-muted); font-size: 12px; }
                @media (max-width: 768px) { .review-card { flex-direction: column; } .review-left { flex: none; } }
            `;
            document.head.appendChild(s);
        }
    }

    createReviewsContainer() {
        const profileSection = document.querySelector('.profile-content') || document.querySelector('#main-content');
        if (!profileSection) return null;

        let reviewsSection = document.getElementById('your-reviews-section');
        if (!reviewsSection) {
            reviewsSection = document.createElement('section');
            reviewsSection.id = 'your-reviews-section';
            reviewsSection.className = 'profile-section';
            reviewsSection.style.marginTop = '24px';
            reviewsSection.innerHTML = `
                <div style="background: white; border-radius: 16px; padding: 28px; box-shadow: 0 2px 12px rgba(0,0,0,0.08);">
                    <h2 style="margin: 0 0 24px 0; font-size: 24px; color: #2c3e50; display: flex; align-items: center; gap: 12px;">
                        <div style="width: 40px; height: 40px; border-radius: 10px; background: linear-gradient(135deg, #f39c12 0%, #e67e22 100%); display: flex; align-items: center; justify-content: center;">
                            <i class="fas fa-star" style="color: white; font-size: 18px;"></i>
                        </div>
                        Your Reviews
                    </h2>
                    <div id="reviews-list"></div>
                </div>
            `;
            profileSection.appendChild(reviewsSection);
        }

        return document.getElementById('reviews-list');
    }

    updateProfileRatingDisplay() {
        const ratingElement = document.getElementById('profile-rating');
        if (ratingElement) {
            if (this.reviews.length === 0) {
                ratingElement.textContent = 'No rating yet';
            } else {
                ratingElement.textContent = `${this.userRating.toFixed(1)}/5`;
            }
        }

        const starsContainer = document.getElementById('profile-stars');
        if (starsContainer) {
            starsContainer.innerHTML = this.renderStars(this.userRating);
        }

        const statsElement = document.getElementById('profile-stats');
        if (statsElement && window.userProfile) {
            statsElement.textContent = `${this.reviews.length} reviews | ${window.userProfile.salesCount || 0} sales | ${window.userProfile.purchaseCount || 0} purchases`;
        }
    }

    renderStars(rating) {
        let html = '';
        for (let i = 1; i <= 5; i++) {
            if (i <= rating) {
                html += '<i class="fas fa-star" style="color: #f39c12;"></i>';
            } else if (i - 0.5 <= rating) {
                html += '<i class="fas fa-star-half-alt" style="color: #f39c12;"></i>';
            } else {
                html += '<i class="far fa-star" style="color: #e0e0e0;"></i>';
            }
        }
        return html;
    }

    formatDate(timestamp) {
        if (!timestamp) return '';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// ============================================
// INITIALIZATION
// ============================================

let notificationManager;
let reviewsManager;

// Initialize immediately when user is available
if (typeof auth !== 'undefined') {
    auth.onAuthStateChanged(user => {
        if (user) {
            window.currentUser = user;
            
            // Initialize notification manager
            if (!window.notificationManager) {
                notificationManager = new NotificationManager();
                window.notificationManager = notificationManager;
            }
            
            // Initialize reviews manager
            if (!window.reviewsManager) {
                reviewsManager = new ReviewsManager();
                window.reviewsManager = reviewsManager;
            }
            
            // Load reviews if on profile page
            if (window.location.pathname.includes('profile.html') || window.location.pathname.endsWith('profile.html')) {
                setTimeout(() => {
                    if (window.reviewsManager) {
                        window.reviewsManager.loadReviewsForUser(user.uid);
                    }
                }, 1000);
            }
        }
    });
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }

    .chat-item-rating {
        margin: 2px 0;
        font-size: 12px;
        color: #f39c12;
        display: flex;
        align-items: center;
        gap: 4px;
    }
    
    .chat-item-rating-count {
        color: #666;
        margin-left: 4px;
    }

    .notification-item:hover {
        transform: translateX(-2px);
    }

    #notification-list::-webkit-scrollbar {
        width: 6px;
    }

    #notification-list::-webkit-scrollbar-track {
        background: #f1f1f1;
    }

    #notification-list::-webkit-scrollbar-thumb {
        background: #cbd5e0;
        border-radius: 3px;
    }

    #notification-list::-webkit-scrollbar-thumb:hover {
        background: #a0aec0;
    }
`;
document.head.appendChild(style);

// Export for use in other files
window.NotificationManager = NotificationManager;
window.ReviewsManager = ReviewsManager;