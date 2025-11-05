// ===== CREATE ORDER FROM CHAT =====
async function createOrderInChat(listingId, sellerId, buyerId, chatId) {
    try {
        console.log('Creating order with params:', { listingId, sellerId, buyerId, chatId });
        
        // Validate inputs
        if (!listingId || !sellerId || !buyerId || !chatId) {
            throw new Error('Missing required parameters for order creation');
        }
        
        // Check if user is authenticated
        if (!auth?.currentUser) {
            throw new Error('You must be logged in to create an order');
        }
        
        // Verify buyer is the current user
        if (auth.currentUser.uid !== buyerId) {
            throw new Error('You can only create orders for yourself');
        }
        
        // First check for an existing open order for this chat + listing
        try {
            const existingSnap = await db.collection('orders')
                .where('chatId', '==', chatId)
                .where('listingId', '==', listingId)
                .get();
                
            if (!existingSnap.empty) {
                const open = existingSnap.docs.map(d => ({ id: d.id, ...d.data() }))
                    .find(o => o.status !== 'cancelled' && o.status !== 'completed');
                if (open) {
                    console.log('Reusing existing open order:', open.id);
                    return open.id; // Reuse; do not create duplicate
                }
            }
        } catch (queryError) {
            console.warn('Could not check for existing orders:', queryError);
            // Continue with order creation
        }
        
        // Get listing details
        const listingDoc = await db.collection('listings').doc(listingId).get();
        if (!listingDoc.exists) {
            throw new Error('Listing not found or has been deleted');
        }
        
        const listing = listingDoc.data();
        
        // Verify seller ID matches
        if (listing.sellerId !== sellerId) {
            throw new Error('Seller ID mismatch');
        }
        
        // Prevent self-purchase
        if (sellerId === buyerId) {
            throw new Error('You cannot create an order for your own listing');
        }
        
        // Get buyer details
        const buyerDoc = await db.collection('users').doc(buyerId).get();
        const buyerData = buyerDoc.exists ? buyerDoc.data() : {};
        
        // Get current user info as fallback
        const currentUserName = buyerData.name || 
                               auth.currentUser.displayName || 
                               auth.currentUser.email?.split('@')[0] || 
                               'Buyer';
        
        // Create order
        const orderData = {
            listingId: listingId,
            listingTitle: listing.title || 'Untitled',
            listingImage: listing.imageUrl || listing.imageUrls?.[0] || '',
            price: listing.price || 0,
            
            sellerId: sellerId,
            sellerName: listing.sellerName || 'Seller',
            sellerEmail: listing.sellerEmail || '',
            
            buyerId: buyerId,
            buyerName: currentUserName,
            buyerEmail: auth.currentUser.email || '',
            
            chatId: chatId, // Link to chat
            
            status: 'pending', // pending, confirmed, to_ship, to_receive, completed, cancelled
            
            // Timestamps
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
            
            // Additional info
            meetupLocation: '',
            deliveryMethod: 'meetup', // meetup or delivery
            notes: '',
            
            // Rating flags
            buyerRated: false,
            sellerRated: false
        };
        
        console.log('Attempting to create order with data:', orderData);
        
        // Create new order document
        let orderRef;
        try {
            orderRef = await db.collection('orders').add(orderData);
            console.log('Order created successfully:', orderRef.id);
        } catch (createError) {
            console.error('Failed to create order document:', createError);
            
            // Provide user-friendly error message
            if (createError.code === 'permission-denied') {
                throw new Error('Permission denied: Your Firestore security rules do not allow order creation. Please check your Firebase console.');
            }
            throw new Error('Failed to create order: ' + (createError.message || 'Unknown error'));
        }
        
        // Send system message to chat about order
        try {
            await db.collection('chats').doc(chatId).collection('messages').add({
                type: 'order',
                orderId: orderRef.id,
                orderData: orderData,
                senderId: 'system',
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            });
            console.log('Order message sent to chat');
        } catch (messageError) {
            console.error('Failed to send order message:', messageError);
            // Don't fail the whole operation, order was created successfully
        }
        
        // Update chat last message
        try {
            await db.collection('chats').doc(chatId).update({
                lastMessage: '🛒 Order placed',
                lastMessageTime: firebase.firestore.FieldValue.serverTimestamp()
            });
        } catch (updateError) {
            console.warn('Failed to update chat last message:', updateError);
            // Not critical; keep order created
        }
        
        console.log('Order creation completed:', orderRef.id);
        return orderRef.id;
        
    } catch (error) {
        console.error('Error in createOrderInChat:', error);
        // Re-throw with more context
        throw new Error(error.message || 'Failed to create order');
    }
}

