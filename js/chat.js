// Globals
let currentChatId = null;
let unsubscribeMessages = null;
let unsubscribeChats = null;
let pinnedOrderActionsBar = false;
let currentUser = null;

// Auth listener
// Auth listener
if (auth) {
    auth.onAuthStateChanged(user => {
        currentUser = user;
        window.currentUser = user; // Make globally available
        if (user) {
            console.log('User signed in:', user.uid);
            // Small delay to ensure Firestore is ready
            setTimeout(() => {
                loadChats();
                listenToChats();
            }, 100);
        } else {
            console.log('No user signed in');
            if (unsubscribeChats) unsubscribeChats();
        }
    });
} else {
    currentUser = { uid: 'mockUser', displayName: 'You', email: 'mock@example.com' };
    console.warn('No auth available - using mock user');
}
// DOM Ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded - wiring chat icon');
    const chatLink = document.getElementById('chat-link');
    if (chatLink) {
        chatLink.addEventListener('click', (e) => {
            console.log('Chat icon clicked!');
            e.preventDefault();
            toggleChatModal();
        });
        console.log('Click handler attached to #chat-link');
    } else {
        console.error('No #chat-link found - check HTML');
    }
    
    // Inject chat modal styles immediately
    injectChatStyles();
});

// Inject chat modal styles
function injectChatStyles() {
    if (!document.getElementById('chat-modal-styles')) {
        const chatStyles = document.createElement('style');
        chatStyles.id = 'chat-modal-styles';
        chatStyles.textContent = `
            .chat-modal { 
                position: fixed; 
                inset: 0; 
                display: none;
                align-items: center; 
                justify-content: center; 
                z-index: 10000; 
                background: rgba(0,0,0,0.5); 
            }
            .chat-modal.active {
                display: flex;
            }
            .chat-modal-content { 
                width: 92%; 
                max-width: 1100px; 
                height: 80%; 
                background: #ffffff; 
                border-radius: 12px; 
                overflow: hidden; 
                box-shadow: 0 12px 40px rgba(0,0,0,0.3); 
                display: flex; 
                flex-direction: column; 
            }
            .chat-header { 
                padding: 14px 20px; 
                display: flex; 
                justify-content: space-between; 
                align-items: center; 
                background: linear-gradient(90deg, #0038A8, #FCD116); 
                color: white; 
            }
            .chat-header h2 { 
                margin: 0; 
                font-size: 18px; 
                font-weight: 700; 
                display: flex; 
                align-items: center; 
                gap: 12px; 
            }
            .chat-header-avatar { 
                width: 44px; 
                height: 44px; 
                border-radius: 50%; 
                object-fit: cover; 
                border: 3px solid rgba(255,255,255,0.9); 
            }
            .close-btn {
                background: rgba(255,255,255,0.2);
                border: none;
                color: white;
                font-size: 24px;
                cursor: pointer;
                padding: 4px 12px;
                border-radius: 4px;
                transition: background 0.2s;
            }
            .close-btn:hover {
                background: rgba(255,255,255,0.3);
            }
            .chat-container { 
                display: flex; 
                height: calc(100% - 64px); 
            }
            .chat-sidebar { 
                width: 300px; 
                border-right: 1px solid #f0f0f0; 
                background: #fafafa; 
                padding: 16px; 
                overflow: auto; 
            }
            .chat-main { 
                flex: 1; 
                display: flex; 
                flex-direction: column; 
                background: #fff; 
            }
            .chat-search {
                position: relative;
                margin-bottom: 16px;
            }
            .chat-search i {
                position: absolute;
                left: 14px;
                top: 50%;
                transform: translateY(-50%);
                color: #7f8c8d;
                z-index: 1;
                pointer-events: none;
            }
            .chat-search input {
                width: 100%;
                padding: 8px 12px 8px 40px;
                border: 1px solid #ddd;
                border-radius: 6px;
                font-size: 14px;
                box-sizing: border-box;
            }
            .chat-list { 
                list-style: none; 
                padding: 0; 
                margin: 0; 
                display: flex; 
                flex-direction: column; 
                gap: 8px; 
            }
            .chat-item { 
                display: flex; 
                gap: 12px; 
                align-items: center; 
                padding: 12px; 
                border-radius: 8px; 
                cursor: pointer; 
                transition: background 0.15s; 
            }
            .chat-item:hover { 
                background: rgba(0,0,0,0.05); 
            }
            .chat-item.active {
                background: rgba(0, 56, 168, 0.1);
            }
            .chat-avatar { 
                width: 44px; 
                height: 44px; 
                border-radius: 50%; 
                object-fit: cover; 
                border: 2px solid #0038A8; 
            }
            .chat-avatar-placeholder { 
                width: 44px; 
                height: 44px; 
                border-radius: 50%; 
                background: #0038A8; 
                display: flex; 
                align-items: center; 
                justify-content: center; 
                color: white; 
                font-size: 18px;
                flex-shrink: 0;
            }
            .chat-item-content { 
                flex: 1; 
                min-width: 0; 
            }
            .chat-item-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 4px;
            }
            .chat-item .chat-name { 
                font-weight: 600; 
                color: #0038A8; 
                white-space: nowrap; 
                overflow: hidden; 
                text-overflow: ellipsis; 
            }
            .chat-item .chat-time { 
                color: #888; 
                font-size: 12px; 
            }
            .chat-item-message {
                color: #666;
                font-size: 13px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .messages-container { 
                padding: 18px; 
                overflow: auto; 
                flex: 1; 
                background: #f9f9f9;
            }
            .message { 
                max-width: 72%; 
                margin-bottom: 12px; 
            }
            .message.sent { 
                margin-left: auto; 
                text-align: right; 
            }
            .message.received { 
                margin-right: auto; 
                display: flex; 
                gap: 10px; 
                align-items: flex-start; 
            }
            .chat-msg-avatar { 
                width: 36px; 
                height: 36px; 
                border-radius: 8px; 
                object-fit: cover; 
            }
            .message-bubble { 
                display: inline-block; 
                padding: 10px 14px; 
                border-radius: 12px; 
                background: #f6f8fa; 
                color: #222; 
                box-shadow: 0 2px 8px rgba(0,0,0,0.08); 
                word-wrap: break-word;
            }
            .message.sent .message-bubble { 
                background: linear-gradient(90deg, #0038A8, #002a7a); 
                color: white; 
            }
            .message.system-message { 
                text-align: center; 
                opacity: 0.95; 
                max-width: 90%;
                margin: 16px auto;
            }
            .message-time {
                font-size: 11px;
                color: #95a5a6;
                margin-top: 4px;
            }
            .chat-input { 
                padding: 12px 16px; 
                border-top: 1px solid #f0f0f0; 
                display: flex; 
                gap: 8px; 
                align-items: center; 
                background: #fff; 
            }
            .chat-input input[type="text"] { 
                flex: 1; 
                border: 1px solid #d1d5db; 
                border-radius: 6px; 
                padding: 10px 12px; 
                font-size: 15px; 
                background: #fff; 
                color: #222; 
            }
            .chat-input button { 
                background: none; 
                border: none; 
                cursor: pointer; 
                color: #0038A8; 
                font-size: 20px; 
                padding: 8px; 
                display: flex;
                align-items: center;
                justify-content: center;
                transition: transform 0.2s;
            }
            .chat-input button:hover {
                transform: scale(1.1);
            }
            .chat-input button:disabled { 
                color: #ccc; 
                cursor: not-allowed; 
            }
            .attach-btn, .send-btn {
                width: 40px;
                height: 40px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            .attach-btn:hover:not(:disabled),
            .send-btn:hover:not(:disabled) {
                background: rgba(0, 56, 168, 0.1);
            }
            .order-actions-bar { 
                padding: 12px 16px;
                background: #f8f9fa;
                border-top: 1px solid #e9ecef;
            }
            .order-actions-bar-inner {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
            }
            .order-actions-status {
                display: flex;
                align-items: center;
                gap: 8px;
                font-weight: 600;
                font-size: 14px;
            }
            .order-actions-inline {
                display: flex;
                gap: 8px;
                flex-wrap: wrap;
            }
            .order-action-btn {
                padding: 8px 16px;
                border: none;
                border-radius: 6px;
                font-size: 13px;
                font-weight: 600;
                cursor: pointer;
                display: flex;
                align-items: center;
                gap: 6px;
                transition: all 0.2s;
            }
            .order-action-btn:hover:not(:disabled) {
                transform: translateY(-1px);
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            }
            .btn-confirm {
                background: #27ae60;
                color: white;
            }
            .btn-cancel {
                background: #e74c3c;
                color: white;
            }
            .btn-ship {
                background: #3498db;
                color: white;
            }
            .btn-received {
                background: #9b59b6;
                color: white;
            }
            .btn-rate {
                background: #f39c12;
                color: white;
            }
            .btn-rated {
                background: #95a5a6;
                color: white;
                cursor: not-allowed;
            }
            .unread-badge { 
                background: #e74c3c; 
                color: #fff; 
                border-radius: 12px; 
                padding: 2px 8px; 
                font-size: 11px; 
                font-weight: 700; 
            }
            .image-preview {
                padding: 12px 16px;
                background: #f8f9fa;
                border-top: 1px solid #e9ecef;
                display: flex;
                align-items: center;
                gap: 12px;
            }
            .image-preview img {
                max-width: 120px;
                max-height: 120px;
                object-fit: contain;
                border-radius: 8px;
            }
            .remove-preview {
                background: #e74c3c;
                color: white;
                border: none;
                border-radius: 50%;
                width: 28px;
                height: 28px;
                font-size: 18px;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            
            /* Order card styles */
            .order-card-message {
                background: white;
                border-radius: 12px;
                padding: 16px;
                box-shadow: 0 2px 12px rgba(0,0,0,0.1);
                max-width: 85%;
                margin: 16px auto;
            }
            .order-card-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 12px;
            }
            .order-label {
                font-weight: 700;
                font-size: 14px;
                color: #0038A8;
            }
            .order-time {
                font-size: 12px;
                color: #95a5a6;
            }
            .order-card-content {
                display: flex;
                gap: 16px;
                margin-bottom: 12px;
            }
            .order-card-image {
                width: 80px;
                height: 80px;
                object-fit: cover;
                border-radius: 8px;
            }
            .order-card-details {
                flex: 1;
            }
            .order-card-details h4 {
                margin: 0 0 8px 0;
                font-size: 16px;
                color: #2c3e50;
            }
            .order-card-price {
                font-size: 18px;
                font-weight: 700;
                color: #27ae60;
                margin: 4px 0;
            }
            .order-status-badge {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 6px 12px;
                border-radius: 20px;
                font-size: 12px;
                font-weight: 600;
                margin-top: 8px;
            }
            
            /* Update message styles */
            .order-update-message {
                display: flex;
                align-items: center;
                gap: 12px;
                background: white;
                padding: 12px 16px;
                border-radius: 8px;
                max-width: 500px;
                margin: 16px auto;
                box-shadow: 0 2px 8px rgba(0,0,0,0.08);
            }
            .update-icon {
                font-size: 24px;
            }
            .update-text {
                flex: 1;
            }
            .update-text strong {
                display: block;
                margin-bottom: 4px;
                color: #2c3e50;
            }
            .update-text p {
                margin: 0;
                font-size: 13px;
                color: #7f8c8d;
            }
            .update-time {
                display: block;
                font-size: 11px;
                color: #95a5a6;
                margin-top: 4px;
            }
            
            /* Rating modal */
            .chat-rating-modal {
                position: fixed;
                inset: 0;
                background: rgba(0,0,0,0.6);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10001;
            }
            .chat-rating-content {
                background: white;
                padding: 28px;
                border-radius: 12px;
                max-width: 400px;
                width: 90%;
            }
            .chat-rating-content h3 {
                margin: 0 0 20px 0;
                text-align: center;
                color: #2c3e50;
            }
            .rating-stars-input {
                display: flex;
                justify-content: center;
                gap: 8px;
                font-size: 32px;
                margin-bottom: 20px;
            }
            .rating-stars-input i {
                cursor: pointer;
                color: #ddd;
                transition: color 0.2s;
            }
            .rating-stars-input i:hover,
            .rating-stars-input i.fas {
                color: #f39c12;
            }
            #rating-review-input {
                width: 100%;
                min-height: 100px;
                padding: 12px;
                border: 1px solid #ddd;
                border-radius: 8px;
                font-family: inherit;
                font-size: 14px;
                resize: vertical;
                margin-bottom: 16px;
            }
            .rating-actions {
                display: flex;
                gap: 12px;
                justify-content: flex-end;
            }
            
            /* Toast notifications */
            .chat-toast {
                position: fixed;
                bottom: 20px;
                right: 20px;
                padding: 16px 20px;
                background: white;
                border-radius: 8px;
                box-shadow: 0 4px 20px rgba(0,0,0,0.2);
                display: flex;
                align-items: center;
                gap: 12px;
                z-index: 10002;
                animation: slideInUp 0.3s ease;
                max-width: 400px;
            }
            .chat-toast.error {
                border-left: 4px solid #e74c3c;
            }
            .chat-toast.error i {
                color: #e74c3c;
            }
            .chat-toast.info {
                border-left: 4px solid #3498db;
            }
            .chat-toast.info i {
                color: #3498db;
            }
            .chat-toast.show {
                opacity: 1;
            }
            
            @keyframes slideInUp {
                from {
                    transform: translateY(100px);
                    opacity: 0;
                }
                to {
                    transform: translateY(0);
                    opacity: 1;
                }
            }
            
            @media (max-width: 800px) { 
                .chat-modal-content { 
                    width: 100%; 
                    height: 100%; 
                    border-radius: 0; 
                }
                .chat-container {
                    flex-direction: column;
                }
                .chat-sidebar { 
                    width: 100%;
                    height: auto;
                    max-height: 40%;
                    border-right: none;
                    border-bottom: 1px solid #f0f0f0;
                }
                .chat-main {
                    flex: 1;
                    min-height: 0;
                }
                .chat-header h2 {
                    font-size: 16px;
                }
                .chat-header-avatar {
                    width: 36px;
                    height: 36px;
                }
                .message {
                    max-width: 85%;
                }
                .order-card-message {
                    max-width: 95%;
                }
                .chat-input {
                    padding: 10px 12px;
                }
                .chat-input input[type="text"] {
                    font-size: 14px;
                    padding: 8px 10px;
                }
            }
        `;
        document.head.appendChild(chatStyles);
        console.log('Chat styles injected');
    }
}

