# Firebase Database Structure for UniThrift

## Collections

### users
```javascript
{
  uid: "user_id_from_auth",
  name: "User Name",
  email: "user@university.edu",
  bio: "User bio text",
  avatar: "https://cloudinary.com/image_url",
  rating: 4.5,
  reviewCount: 12,
  salesCount: 8,
  purchaseCount: 4,
  createdAt: timestamp,
  updatedAt: timestamp
}
```

### listings
```javascript
{
  id: "listing_id",
  sellerId: "user_id_from_auth",
  sellerName: "Seller Name",
  sellerEmail: "seller@university.edu",
  title: "Product Title",
  description: "Product description",
  price: 450.00,
  imageUrl: "https://cloudinary.com/image_url",
  imageUrls: ["https://cloudinary.com/image1", "https://cloudinary.com/image2"],
  status: "available" | "pending" | "sold",
  category: "textbooks" | "uniforms" | "electronics" | "clothing" | "accessories" | "other",
  condition: "excellent" | "good" | "fair" | "poor",
  views: 7,
  createdAt: timestamp,
  updatedAt: timestamp
}
```

### orders
```javascript
{
  id: "order_id",
  listingId: "listing_id",
  buyerId: "buyer_user_id",
  sellerId: "seller_user_id",
  title: "Product Title",
  price: 450.00,
  imageUrl: "https://cloudinary.com/image_url",
  status: "Pending" | "Sold" | "Received" | "Cancelled",
  sellerName: "Seller Name",
  buyerName: "Buyer Name",
  sellerRating: 4.5,
  createdAt: timestamp,
  updatedAt: timestamp,
  soldAt: timestamp, // when marked as sold
  receivedAt: timestamp, // when marked as received
  cancelledAt: timestamp // when cancelled
}
```

### reviews
```javascript
{
  id: "review_id",
  reviewerId: "user_id_who_wrote_review",
  revieweeId: "user_id_being_reviewed",
  listingId: "listing_id",
  orderId: "order_id",
  rating: 5,
  comment: "Review text",
  type: "buyer" | "seller",
  createdAt: timestamp
}
```

## Security Rules (Firestore)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // ===== Users =====
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // ===== Listings =====
    match /listings/{listingId} {
      allow read: if request.auth != null;
      
      allow create: if request.auth != null
        && request.resource.data.sellerId == request.auth.uid
        && request.resource.data.title is string
        && request.resource.data.price is number
        && request.resource.data.price > 0;
      
      // Seller can update, others can only increment views by +1
      allow update: if request.auth != null && (
        (request.auth.uid == resource.data.sellerId
          && !(request.resource.data.sellerId != resource.data.sellerId))
        ||
        (request.resource.data.diff(resource.data).affectedKeys().hasOnly(['views'])
          && request.resource.data.views == resource.data.views + 1)
      );
      
      allow delete: if request.auth != null && request.auth.uid == resource.data.sellerId;
    }
    
    // ===== Drafts =====
    match /drafts/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // ===== Orders =====
    match /orders/{orderId} {
      // Buyer creates the order
      allow create: if request.auth != null
        && request.resource.data.buyerId == request.auth.uid
        && request.resource.data.keys().hasAll(['buyerId','sellerId','chatId','listingId','price','status','createdAt','updatedAt'])
        && request.resource.data.price is number && request.resource.data.price > 0
        && request.resource.data.status in ['pending','confirmed','to_ship','to_receive','completed','cancelled'];
      
      // Buyer or seller can read
      allow read: if request.auth != null
        && (resource.data.buyerId == request.auth.uid || resource.data.sellerId == request.auth.uid);
      
      // Only buyer/seller can update with valid transition; immutable fields enforced
      allow update: if request.auth != null
        && (resource.data.buyerId == request.auth.uid || resource.data.sellerId == request.auth.uid)
        && request.resource.data.diff(resource.data).unchangedKeys().hasAll(['buyerId','sellerId','chatId','listingId','price'])
        && validTransition(resource.data.status, request.resource.data.status);
      
      // No deletes from client
      allow delete: if false;
    }
    
    // ===== Ratings =====
    match /ratings/{ratingId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null
        && request.auth.uid == request.resource.data.raterId
        && request.resource.data.rating is number
        && request.resource.data.rating >= 1 && request.resource.data.rating <= 5
        && request.resource.data.keys().hasAll(['orderId','listingId','listingTitle','raterId','raterRole','ratedUserId','rating','createdAt']);
      allow update, delete: if request.auth != null && request.auth.uid == resource.data.raterId;
    }
    
    // ===== Chats =====
    match /chats/{chatId} {
      // Only participants can read/update
      allow read, update: if request.auth != null
        && request.auth.uid in resource.data.participants;
      
      // Create must include both participants and include the creator
      allow create: if request.auth != null
        && request.resource.data.participants is list
        && request.resource.data.participants.size() == 2
        && request.auth.uid in request.resource.data.participants;
      
      // Messages subcollection
      match /messages/{messageId} {
        // Participants can read
        allow read: if request.auth != null
          && request.auth.uid in get(/databases/$(database)/documents/chats/$(chatId)).data.participants;
        
        // Accept serverTimestamp by checking presence, not type
        allow create: if request.auth != null
          && request.auth.uid in get(/databases/$(database)/documents/chats/$(chatId)).data.participants
          && request.resource.data.keys().hasAll(['senderId','timestamp'])
          && (
            request.resource.data.senderId == request.auth.uid ||
            request.resource.data.senderId == 'system'
          );
        
        // Immutable
        allow update, delete: if false;
      }
    }
    
    // ===== Suggestions =====
    match /suggestions/{suggestionId} {
      allow create: if request.auth != null
        && request.resource.data.name is string
        && request.resource.data.email is string
        && request.resource.data.suggestion is string
        && request.resource.data.createdAt is timestamp;
      allow read, update, delete: if false;
    }
    
    // ---- Helpers ----
    function validTransition(from, to) {
      return (from == to) ||
             (from == 'pending'   && to in ['confirmed','cancelled']) ||
             (from == 'confirmed' && to in ['to_ship','cancelled']) ||
             (from == 'to_ship'   && to == 'to_receive') ||
             (from == 'to_receive'&& to == 'completed') ||
             (from == 'completed' && to == 'completed') ||
             (from == 'cancelled' && to == 'cancelled');
    }
  }
}
```

## Features Implemented

### Profile Management
- ✅ Edit profile (name, email, bio, password)
- ✅ Upload profile picture via Cloudinary
- ✅ View user statistics (ratings, sales, purchases)
- ✅ Logout functionality

### Listings Management
- ✅ View user's listings
- ✅ Edit listing details
- ✅ Remove listings
- ✅ Search/filter listings

### Orders Management
- ✅ View user's orders (as buyer and seller)
- ✅ Mark orders as received (buyer)
- ✅ Cancel orders (buyer)
- ✅ Mark orders as sold (seller)
- ✅ View order status and counterparty info

### Authentication
- ✅ Firebase Auth integration
- ✅ Automatic redirect to login if not authenticated
- ✅ User session management

### UI/UX
- ✅ Responsive design
- ✅ Toast notifications
- ✅ Modal dialogs for editing
- ✅ Loading states and error handling
