// Chat Rating Manager
window.ChatRatingManager = {
    integrateRatingIntoChat: function(chatId, chat) {
        if (!chatId || !chat) return;
        
        const item = document.querySelector(`[data-chat-id="${chatId}"]`);
        if (item) {
            const content = item.querySelector('.chat-item-content');
            if (content) {
                const ratingDisplay = content.querySelector('.user-rating-display');
                if (!ratingDisplay && chat.rating) {
                    const header = content.querySelector('.chat-item-header');
                    const message = content.querySelector('.chat-item-message');
                    if (header && message) {
                        const ratingEl = document.createElement('div');
                        ratingEl.className = 'user-rating-display';
                        ratingEl.style.margin = '2px 0';
                        ratingEl.style.fontSize = '12px';
                        ratingEl.innerHTML = `
                            <div style="color: #f39c12;">
                                ${'⭐'.repeat(Math.round(parseFloat(chat.rating)))}
                                <span style="color: #666; margin-left: 4px;">(${chat.reviewCount || 0} reviews)</span>
                            </div>
                        `;
                        header.parentNode.insertBefore(ratingEl, message);
                    }
                }
            }
        }
    }
};

// Modify the selectChat function to integrate ratings
const originalSelectChat = window.selectChat;
window.selectChat = function(chatId, chatName, avatar) {
    // Call the original selectChat function
    if (originalSelectChat) {
        originalSelectChat.call(this, chatId, chatName, avatar);
    }
    
    // Add rating integration
    if (window.ChatRatingManager) {
        const chatItem = document.querySelector(`[data-chat-id="${chatId}"]`);
        if (chatItem) {
            const chatData = {
                rating: chatItem.dataset.rating,
                reviewCount: chatItem.dataset.reviewCount || 0
            };
            ChatRatingManager.integrateRatingIntoChat(chatId, chatData);
        }
    }
};