// Toggle modal
function toggleChatModal() {
    console.log('Toggling modal');
    let modal = document.querySelector('.chat-modal');
    if (!modal) {
        console.log('Creating modal');
        createChatModal();
        modal = document.querySelector('.chat-modal');
    }
    modal.classList.toggle('active');
    
    if (modal.classList.contains('active')) {
        loadChats();
    }
}

// Create the entire modal DOM
function createChatModal() {
    const modal = document.createElement('div');
    modal.className = 'chat-modal';

    const content = document.createElement('div');
    content.className = 'chat-modal-content';

    const header = document.createElement('div');
    header.className = 'chat-header';
    header.innerHTML = `
        <h2>Chats</h2>
        <div style="display:flex; gap:.5rem; align-items:center;">
            <button class="close-btn" id="delete-chat-btn" title="Delete conversation" disabled>
                <i class="fas fa-trash"></i>
            </button>
            <button class="close-btn" onclick="toggleChatModal()">&times;</button>
        </div>
    `;

    const container = document.createElement('div');
    container.className = 'chat-container';

    const sidebar = document.createElement('aside');
    sidebar.className = 'chat-sidebar';
    sidebar.innerHTML = `
        <h3 style="margin: 0 0 16px 0; font-size: 16px; color: #2c3e50;">Your Chats</h3>
        <div class="chat-search">
            <i class="fas fa-search"></i>
            <input type="text" id="chat-search-input" placeholder="Search chats...">
        </div>
        <ul class="chat-list" id="chat-list"></ul>
    `;

    const main = document.createElement('section');
    main.className = 'chat-main';
    main.innerHTML = `
        <div class="messages-container" id="messages-container">
            <p style="text-align: center; color: #7f8c8d; margin-top: 2rem;">Select a chat to start messaging</p>
        </div>
        <div class="order-actions-bar" id="order-actions-bar" style="display:none;"></div>
        <div id="image-preview" class="image-preview" style="display: none;">
            <img id="preview-img" src="" alt="Preview">
            <button class="remove-preview" id="remove-preview">&times;</button>
        </div>
        <div class="chat-input">
            <button class="attach-btn" id="attach-image-btn" title="Attach image" disabled>
                <i class="fas fa-paperclip"></i>
            </button>
            <input type="file" id="image-input" accept="image/*" style="display: none;">
            <input type="text" id="message-input" placeholder="Type a message..." disabled>
            <button class="send-btn" id="send-btn" disabled>
                <i class="fas fa-paper-plane"></i>
            </button>
        </div>
    `;

    container.append(sidebar, main);
    content.append(header, container);
    modal.append(content);
    document.body.append(modal);

    // Event wiring
    modal.addEventListener('click', e => {
        if (e.target === modal) toggleChatModal();
    });
    
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            toggleChatModal();
        }
    });

    const input = document.getElementById('message-input');
    const sendBtn = document.getElementById('send-btn');
    const attachBtn = document.getElementById('attach-image-btn');
    const imageInput = document.getElementById('image-input');
    const removePreview = document.getElementById('remove-preview');
    const searchInput = document.getElementById('chat-search-input');
    const deleteBtn = document.getElementById('delete-chat-btn');
    
    if (input) {
        input.addEventListener('keypress', e => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
    }
    
    if (sendBtn) {
        sendBtn.addEventListener('click', sendMessage);
    }
    
    if (attachBtn) {
        attachBtn.addEventListener('click', () => {
            imageInput.click();
        });
    }
    
    if (imageInput) {
        imageInput.addEventListener('change', handleImageSelection);
    }
    
    if (removePreview) {
        removePreview.addEventListener('click', clearImagePreview);
    }
    
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            filterChats(e.target.value);
        });
    }

    if (deleteBtn) {
        deleteBtn.addEventListener('click', () => {
            if (!currentChatId) return;
            deleteCurrentChat(currentChatId);
        });
    }

    console.log('Modal created and wired');
}