// ===== UPDATE ORDER STATUS =====
async function updateOrderStatus(orderId, newStatus, userId, additionalData = {}) {
    try {
        console.log('Updating order status:', { orderId, newStatus, userId });
        
        // Validate inputs
        if (!orderId || !newStatus || !userId) {
            throw new Error('Missing required parameters');
        }
        
        // Check authentication
        if (!auth?.currentUser || auth.currentUser.uid !== userId) {
            throw new Error('You must be logged in to update orders');
        }
        
        const orderDoc = await db.collection('orders').doc(orderId).get();
        if (!orderDoc.exists) {
            throw new Error('Order not found');
        }
        
        const order = orderDoc.data();
        
        // Verify user has permission to update this order
        if (order.buyerId !== userId && order.sellerId !== userId) {
            throw new Error('You do not have permission to update this order');
        }
        
        const updateData = {
            status: newStatus,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
            ...additionalData
        };
        
        // Add completion timestamp if order is completed
        if (newStatus === 'completed') {
            updateData.completedAt = firebase.firestore.FieldValue.serverTimestamp();
        }
        
        try {
            await db.collection('orders').doc(orderId).update(updateData);
            console.log('Order status updated successfully');
        } catch (updateError) {
            console.error('Failed to update order:', updateError);
            if (updateError.code === 'permission-denied') {
                throw new Error('Permission denied: Cannot update order status. Check Firestore rules.');
            }
            throw new Error('Failed to update order: ' + (updateError.message || 'Unknown error'));
        }
        
        // Send status update message to chat
        if (order.chatId) {
            try {
                await db.collection('chats').doc(order.chatId).collection('messages').add({
                    type: 'order_update',
                    orderId: orderId,
                    status: newStatus,
                    updatedBy: userId,
                    senderId: 'system',
                    timestamp: firebase.firestore.FieldValue.serverTimestamp()
                });

                // Update chat last message for better visibility
                const statusInfo = getOrderStatusInfo(newStatus);
                await db.collection('chats').doc(order.chatId).update({
                    lastMessage: `Order ${statusInfo.label}`,
                    lastMessageTime: firebase.firestore.FieldValue.serverTimestamp()
                });

                // When order is completed, also push a detailed summary card
                if (newStatus === 'completed') {
                    const createdAt = order.createdAt?.toMillis ? order.createdAt.toMillis() : Date.now();
                    const completedAt = Date.now();
                    await db.collection('chats').doc(order.chatId).collection('messages').add({
                        type: 'order_summary',
                        senderId: 'system',
                        orderId: orderId,
                        listingTitle: order.listingTitle,
                        listingImage: order.listingImage || '',
                        price: order.price,
                        buyerId: order.buyerId,
                        sellerId: order.sellerId,
                        createdAt: createdAt,
                        completedAt: completedAt,
                        timestamp: firebase.firestore.FieldValue.serverTimestamp()
                    });
                }
            } catch (chatError) {
                console.warn('Failed to send update to chat:', chatError);
                // Don't fail the whole operation
            }
        }
        
        console.log('Order status update completed:', orderId, newStatus);
        return true;
        
    } catch (error) {
        console.error('Error in updateOrderStatus:', error);
        throw error;
    }
}

