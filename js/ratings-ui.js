// Helper function to render user ratings consistently across the app
window.renderUserRating = function(rating, reviewCount) {
    if (!rating) return '';
    return `
        <div class="user-rating-display">
            ${'⭐'.repeat(Math.round(rating))}
            <span class="review-count">(${reviewCount} ${reviewCount === 1 ? 'review' : 'reviews'})</span>
        </div>
    `;
};

// Add styles for rating displays
const ratingStyles = document.createElement('style');
ratingStyles.textContent = `
    .user-rating-display {
        margin: 2px 0;
        font-size: 12px;
        color: #f39c12;
        display: flex;
        align-items: center;
        gap: 4px;
    }
    
    .user-rating-display .review-count {
        color: #666;
        margin-left: 4px;
    }
    
    .chat-item .user-rating-display {
        margin-bottom: 4px;
    }
`;
document.head.appendChild(ratingStyles);