// Listen to chats in real-time
function listenToChats() {
    if (!db || !currentUser) return;
    
    unsubscribeChats = db.collection('chats')
        .where('participants', 'array-contains', currentUser.uid)
        .orderBy('lastMessageTime', 'desc')
        .onSnapshot(snapshot => {
            const chats = [];
            snapshot.forEach(doc => {
                const data = doc.data();
                // Filter out deleted/archived conversations
                if (data.archivedBy && data.archivedBy[currentUser.uid]) return;
                // Skip if last message indicates deletion
                if (data.lastMessage === 'Conversation deleted') return;
                const otherUserId = data.participants.find(p => p !== currentUser.uid);
                chats.push({
                    id: doc.id,
                    otherUserId: otherUserId,
                    otherUserName: data.participantNames?.[otherUserId] || 'User',
                    otherUserAvatar: data.participantAvatars?.[otherUserId],
                    lastMessage: data.lastMessage || '',
                    lastMessageTime: data.lastMessageTime,
                    unreadCount: data.unreadCount?.[currentUser.uid] || 0
                });
            });
            renderChatList(chats);
        }, error => {
            console.error('Error listening to chats:', error);
        });
}

// Load chats
async function loadChats() {
    console.log('Loading chats');
    const list = document.getElementById('chat-list');
    if (!list) return;

    if (db && currentUser) {
        try {
            const snapshot = await db.collection('chats')
                .where('participants', 'array-contains', currentUser.uid)
                .orderBy('lastMessageTime', 'desc')
                .get();
            
            const userRatingsPromises = new Map();
            const userAvatarPromises = new Map();
            const chats = [];
            
            snapshot.forEach(doc => {
                const data = doc.data();
                // Filter out deleted/archived conversations
                if (data.archivedBy && data.archivedBy[currentUser.uid]) return;
                // Skip if last message indicates deletion
                if (data.lastMessage === 'Conversation deleted') return;
                const otherUserId = data.participants.find(p => p !== currentUser.uid);
                
                // Get user avatar if not in chat data
                let otherUserAvatar = data.participantAvatars?.[otherUserId];
                if (!otherUserAvatar && otherUserId && !userAvatarPromises.has(otherUserId)) {
                    userAvatarPromises.set(otherUserId, db.collection('users').doc(otherUserId).get()
                        .then(userDoc => {
                            if (userDoc.exists) {
                                return userDoc.data().avatar || null;
                            }
                            return null;
                        })
                        .catch(() => null)
                    );
                }
                
                // Get user ratings
                if (!userRatingsPromises.has(otherUserId)) {
                    userRatingsPromises.set(otherUserId, db.collection('ratings')
                        .where('ratedUserId', '==', otherUserId)
                        .get()
                        .then(ratingsSnap => {
                            if (ratingsSnap.empty) return { rating: null, reviewCount: 0 };
                            let totalRating = 0;
                            ratingsSnap.forEach(doc => {
                                totalRating += doc.data().rating || 0;
                            });
                            return {
                                rating: totalRating / ratingsSnap.size,
                                reviewCount: ratingsSnap.size
                            };
                        })
                        .catch(() => ({ rating: null, reviewCount: 0 }))
                    );
                }
                
                chats.push({
                    id: doc.id,
                    otherUserId: otherUserId,
                    otherUserName: data.participantNames?.[otherUserId] || 'User',
                    otherUserAvatar: otherUserAvatar,
                    avatarPromise: userAvatarPromises.get(otherUserId),
                    lastMessage: data.lastMessage || '',
                    lastMessageTime: data.lastMessageTime,
                    unreadCount: data.unreadCount?.[currentUser.uid] || 0,
                    ratingPromise: userRatingsPromises.get(otherUserId)
                });
            });
            
            // Wait for all avatar data and update chat objects
            await Promise.all(chats.map(async chat => {
                if (chat.avatarPromise && !chat.otherUserAvatar) {
                    const avatar = await chat.avatarPromise;
                    if (avatar) {
                        chat.otherUserAvatar = avatar;
                    }
                    delete chat.avatarPromise;
                }
            }));
            
            // Wait for all rating data and update chat objects
            await Promise.all(chats.map(async chat => {
                if (chat.ratingPromise) {
                    const ratingData = await chat.ratingPromise;
                    chat.rating = ratingData.rating;
                    chat.reviewCount = ratingData.reviewCount;
                    delete chat.ratingPromise;
                }
            }));
            
            renderChatList(chats);
        } catch (error) {
            console.error('Chat load error:', error);
        }
    } else {
        // Mock data
        const mockChats = [
            { 
                id: 'mock1', 
                otherUserName: 'Seller: Calculus Textbook', 
                lastMessage: 'Hey, still available?',
                lastMessageTime: new Date(),
                unreadCount: 2
            },
            { 
                id: 'mock2', 
                otherUserName: 'Buyer: Gym Set', 
                lastMessage: 'Can pickup tomorrow?',
                lastMessageTime: new Date(Date.now() - 3600000),
                unreadCount: 0
            }
        ];
        renderChatList(mockChats);
    }
}

function renderChatList(chats) {
    const list = document.getElementById('chat-list');
    if (!list) return;
    
    list.innerHTML = '';
    
    if (chats.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: #7f8c8d; padding: 1rem;">No chats yet</p>';
        return;
    }
    
    chats.forEach(chat => {
        const li = document.createElement('li');
        li.className = 'chat-item';
        li.dataset.chatId = chat.id;

        const timeAgo = getTimeAgo(chat.lastMessageTime);
        const firstLetter = chat.otherUserName ? chat.otherUserName.charAt(0).toUpperCase() : '?';
        let avatar = '';
        if (chat.otherUserAvatar) {
            // Add error handler to fallback to placeholder if image fails to load
            avatar = `<div style="position:relative;width:44px;height:44px;">
                <img src="${chat.otherUserAvatar}" alt="${chat.otherUserName}" class="chat-avatar" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                <div class="chat-avatar-placeholder" style="display:none;position:absolute;top:0;left:0;"><span style="font-size:18px;font-weight:600;">${firstLetter}</span></div>
            </div>`;
        } else {
            avatar = `<div class="chat-avatar-placeholder"><span style="font-size:18px;font-weight:600;">${firstLetter}</span></div>`;
        }

        li.innerHTML = `
            ${avatar}
            <div class="chat-item-content">
                <div class="chat-item-header">
                    <span class="chat-name" style="cursor:pointer;text-decoration:underline;color:#0038A8" data-user-id="${chat.otherUserId}">${chat.otherUserName}</span>
                    <span class="chat-time">${timeAgo}</span>
                </div>
                <div class="chat-item-rating" style="margin: 2px 0; font-size: 12px;">
                    ${chat.rating ? `<div style="color: #f39c12;">${'⭐'.repeat(Math.round(chat.rating))} <span style="color: #666; margin-left: 4px;">(${chat.reviewCount || 0} reviews)</span></div>` : ''}
                </div>
                <div class="chat-item-message">
                    ${chat.lastMessage || 'No messages yet'}
                </div>
            </div>
            ${chat.unreadCount > 0 ? `<span class="unread-badge">${chat.unreadCount}</span>` : ''}
        `;
        
        li.onclick = (e) => {
            if (e.target.classList.contains('chat-name')) {
                e.stopPropagation();
                openUserProfileModal(chat.otherUserId);
            } else {
                selectChat(chat.id, chat.otherUserName, chat.otherUserAvatar);
            }
        };
        list.appendChild(li);
    });
    
    console.log(`Rendered ${chats.length} chats`);
}