// ===== RATE ORDER =====
async function rateOrder(orderId, userId, rating, review = '') {
    try {
        console.log('Rating order:', { orderId, userId, rating });
        
        // Validate inputs
        if (!orderId || !userId || !rating) {
            throw new Error('Missing required parameters');
        }
        
        if (rating < 1 || rating > 5) {
            throw new Error('Rating must be between 1 and 5');
        }
        
        // Check if user is authenticated
        if (!auth?.currentUser || auth.currentUser.uid !== userId) {
            throw new Error('You must be logged in to rate orders');
        }
        
        const orderDoc = await db.collection('orders').doc(orderId).get();
        if (!orderDoc.exists) {
            throw new Error('Order not found');
        }
        
        const order = orderDoc.data();
        
        // Check if order is completed
        if (order.status !== 'completed') {
            throw new Error('You can only rate completed orders');
        }
        
        // Determine if user is buyer or seller
        const isBuyer = order.buyerId === userId;
        const isSeller = order.sellerId === userId;
        
        if (!isBuyer && !isSeller) {
            throw new Error('You are not authorized to rate this order');
        }
        
        // Check if already rated
        if ((isBuyer && order.buyerRated) || (isSeller && order.sellerRated)) {
            throw new Error('You have already rated this order');
        }
        
        // Create rating document
        const ratingData = {
            orderId: orderId,
            listingId: order.listingId,
            listingTitle: order.listingTitle,
            
            raterId: userId,
            raterEmail: isBuyer ? order.buyerEmail : order.sellerEmail,
            raterRole: isBuyer ? 'buyer' : 'seller',
            
            ratedUserId: isBuyer ? order.sellerId : order.buyerId,
            ratedUserEmail: isBuyer ? order.sellerEmail : order.buyerEmail,
            
            rating: rating, // 1-5
            review: review,
            
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        console.log('Creating rating:', ratingData);
        
        // Save rating
        try {
            await db.collection('ratings').add(ratingData);
            console.log('Rating saved successfully');
        } catch (ratingError) {
            console.error('Error saving rating:', ratingError);
            if (ratingError.code === 'permission-denied') {
                throw new Error('Permission denied: Cannot submit ratings. Check Firestore rules.');
            }
            throw new Error('Failed to save rating: ' + (ratingError.message || 'Unknown error'));
        }
        
        // Update order with rating info
        try {
            const updateField = isBuyer ? 'buyerRated' : 'sellerRated';
            await db.collection('orders').doc(orderId).update({
                [updateField]: true,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            console.log('Order updated with rating flag');
        } catch (updateError) {
            console.warn('Failed to update order rating flag:', updateError);
            // Rating was saved, so this is not critical
        }
        
        // Send rating message to chat
        if (order.chatId) {
            try {
                await db.collection('chats').doc(order.chatId).collection('messages').add({
                    type: 'rating',
                    orderId: orderId,
                    rating: rating,
                    review: review,
                    ratedBy: userId,
                    senderId: 'system',
                    timestamp: firebase.firestore.FieldValue.serverTimestamp()
                });
            } catch (messageError) {
                console.warn('Failed to send rating message to chat:', messageError);
                // Not critical
            }
        }
        
        // Update rated user's average rating
        try {
            const ratedUserId = isBuyer ? order.sellerId : order.buyerId;
            await updateUserRating(ratedUserId);
        } catch (avgError) {
            console.warn('Failed to update user average rating:', avgError);
            // Not critical
        }
        
        console.log('Rating submission completed');
        return true;
        
    } catch (error) {
        console.error('Error in rateOrder:', error);
        throw error;
    }
}

// ===== UPDATE USER AVERAGE RATING =====
async function updateUserRating(userId) {
    try {
        const ratingsSnap = await db.collection('ratings')
            .where('ratedUserId', '==', userId)
            .get();
        
        if (ratingsSnap.empty) {
            return;
        }
        
        let totalRating = 0;
        let count = 0;
        
        ratingsSnap.forEach(doc => {
            const data = doc.data();
            totalRating += data.rating || 0;
            count++;
        });
        
        const averageRating = count > 0 ? totalRating / count : 0;
        
        await db.collection('users').doc(userId).update({
            rating: averageRating,
            reviewCount: count
        });
        
        console.log('Updated user rating:', userId, averageRating, count);
    } catch (error) {
        console.error('Error updating user rating:', error);
        // Don't throw, this is a background update
    }
}

// ===== GET ORDER STATUS DISPLAY INFO =====
function getOrderStatusInfo(status) {
    const statusMap = {
        'pending': {
            label: 'To Pay',
            color: '#f39c12',
            icon: 'fa-clock',
            description: 'Waiting for seller confirmation',
            buyerActions: ['cancel', 'received'],
            sellerActions: ['confirm', 'cancel']
        },
        'confirmed': {
            label: 'To Ship',
            color: '#3498db',
            icon: 'fa-box',
            description: 'Seller confirmed - preparing item',
            buyerActions: ['cancel'],
            sellerActions: ['ship', 'cancel']
        },
        'to_ship': {
            label: 'To Ship',
            color: '#9b59b6',
            icon: 'fa-shipping-fast',
            description: 'Ready to ship',
            buyerActions: [],
            sellerActions: ['shipped']
        },
        'to_receive': {
            label: 'To Receive',
            color: '#e67e22',
            icon: 'fa-truck',
            description: 'Item is on the way',
            buyerActions: ['received'],
            sellerActions: []
        },
        'completed': {
            label: 'Completed',
            color: '#27ae60',
            icon: 'fa-check-circle',
            description: 'Order completed',
            buyerActions: ['rate'],
            sellerActions: ['rate']
        },
        'cancelled': {
            label: 'Cancelled',
            color: '#e74c3c',
            icon: 'fa-times-circle',
            description: 'Order was cancelled',
            buyerActions: [],
            sellerActions: []
        }
    };
    
    return statusMap[status] || statusMap['pending'];
}

// Export functions
window.OrderSystem = {
    createOrderInChat,
    updateOrderStatus,
    rateOrder,
    getOrderStatusInfo
};