// Filter chats
function filterChats(searchTerm) {
    const items = document.querySelectorAll('.chat-item');
    const term = searchTerm.toLowerCase();
    
    items.forEach(item => {
        const name = item.querySelector('.chat-name').textContent.toLowerCase();
        const message = item.querySelector('.chat-item-message').textContent.toLowerCase();
        
        if (name.includes(term) || message.includes(term)) {
            item.style.display = 'flex';
        } else {
            item.style.display = 'none';
        }
    });
}

// Select chat
async function selectChat(chatId, chatName, avatar) {
    currentChatId = chatId;
    pinnedOrderActionsBar = false;
    
    document.querySelectorAll('.chat-item').forEach(item => item.classList.remove('active'));
    const selectedItem = document.querySelector(`[data-chat-id="${chatId}"]`);
    if (selectedItem) selectedItem.classList.add('active');

    const header = document.querySelector('.chat-header h2');
    let avatarUrl = avatar || null;
    
    // Try to get avatar from selected item
    if (!avatarUrl && selectedItem) {
        const img = selectedItem.querySelector('.chat-avatar');
        avatarUrl = img ? img.src : null;
    }
    
    // If still no avatar, try to fetch from Firestore
    if (!avatarUrl && db && currentUser) {
        try {
            const chatDoc = await db.collection('chats').doc(chatId).get();
            if (chatDoc.exists) {
                const chatData = chatDoc.data();
                const otherUserId = chatData.participants.find(p => p !== currentUser.uid);
                avatarUrl = chatData.participantAvatars?.[otherUserId] || null;
                
                // If still no avatar, try fetching from user document
                if (!avatarUrl && otherUserId) {
                    const userDoc = await db.collection('users').doc(otherUserId).get();
                    if (userDoc.exists) {
                        avatarUrl = userDoc.data().avatar || null;
                    }
                }
            }
        } catch (error) {
            console.error('Error fetching avatar:', error);
        }
    }
    
    window.currentChatOtherAvatar = avatarUrl || null;

    if (header) {
        if (window.currentChatOtherAvatar) {
            header.innerHTML = `<img src="${window.currentChatOtherAvatar}" class="chat-header-avatar" alt="avatar">`;
        } else {
            header.textContent = chatName || 'Chat';
        }
    }

    const input = document.getElementById('message-input');
    const sendBtn = document.getElementById('send-btn');
    const attachBtn = document.getElementById('attach-image-btn');
    
    if (input) input.disabled = false;
    if (sendBtn) sendBtn.disabled = false;
    if (attachBtn) attachBtn.disabled = false;
    if (input) input.focus();

    const deleteBtn = document.getElementById('delete-chat-btn');
    if (deleteBtn) deleteBtn.disabled = false;

    if (db && currentUser) {
        await markChatAsRead(chatId);
    }

    loadMessages(chatId);
    watchActiveOrder(chatId);
    console.log(`Selected chat: ${chatId}`);
}

// Mark chat as read
async function markChatAsRead(chatId) {
    if (!db || !currentUser) return;
    
    try {
        await db.collection('chats').doc(chatId).update({
            [`unreadCount.${currentUser.uid}`]: 0
        });
    } catch (error) {
        console.error('Error marking chat as read:', error);
    }
}

// Load messages
function loadMessages(chatId) {
    const container = document.getElementById('messages-container');
    if (!container) return;
    
    container.innerHTML = '<p style="text-align: center; color: #7f8c8d;">Loading messages...</p>';

    if (unsubscribeMessages) {
        unsubscribeMessages();
    }

    if (db && currentUser) {
        // First, fetch chat data to get participant avatars
        db.collection('chats').doc(chatId).get().then(chatDoc => {
            if (chatDoc.exists) {
                const chatData = chatDoc.data();
                const otherUserId = chatData.participants.find(p => p !== currentUser.uid);
                const otherUserAvatar = chatData.participantAvatars?.[otherUserId];
                if (otherUserAvatar) {
                    window.currentChatOtherAvatar = otherUserAvatar;
                } else if (otherUserId) {
                    // Try to fetch from user document
                    db.collection('users').doc(otherUserId).get().then(userDoc => {
                        if (userDoc.exists) {
                            const userData = userDoc.data();
                            if (userData.avatar) {
                                window.currentChatOtherAvatar = userData.avatar;
                            }
                        }
                    }).catch(console.error);
                }
            }
        }).catch(console.error);
        
        unsubscribeMessages = db.collection('chats').doc(chatId).collection('messages')
            .orderBy('timestamp', 'asc')
            .onSnapshot(snapshot => {
                container.innerHTML = '';
                
                if (snapshot.empty) {
                    container.innerHTML = '<p style="text-align: center; color: #7f8c8d;">No messages yet. Start the conversation!</p>';
                    return;
                }
                
                snapshot.forEach(doc => {
                    const msg = doc.data();
                    appendMessage(msg, container);
                });
                
                container.scrollTop = container.scrollHeight;
            }, err => {
                console.error('Messages load error:', err);
                container.innerHTML = '<p style="color: #e74c3c;">Error loading chat. Try refreshing.</p>';
            });
    } else {
        setTimeout(() => {
            container.innerHTML = '';
            appendMessage({
                text: 'Hey! Is this still available?',
                senderId: 'other',
                timestamp: new Date(Date.now() - 3600000)
            }, container);
            appendMessage({
                text: 'Yep, pickup tomorrow?',
                senderId: currentUser.uid,
                timestamp: new Date(Date.now() - 1800000)
            }, container);
            container.scrollTop = container.scrollHeight;
        }, 500);
    }
    
    console.log(`Loaded messages for ${chatId}`);
}

// Append message to container
function appendMessage(msg, container) {
    const div = document.createElement('div');
    
    if (msg.senderId === 'system') {
        div.className = 'message system-message';
        
        if (msg.type === 'order') {
            div.innerHTML = renderOrderMessage(msg);
        } else if (msg.type === 'order_update') {
            div.innerHTML = renderOrderUpdateMessage(msg);
        } else if (msg.type === 'order_summary') {
            div.innerHTML = renderOrderSummaryMessage(msg);
        } else if (msg.type === 'rating') {
            div.innerHTML = renderRatingMessage(msg);
        }
    } else {
        div.className = `message ${msg.senderId === currentUser.uid ? 'sent' : 'received'}`;
        
        let content = '';
        
        if (msg.imageUrl) {
            content = `
                <div class="message-image">
                    <img src="${msg.imageUrl}" alt="Shared image" onclick="openImageModal('${msg.imageUrl}')" style="max-width:180px;max-height:180px;cursor:pointer;border-radius:8px;">
                </div>
            `;
        }
        
        if (msg.text) {
            content += `<div class="message-bubble">${escapeHtml(msg.text)}</div>`;
        }
        
        const time = msg.timestamp?.toDate ? msg.timestamp.toDate() : new Date(msg.timestamp);
        const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        if (msg.senderId && msg.senderId !== currentUser.uid) {
            // Get avatar from multiple sources
            let avatarUrl = window.currentChatOtherAvatar || msg.senderAvatar || '';
            
            // If still no avatar, try to get from chat data
            if (!avatarUrl && db && currentChatId) {
                try {
                    // This is async but we're in a sync context, so we'll fetch it separately
                    // For now, use placeholder if no avatar
                } catch (e) {
                    console.error('Error getting avatar:', e);
                }
            }
            
            // Use placeholder if no avatar found
            const avatarHtml = avatarUrl ? 
                `<img src="${avatarUrl}" class="chat-msg-avatar" alt="avatar" onerror="this.style.display='none'; this.nextElementSibling.style.marginLeft='0';">` : 
                `<div class="chat-msg-avatar" style="width:36px;height:36px;border-radius:8px;background:#0038A8;display:flex;align-items:center;justify-content:center;color:white;font-size:14px;"><i class="fa-solid fa-user"></i></div>`;
            
            div.innerHTML = `
                ${avatarHtml}
                <div>
                    <div class="message-time" style="font-size:11px;color:#95a5a6;margin-bottom:4px;">${timeStr}</div>
                    ${content}
                </div>
            `;
        } else {
            div.innerHTML = `
                <div style="display:flex;justify-content:flex-end;align-items:center;gap:8px;">
                    <span class="message-time" style="font-size:11px;color:#95a5a6;">${timeStr}</span>
                </div>
                ${content}
            `;
        }
    }
    
    container.appendChild(div);
}

// Handle image selection
function handleImageSelection(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
        showChatError('Please select an image file');
        return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
        showChatError('Image must be less than 5MB');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = (event) => {
        const preview = document.getElementById('image-preview');
        const previewImg = document.getElementById('preview-img');
        
        if (previewImg && preview) {
            previewImg.src = event.target.result;
            preview.style.display = 'flex';
        }
    };
    reader.readAsDataURL(file);
}

// Clear image preview
function clearImagePreview() {
    const preview = document.getElementById('image-preview');
    const previewImg = document.getElementById('preview-img');
    const imageInput = document.getElementById('image-input');
    
    if (preview) preview.style.display = 'none';
    if (previewImg) previewImg.src = '';
    if (imageInput) imageInput.value = '';
}

// Upload image to Cloudinary
async function uploadImageToCloudinary(file) {
    if (!window.CLOUDINARY_CONFIG) {
        throw new Error('Cloudinary not configured');
    }
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', window.CLOUDINARY_CONFIG.uploadPreset);
    formData.append('folder', 'chat-images');
    
    try {
        const response = await fetch(
            `https://api.cloudinary.com/v1_1/${window.CLOUDINARY_CONFIG.cloudName}/image/upload`,
            {
                method: 'POST',
                body: formData
            }
        );
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error('Cloudinary error:', errorData);
            throw new Error(errorData.error?.message || 'Upload failed');
        }
        
        const data = await response.json();
        console.log('Image uploaded:', data.secure_url);
        return data.secure_url;
    } catch (error) {
        console.error('Upload error:', error);
        throw error;
    }
}

// Send message
async function sendMessage() {
    const input = document.getElementById('message-input');
    const imageInput = document.getElementById('image-input');
    
    if (!input || !imageInput) return;
    
    const text = input.value.trim();
    const imageFile = imageInput.files[0];
    
    if (!text && !imageFile) return;
    if (!currentChatId || !currentUser) return;

    const sendBtn = document.getElementById('send-btn');
    const attachBtn = document.getElementById('attach-image-btn');
    if (sendBtn) sendBtn.disabled = true;
    if (attachBtn) attachBtn.disabled = true;
    
    try {
        let imageUrl = null;
        
        if (imageFile) {
            showChatInfo('Uploading image...');
            imageUrl = await uploadImageToCloudinary(imageFile);
            clearImagePreview();
        }
        
        if (db) {
            const messageData = {
                senderId: currentUser.uid,
                senderName: currentUser.displayName || 'You',
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            if (text) messageData.text = text;
            if (imageUrl) messageData.imageUrl = imageUrl;
            
            await db.collection('chats').doc(currentChatId).collection('messages').add(messageData);
            
            const chatRef = db.collection('chats').doc(currentChatId);
            const chatDoc = await chatRef.get();
            const chatData = chatDoc.data();
            const otherUserId = chatData.participants.find(p => p !== currentUser.uid);
            
            await chatRef.update({
                lastMessage: text || '📷 Image',
                lastMessageTime: firebase.firestore.FieldValue.serverTimestamp(),
                [`unreadCount.${otherUserId}`]: firebase.firestore.FieldValue.increment(1),
                [`archivedBy.${currentUser.uid}`]: firebase.firestore.FieldValue.delete()
            });
            
            input.value = '';
        } else {
            const container = document.getElementById('messages-container');
            appendMessage({
                text: text,
                imageUrl: imageUrl,
                senderId: currentUser.uid,
                timestamp: new Date()
            }, container);
            container.scrollTop = container.scrollHeight;
            input.value = '';
        }
    } catch (error) {
        console.error('Send error:', error);
        showChatError('Failed to send message');
    } finally {
        if (sendBtn) sendBtn.disabled = false;
        if (attachBtn) attachBtn.disabled = false;
    }
}

// Create or get chat
async function createOrGetChat(otherUserId, otherUserName, otherUserAvatar, listingId = null) {
    if (!db || !currentUser) return null;
    
    try {
        // Check for existing chat between these two users
        const existingChat = await db.collection('chats')
            .where('participants', 'array-contains', currentUser.uid)
            .get();
        
        let archivedFound = false;
        for (const doc of existingChat.docs) {
            const data = doc.data();
            if (!data.participants.includes(otherUserId)) continue;
            
            // Skip if archived by current user (deleted conversations)
            if (data.archivedBy && data.archivedBy[currentUser.uid]) {
                continue;
            }
            
            // If archived by other user, we'll create a new chat
            if (data.archivedBy && data.archivedBy[otherUserId]) {
                continue;
            }
            
            // If listingId is provided, check if this chat is for a different listing
            // Create separate conversations for different products
            if (listingId && data.listingId) {
                // If this chat is for a different listing, create a new one
                if (data.listingId !== listingId) {
                    continue; // Skip this chat, create new one below
                }
            } else if (listingId && !data.listingId) {
                // If we're starting a new product conversation but found an old general chat
                // Create a new chat for this specific product
                continue;
            }
            
            // Found matching chat (same participants and same listing if specified)
            return doc.id;
        }
        
        // Get current user data
        const currentUserDoc = await db.collection('users').doc(currentUser.uid).get();
        const currentUserData = currentUserDoc.data();
        
        // Get other user data to ensure we have the latest info
        const otherUserDoc = await db.collection('users').doc(otherUserId).get();
        const otherUserData = otherUserDoc.data();
        
        const chatData = {
            participants: [currentUser.uid, otherUserId],
            participantNames: {
                [currentUser.uid]: currentUserData?.name || 'User',
                [otherUserId]: otherUserData?.name || otherUserName
            },
            participantAvatars: {
                [currentUser.uid]: currentUserData?.avatar || null,
                [otherUserId]: otherUserData?.avatar || otherUserAvatar || null
            },
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            lastMessage: '',
            lastMessageTime: firebase.firestore.FieldValue.serverTimestamp(),
            unreadCount: {
                [currentUser.uid]: 0,
                [otherUserId]: 0
            },
            createdAfterArchived: archivedFound || false
        };
        
        // Add listingId if provided (for product-specific conversations)
        if (listingId) {
            chatData.listingId = listingId;
        }
        
        const newChat = await db.collection('chats').add(chatData);
        console.log('Created new chat:', newChat.id, listingId ? `for listing ${listingId}` : '');
        return newChat.id;
    } catch (error) {
        console.error('Error creating/getting chat:', error);
        throw error;
    }
}

// Start chat from listing
window.startChatFromListing = async function(listingId, sellerId, sellerName, sellerAvatar, listingTitle) {
    if (!currentUser) {
        alert('Please login to chat');
        return;
    }
    
    if (sellerId === currentUser.uid) {
        alert('You cannot chat with yourself');
        return;
    }
    
    try {
        // Pass listingId to create separate conversations for different products
        const chatId = await createOrGetChat(sellerId, sellerName, sellerAvatar, listingId);
        toggleChatModal();
        
        setTimeout(() => {
            selectChat(chatId, sellerName, sellerAvatar);
            
            const input = document.getElementById('message-input');
            if (input) {
                input.value = `Hi! I'm interested in "${listingTitle}"`;
            }
            
            if (window.OrderSystem && listingId) {
                showCreateOrderOffer(listingId, sellerId, chatId, listingTitle);
            }
        }, 300);
    } catch (error) {
        console.error('Error starting chat:', error);
        alert('Failed to start chat');
    }
};

// Helper functions
function getTimeAgo(timestamp) {
    if (!timestamp) return '';
    
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return date.toLocaleDateString();
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showChatError(message) {
    const toast = document.createElement('div');
    toast.className = 'chat-toast error';
    toast.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
    document.body.appendChild(toast);
    
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function showChatInfo(message) {
    const toast = document.createElement('div');
    toast.className = 'chat-toast info';
    toast.innerHTML = `<i class="fas fa-info-circle"></i> ${message}`;
    document.body.appendChild(toast);
    
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Open image modal
window.openImageModal = function(imageUrl) {
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.9);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10003;
        cursor: pointer;
    `;
    modal.innerHTML = `
        <div style="position: relative; max-width: 90%; max-height: 90%;">
            <span style="position: absolute; top: -40px; right: 0; color: white; font-size: 32px; cursor: pointer;">&times;</span>
            <img src="${imageUrl}" alt="Full size" style="max-width: 100%; max-height: 90vh; object-fit: contain;">
        </div>
    `;
    
    document.body.appendChild(modal);
    
    modal.querySelector('span').onclick = (e) => {
        e.stopPropagation();
        modal.remove();
    };
    modal.onclick = () => modal.remove();
};

// Order message rendering
function renderOrderMessage(msg) {
    const order = msg.orderData;
    if (!order || !window.OrderSystem) return '<div>Order information unavailable</div>';
    
    const statusInfo = window.OrderSystem.getOrderStatusInfo(order.status);
    const isSeller = currentUser && currentUser.uid === order.sellerId;
    const isBuyer = currentUser && currentUser.uid === order.buyerId;
    
    const time = msg.timestamp?.toDate ? msg.timestamp.toDate() : new Date(msg.timestamp);
    const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    const actions = isSeller ? statusInfo.sellerActions : statusInfo.buyerActions;
    
    return `
        <div class="order-card-message">
            <div class="order-card-header">
                <span class="order-label">📦 Order Placed</span>
                <span class="order-time">${timeStr}</span>
            </div>
            <div class="order-card-content">
                <img src="${order.listingImage || 'https://via.placeholder.com/80'}" 
                     alt="${order.listingTitle}" 
                     class="order-card-image"
                     onerror="this.src='https://via.placeholder.com/80'">
                <div class="order-card-details">
                    <h4>${order.listingTitle}</h4>
                    <p class="order-card-price">₱${formatPriceInChat(order.price)}</p>
                    <div class="order-status-badge" style="background: ${statusInfo.color}20; color: ${statusInfo.color};">
                        <i class="fas ${statusInfo.icon}"></i> ${statusInfo.label}
                    </div>
                </div>
            </div>
            ${renderOrderActions(msg.orderId, actions, order)}
        </div>
    `;
}

// Floating order actions
function renderFloatingOrderActions(order, role) {
    const bar = document.getElementById('order-actions-bar');
    if (!bar || !window.OrderSystem) return;
    
    const statusInfo = window.OrderSystem.getOrderStatusInfo(order.status);
    const actions = role === 'seller' ? statusInfo.sellerActions : statusInfo.buyerActions;
    
    if (!actions || actions.length === 0) {
        bar.style.display = 'none';
        bar.innerHTML = '';
        return;
    }
    
    const buttonsHtml = renderOrderActions(order.id || order.orderId || '', actions, order);
    bar.innerHTML = `
        <div class="order-actions-bar-inner">
            <div class="order-actions-status" style="color:${statusInfo.color}">
                <i class="fas ${statusInfo.icon}"></i> ${statusInfo.label}
            </div>
            ${buttonsHtml}
        </div>
    `;
    bar.style.display = 'block';
}

let unsubscribeOrder = null;
function watchActiveOrder(chatId) {
    const bar = document.getElementById('order-actions-bar');
    if (unsubscribeOrder) {
        unsubscribeOrder();
        unsubscribeOrder = null;
    }
    
    if (!db || !currentUser) {
        if (bar) bar.style.display = 'none';
        return;
    }
    
    // Try to watch orders, handle permission/index errors gracefully
    try {
        unsubscribeOrder = db.collection('orders')
            .where('chatId', '==', chatId)
            .orderBy('createdAt', 'desc')
            .limit(1)
            .onSnapshot(snap => {
                if (snap.empty) {
                    if (bar && !pinnedOrderActionsBar) {
                        bar.style.display = 'none';
                        bar.innerHTML = '';
                    }
                    return;
                }
                
                const doc = snap.docs[0];
                const order = { id: doc.id, ...doc.data() };
                const role = currentUser.uid === order.sellerId ? 'seller' : 'buyer';
                pinnedOrderActionsBar = false;
                renderFloatingOrderActions(order, role);
            }, err => {
                
                // If it's an index error, show a helpful message
                if (err.code === 'failed-precondition' || err.message.includes('index')) {
                    console.info('💡 Create a Firestore index for orders collection: chatId (Ascending) + createdAt (Descending)');
                }
            });
    } catch (error) {
        console.error('Failed to set up order watcher:', error);
        if (bar && !pinnedOrderActionsBar) bar.style.display = 'none';
    }
}

// Show create order offer
function showCreateOrderOffer(listingId, sellerId, chatId, listingTitle) {
    const bar = document.getElementById('order-actions-bar');
    if (!bar) return;
    
    pinnedOrderActionsBar = true;
    bar.innerHTML = `
        <div class="order-actions-bar-inner">
            <div class="order-actions-status" style="color:#3498db">
                <i class="fas fa-cart-plus"></i> Create order for "${escapeHtml(listingTitle)}"
            </div>
            <div class="order-actions-inline">
                <button class="order-action-btn btn-confirm" id="create-order-btn">
                    <i class="fas fa-check"></i> Create Order
                </button>
            </div>
        </div>
    `;
    bar.style.display = 'block';
    
    const btn = document.getElementById('create-order-btn');
    if (btn) {
        btn.onclick = async () => {
            pinnedOrderActionsBar = false;
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating...';
            
            try {
                if (window.OrderSystem) {
                    await window.OrderSystem.createOrderInChat(listingId, sellerId, currentUser.uid, chatId);
                    showChatInfo('Order created successfully!');
                } else {
                    throw new Error('Order system not available');
                }
            } catch (err) {
                console.error('Create order error:', err);
                showChatError('Failed to create order: ' + err.message);
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-check"></i> Create Order';
                pinnedOrderActionsBar = true;
            }
        };
    }
}

// Delete chat
async function deleteCurrentChat(chatId) {
    if (!db || !currentUser) return;
    
    if (!confirm('Delete this conversation? This cannot be undone.')) return;
    
    try {
        await db.collection('chats').doc(chatId).update({
            [`archivedBy.${currentUser.uid}`]: true,
            lastMessage: 'Conversation deleted',
            lastMessageTime: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        const item = document.querySelector(`[data-chat-id="${chatId}"]`);
        if (item) item.remove();
        
        if (unsubscribeMessages) {
            unsubscribeMessages();
            unsubscribeMessages = null;
        }
        if (unsubscribeOrder) {
            unsubscribeOrder();
            unsubscribeOrder = null;
        }
        
        pinnedOrderActionsBar = false;
        const container = document.getElementById('messages-container');
        if (container) container.innerHTML = '<p style="text-align:center;color:#7f8c8d;margin-top:2rem;">Select a chat to start messaging</p>';
        
        const bar = document.getElementById('order-actions-bar');
        if (bar) {
            bar.style.display = 'none';
            bar.innerHTML = '';
        }
        
        const deleteBtn = document.getElementById('delete-chat-btn');
        if (deleteBtn) deleteBtn.disabled = true;
        
        const input = document.getElementById('message-input');
        const sendBtn = document.getElementById('send-btn');
        const attachBtn = document.getElementById('attach-image-btn');
        if (input) {
            input.value = '';
            input.disabled = true;
        }
        if (sendBtn) sendBtn.disabled = true;
        if (attachBtn) attachBtn.disabled = true;
        
        const header = document.querySelector('.chat-header h2');
        if (header) header.textContent = 'Chats';
        
        currentChatId = null;
        showChatInfo('Conversation deleted');
    } catch (err) {
        console.error('Delete chat error:', err);
        showChatError('Failed to delete conversation');
    }
}

// Render order actions
function renderOrderActions(orderId, actions, order) {
    if (!actions || actions.length === 0) return '';
    
    const actionButtons = actions.map(action => {
        switch(action) {
            case 'confirm':
                return `<button class="order-action-btn btn-confirm" onclick="confirmOrderInChat('${orderId}')">
                    <i class="fas fa-check"></i> Confirm Order
                </button>`;
            case 'cancel':
                return `<button class="order-action-btn btn-cancel" onclick="cancelOrderInChat('${orderId}')">
                    <i class="fas fa-times"></i> Cancel
                </button>`;
            case 'ship':
            case 'shipped':
                return `<button class="order-action-btn btn-ship" onclick="markAsShippedInChat('${orderId}')">
                    <i class="fas fa-shipping-fast"></i> Mark as Shipped
                </button>`;
            case 'received':
                return `<button class="order-action-btn btn-received" onclick="confirmReceivedInChat('${orderId}')">
                    <i class="fas fa-box-open"></i> Confirm Received
                </button>`;
            case 'rate':
                const alreadyRated = (currentUser.uid === order.buyerId && order.buyerRated) || 
                                   (currentUser.uid === order.sellerId && order.sellerRated);
                if (alreadyRated) {
                    return `<button class="order-action-btn btn-rated" disabled>
                        <i class="fas fa-star"></i> Rated
                    </button>`;
                }
                return `<button class="order-action-btn btn-rate" onclick="openRatingModalInChat('${orderId}')">
                    <i class="fas fa-star"></i> Rate Now
                </button>`;
            default:
                return '';
        }
    }).join('');
    
    return actionButtons ? `<div class="order-actions-inline">${actionButtons}</div>` : '';
}

// Render order update message
function renderOrderUpdateMessage(msg) {
    if (!window.OrderSystem) return '<div>Order update</div>';
    
    const statusInfo = window.OrderSystem.getOrderStatusInfo(msg.status);
    const time = msg.timestamp?.toDate ? msg.timestamp.toDate() : new Date(msg.timestamp);
    const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    return `
        <div class="order-update-message">
            <div class="update-icon" style="color: ${statusInfo.color};">
                <i class="fas ${statusInfo.icon}"></i>
            </div>
            <div class="update-text">
                <strong>Order ${statusInfo.label}</strong>
                <p>${statusInfo.description}</p>
                <span class="update-time">${timeStr}</span>
            </div>
        </div>
    `;
}

// Render order summary
function renderOrderSummaryMessage(msg) {
    const created = msg.createdAt ? new Date(msg.createdAt) : (msg.timestamp?.toDate ? msg.timestamp.toDate() : new Date());
    const completed = msg.completedAt ? new Date(msg.completedAt) : new Date();
    const createdStr = created.toLocaleDateString([], { year: 'numeric', month: 'short', day: '2-digit' });
    const completedStr = completed.toLocaleDateString([], { year: 'numeric', month: 'short', day: '2-digit' });
    const canRate = currentUser && ((currentUser.uid === msg.buyerId) || (currentUser.uid === msg.sellerId));
    const rateBtn = canRate ? `<button class="order-action-btn btn-rate" onclick="openRatingModalInChat('${msg.orderId}')"><i class="fas fa-star"></i> Rate Transaction</button>` : '';
    
    return `
        <div class="order-summary-message" style="background:white;border-radius:12px;padding:16px;box-shadow:0 2px 12px rgba(0,0,0,0.1);max-width:85%;margin:16px auto;">
            <div class="order-card-header">
                <span class="order-label">✅ Order Completed</span>
            </div>
            <div class="order-card-content">
                <img src="${msg.listingImage || 'https://via.placeholder.com/80'}" 
                     alt="${msg.listingTitle || 'Listing'}" 
                     class="order-card-image"
                     onerror="this.src='https://via.placeholder.com/80'">
                <div class="order-card-details">
                    <h4>${msg.listingTitle || 'Listing'}</h4>
                    <p class="order-card-price">₱${formatPriceInChat(msg.price)}</p>
                    <div style="font-size:12px;color:#7f8c8d;margin-top:8px;">
                        <div><strong>Placed:</strong> ${createdStr}</div>
                        <div><strong>Received:</strong> ${completedStr}</div>
                    </div>
                </div>
            </div>
            <div class="order-actions-inline">
                ${rateBtn}
            </div>
        </div>
    `;
}

// Render rating message
function renderRatingMessage(msg) {
    const stars = '⭐'.repeat(msg.rating);
    const time = msg.timestamp?.toDate ? msg.timestamp.toDate() : new Date(msg.timestamp);
    const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    return `
        <div style="display:flex;align-items:center;gap:12px;background:white;padding:12px 16px;border-radius:8px;max-width:500px;margin:16px auto;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
            <div style="font-size:24px;color:#FCD116;">
                <i class="fas fa-star"></i>
            </div>
            <div style="flex:1;">
                <strong style="display:block;margin-bottom:4px;color:#2c3e50;">Rating Submitted</strong>
                <div style="color:#f39c12;font-size:18px;margin:4px 0;">${stars}</div>
                ${msg.review ? `<p style="margin:6px 0 0 0;font-size:13px;color:#7f8c8d;">${escapeHtml(msg.review)}</p>` : ''}
                <span style="display:block;font-size:11px;color:#95a5a6;margin-top:4px;">${timeStr}</span>
            </div>
        </div>
    `;
}

// Order action handlers
window.confirmOrderInChat = async function(orderId) {
    try {
        if (window.OrderSystem) {
            await window.OrderSystem.updateOrderStatus(orderId, 'confirmed', currentUser.uid);
            showChatInfo('Order confirmed successfully!');
        } else {
            throw new Error('Order system not available');
        }
    } catch (error) {
        console.error('Confirm order error:', error);
        showChatError('Failed to confirm order: ' + error.message);
    }
}

window.cancelOrderInChat = async function(orderId) {
    if (!confirm('Are you sure you want to cancel this order?')) return;
    
    try {
        if (window.OrderSystem) {
            await window.OrderSystem.updateOrderStatus(orderId, 'cancelled', currentUser.uid, {
                cancelledBy: currentUser.uid
            });
            showChatInfo('Order cancelled');
            const bar = document.getElementById('order-actions-bar');
            if (bar) {
                bar.style.display = 'none';
                bar.innerHTML = '';
            }
        } else {
            throw new Error('Order system not available');
        }
    } catch (error) {
        console.error('Cancel order error:', error);
        showChatError('Failed to cancel order: ' + error.message);
    }
}

window.markAsShippedInChat = async function(orderId) {
    try {
        if (window.OrderSystem) {
            await window.OrderSystem.updateOrderStatus(orderId, 'to_receive', currentUser.uid);
            showChatInfo('Order marked as shipped!');
        } else {
            throw new Error('Order system not available');
        }
    } catch (error) {
        console.error('Mark shipped error:', error);
        showChatError('Failed to update order: ' + error.message);
    }
}

window.confirmReceivedInChat = async function(orderId) {
    try {
        if (window.OrderSystem) {
            await window.OrderSystem.updateOrderStatus(orderId, 'completed', currentUser.uid);
            showChatInfo('Order completed successfully!');
            const bar = document.getElementById('order-actions-bar');
            if (bar) {
                bar.style.display = 'none';
                bar.innerHTML = '';
            }
        } else {
            throw new Error('Order system not available');
        }
    } catch (error) {
        console.error('Confirm received error:', error);
        showChatError('Failed to confirm receipt: ' + error.message);
    }
}

// Rating modal
window.openRatingModalInChat = function(orderId) {
    const modal = document.createElement('div');
    modal.className = 'chat-rating-modal';
    modal.innerHTML = `
        <div class="chat-rating-content">
            <h3>Rate this transaction</h3>
            <div class="rating-stars-input" id="rating-stars-input">
                <i class="far fa-star" data-rating="1"></i>
                <i class="far fa-star" data-rating="2"></i>
                <i class="far fa-star" data-rating="3"></i>
                <i class="far fa-star" data-rating="4"></i>
                <i class="far fa-star" data-rating="5"></i>
            </div>
            <textarea id="rating-review-input" placeholder="Share your experience (optional)"></textarea>
            <div class="rating-actions">
                <button class="order-action-btn btn-cancel" onclick="this.closest('.chat-rating-modal').remove()">
                    Cancel
                </button>
                <button class="order-action-btn btn-confirm" onclick="submitRatingFromChat('${orderId}', this)">
                    Submit Rating
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    let selectedRating = 0;
    const stars = modal.querySelectorAll('.rating-stars-input i');
    
    stars.forEach(star => {
        star.addEventListener('click', () => {
            selectedRating = parseInt(star.dataset.rating);
            stars.forEach((s, idx) => {
                if (idx < selectedRating) {
                    s.classList.remove('far');
                    s.classList.add('fas');
                } else {
                    s.classList.remove('fas');
                    s.classList.add('far');
                }
            });
        });
        
        star.addEventListener('mouseenter', () => {
            const rating = parseInt(star.dataset.rating);
            stars.forEach((s, idx) => {
                if (idx < rating) {
                    s.style.color = '#f39c12';
                } else {
                    s.style.color = '#ddd';
                }
            });
        });
    });
    
    modal.querySelector('.rating-stars-input').addEventListener('mouseleave', () => {
        stars.forEach((s, idx) => {
            if (idx < selectedRating) {
                s.style.color = '#f39c12';
            } else {
                s.style.color = '#ddd';
            }
        });
    });
    
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
    });
    
    modal.dataset.orderId = orderId;
}

window.submitRatingFromChat = async function(orderId, button) {
    const modal = button.closest('.chat-rating-modal');
    const stars = modal.querySelectorAll('.rating-stars-input .fas');
    const rating = stars.length;
    const review = modal.querySelector('#rating-review-input').value.trim();
    
    if (rating === 0) {
        showChatError('Please select a rating');
        return;
    }
    
    const user = auth?.currentUser || window.currentUser || currentUser;
    if (!user || !user.uid) {
        showChatError('You must be logged in to submit a rating');
        return;
    }
    
    try {
        button.disabled = true;
        button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
        
        if (window.OrderSystem) {
            await window.OrderSystem.rateOrder(orderId, user.uid, rating, review);
            showChatInfo('Rating submitted successfully!');
            modal.remove();
        } else {
            throw new Error('Order system not available');
        }
    } catch (error) {
        console.error('Rating submission error:', error);
        showChatError('Failed to submit rating: ' + error.message);
        button.disabled = false;
        button.innerHTML = 'Submit Rating';
    }
}

// Helper function for formatting price
function formatPriceInChat(price) {
    return new Intl.NumberFormat('en-PH').format(price || 0);
}

// User profile modal
async function openUserProfileModal(userId) {
    document.querySelectorAll('.user-profile-modal').forEach(modal => modal.remove());
    
    const modal = document.createElement('div');
    modal.className = 'user-profile-modal';
    modal.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.6);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10002;
    `;
    modal.innerHTML = `
        <div style="background:white;border-radius:12px;padding:32px;max-width:600px;width:90%;max-height:80vh;overflow-y:auto;">
            <span class="profile-modal-close" style="float:right;cursor:pointer;font-size:28px;color:#95a5a6;line-height:1;">&times;</span>
            <div id="profile-main"></div>
            <div id="profile-reviews" style="margin-top:1.5rem"></div>
        </div>
    `;
    document.body.appendChild(modal);
    
    modal.querySelector('.profile-modal-close').onclick = () => modal.remove();
    modal.onclick = e => { if (e.target === modal) modal.remove(); };
    
    const main = modal.querySelector('#profile-main');
    const reviewsDiv = modal.querySelector('#profile-reviews');
    main.innerHTML = '<div style="padding:2rem;text-align:center"><i class="fas fa-spinner fa-spin"></i> Loading profile...</div>';
    reviewsDiv.innerHTML = '';
    
    let user = null;
        try {
            const userDoc = await db.collection('users').doc(userId).get();
            if (!userDoc.exists) {
                main.innerHTML = '<div>User not found.</div>';
                return;
            }
            user = userDoc.data();
            
            // Load review stats if they're not in the user doc
            if (typeof user.rating === 'undefined' || typeof user.reviewCount === 'undefined') {
                const ratingsSnap = await db.collection('ratings')
                    .where('ratedUserId', '==', userId)
                    .get();
                
                if (!ratingsSnap.empty) {
                    let totalRating = 0;
                    ratingsSnap.forEach(doc => {
                        totalRating += doc.data().rating || 0;
                    });
                    user.rating = totalRating / ratingsSnap.size;
                    user.reviewCount = ratingsSnap.size;
                }
            }        main.innerHTML = `
            <div style="display:flex;gap:1.5rem;align-items:center;">
                <img src="${user.avatar || 'https://via.placeholder.com/100'}" alt="avatar" style="width:90px;height:90px;border-radius:50%;object-fit:cover;">
                <div>
                    <h2 style="margin:0 0 .25em 0">${user.name || 'User'}</h2>
                    <div style="color:#555;margin-bottom:.5em">${user.bio ? escapeHtml(user.bio) : 'No bio'}</div>
                    <div style="margin:.4em 0">${user.rating ? renderProfileStars(user.rating) : '<span>No ratings yet</span>'}</div>
                    <div style="color:#888;font-size:.95em">${user.reviewCount || 0} reviews</div>
                </div>
            </div>
        `;
    } catch (e) {
        main.innerHTML = '<div>Error loading profile.</div>';
        return;
    }
    
    try {
        reviewsDiv.innerHTML = '<div><i class="fas fa-spinner fa-spin"></i> Loading reviews...</div>';
        const snap = await db.collection('ratings')
            .where('ratedUserId', '==', userId)
            .orderBy('createdAt', 'desc')
            .limit(10)
            .get();

        if (snap.empty) {
            reviewsDiv.innerHTML = `
                <div style="text-align:center;padding:2rem;background:#f8f9fa;border-radius:8px;margin-top:1rem;">
                    <i class="fas fa-star" style="color:#ddd;font-size:24px;margin-bottom:8px;"></i>
                    <p style="color:#95a5a6;margin:0;">No reviews yet</p>
                </div>`;
            return;
        }

        let reviewsHtml = `
            <div>
                <h3 style="margin:1.5rem 0 1rem 0;font-size:18px;color:#2c3e50;display:flex;align-items:center;gap:8px;">
                    <i class="fas fa-star" style="color:#f39c12;"></i> Reviews
                </h3>
                <div class="reviews-container">`;

        snap.forEach(doc => {
            const r = doc.data();
            const date = r.createdAt ? new Date(r.createdAt.toDate()).toLocaleDateString() : '';
            
            reviewsHtml += `
                <div class="review-card" style="
                    margin-bottom:1.25em;
                    padding:1em;
                    border-radius:8px;
                    background:white;
                    box-shadow:0 2px 8px rgba(0,0,0,0.05);
                    border:1px solid #eee;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                        <div style="font-size:1.15em;color:#f39c12;">
                            ${renderProfileStars(r.rating)}
                            ${r.raterRole ? 
                                `<span style="color:#555;font-size:.92em;margin-left:.6em">(${escapeHtml(r.raterRole)})</span>` 
                                : ''}
                        </div>
                        <div style="color:#999;font-size:0.85em;">${date}</div>
                    </div>
                    <div style="margin-top:.4em;color:#666;line-height:1.5;background:#f8f9fa;padding:10px;border-radius:6px;">
                        ${r.review ? escapeHtml(r.review) : '<em>No comment provided</em>'}
                    </div>
                </div>`;
        });

        reviewsHtml += '</div></div>';
        reviewsDiv.innerHTML = reviewsHtml;
    } catch (e) {
        console.error('Error loading reviews:', e);
        reviewsDiv.innerHTML = `
            <div style="text-align:center;padding:1rem;color:#e74c3c;background:#fff3f3;border-radius:8px;margin-top:1rem;">
                <i class="fas fa-exclamation-circle"></i>
                <p style="margin:8px 0 0 0;">Unable to load reviews. Please try again later.</p>
            </div>`;
    }
}

function renderProfileStars(rating) {
    let html = '';
    for (let i = 1; i <= 5; i++) {
        html += `<i class="fa${rating >= i ? 's' : 'r'} fa-star" style="color:${rating >= i ? '#f39c12' : '#ccc'}"></i>`;
    }
    return html;
}

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (unsubscribeMessages) unsubscribeMessages();
    if (unsubscribeChats) unsubscribeChats();
    if (unsubscribeOrder) unsubscribeOrder();
    pinnedOrderActionsBar = false;
});

// Export for global use
window.toggleChatModal = toggleChatModal;
window.selectChat = selectChat;