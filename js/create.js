// create.js - Enhanced Firebase + Cloudinary Integration
// Requires: firebase-config.js and cloudinary-config.js loaded first

let currentUser = null;
let selectedFiles = [];
let currentStep = 1;
let formData = {
    title: '',
    category: '',
    condition: '',
    price: '',
    description: '',
    images: []
};

// ===== AUTH CHECK =====
auth.onAuthStateChanged(async (user) => {
    const loadingScreen = document.getElementById('loading-screen');
    const mainContent = document.getElementById('main-content');
    
    if (user) {
        currentUser = user;
        console.log('User authenticated:', user.email);
        
        // Show main content
        loadingScreen.style.display = 'none';
        mainContent.style.display = 'block';
        
        // Load any saved draft
        await loadDraft();
        
    } else {
        // Not logged in - redirect to login
        console.log('No user logged in, redirecting...');
        window.location.href = 'index.html';
    }
});


// ===== UTILITY FUNCTIONS =====
function showMessage(message, type = 'info') {
    const messageContainer = document.getElementById('message-container');
    const messageEl = document.getElementById('message');
    
    messageEl.textContent = message;
    messageEl.className = `message ${type}`;
    messageContainer.style.display = 'block';
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        messageContainer.style.display = 'none';
    }, 5000);
}

function updateProgressStep(step) {
    document.querySelectorAll('.progress-step').forEach((el, index) => {
        el.classList.toggle('active', index + 1 === step);
    });
}

function showStep(step) {
    document.querySelectorAll('.form-step').forEach((el, index) => {
        el.classList.toggle('active', index + 1 === step);
    });
    currentStep = step;
    updateProgressStep(step);
}

function validateStep(step) {
    let isValid = true;
    
    if (step === 1) {
        // Validate basic details
        const title = document.getElementById('title').value.trim();
        const category = document.getElementById('category').value;
        const condition = document.getElementById('condition').value;
        const price = document.getElementById('price').value;
        const description = document.getElementById('description').value.trim();
        
        // Clear previous feedback
        document.querySelectorAll('.input-feedback').forEach(el => el.textContent = '');
        document.querySelectorAll('input, select, textarea').forEach(el => {
            el.classList.remove('error', 'success');
        });
        
        // Validate title
        if (!title) {
            showFieldError('title', 'Title is required');
            isValid = false;
        } else if (title.length < 3) {
            showFieldError('title', 'Title must be at least 3 characters');
            isValid = false;
        } else {
            showFieldSuccess('title');
        }
        
        // Validate category
        if (!category) {
            showFieldError('category', 'Please select a category');
            isValid = false;
        } else {
            showFieldSuccess('category');
        }
        
        // Validate condition
        if (!condition) {
            showFieldError('condition', 'Please select a condition');
            isValid = false;
        } else {
            showFieldSuccess('condition');
        }
        
        // Validate price
        if (!price || parseFloat(price) <= 0) {
            showFieldError('price', 'Please enter a valid price');
            isValid = false;
        } else {
            showFieldSuccess('price');
        }
        
        // Validate description
        if (!description) {
            showFieldError('description', 'Description is required');
            isValid = false;
        } else if (description.length < 10) {
            showFieldError('description', 'Description must be at least 10 characters');
            isValid = false;
        } else {
            showFieldSuccess('description');
        }
    }
    
    return isValid;
}

function showFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    const feedback = document.getElementById(`${fieldId}-feedback`);
    
    field.classList.add('error');
    field.classList.remove('success');
    feedback.textContent = message;
    feedback.className = 'input-feedback error';
}

function showFieldSuccess(fieldId) {
    const field = document.getElementById(fieldId);
    const feedback = document.getElementById(`${fieldId}-feedback`);
    
    field.classList.add('success');
    field.classList.remove('error');
    feedback.textContent = '✓';
    feedback.className = 'input-feedback success';
}

function updateCharacterCount(fieldId, maxLength) {
    const field = document.getElementById(fieldId);
    const counter = document.getElementById(`${fieldId}-count`);
    
    if (field && counter) {
        const count = field.value.length;
        counter.textContent = count;
        
        if (count > maxLength * 0.9) {
            counter.style.color = '#dc3545';
        } else {
            counter.style.color = 'var(--text-light)';
        }
    }
}

function saveFormData() {
    formData = {
        title: document.getElementById('title').value.trim(),
        category: document.getElementById('category').value,
        condition: document.getElementById('condition').value,
        price: document.getElementById('price').value,
        description: document.getElementById('description').value.trim(),
        images: selectedFiles
    };
}

function loadFormData() {
    if (formData.title) document.getElementById('title').value = formData.title;
    if (formData.category) document.getElementById('category').value = formData.category;
    if (formData.condition) document.getElementById('condition').value = formData.condition;
    if (formData.price) document.getElementById('price').value = formData.price;
    if (formData.description) document.getElementById('description').value = formData.description;
    
    // Update character counts
    updateCharacterCount('title', 100);
    updateCharacterCount('description', 1000);
}

// ===== DRAFT FUNCTIONS =====
async function saveDraft() {
    if (!currentUser) return;
    
    try {
        saveFormData();
        const draftData = {
            ...formData,
            images: selectedFiles.length, // Store count only
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        await db.collection('drafts').doc(currentUser.uid).set(draftData);
        showMessage('Draft saved successfully!', 'success');
    } catch (error) {
        console.error('Error saving draft:', error);
        showMessage('Error saving draft. Please try again.', 'error');
    }
}

async function loadDraft() {
    if (!currentUser) return;
    
    try {
        const draftDoc = await db.collection('drafts').doc(currentUser.uid).get();
        if (draftDoc.exists) {
            const draftData = draftDoc.data();
            formData = {
                title: draftData.title || '',
                category: draftData.category || '',
                condition: draftData.condition || '',
                price: draftData.price || '',
                description: draftData.description || '',
                images: []
            };
            loadFormData();
            showMessage('Draft loaded successfully!', 'info');
        }
    } catch (error) {
        console.error('Error loading draft:', error);
    }
}

// ===== IMAGE HANDLING =====
function setupImageUpload() {
    const uploadArea = document.getElementById('image-upload-area');
    const fileInput = document.getElementById('images');
    
    // Click to upload
    uploadArea.addEventListener('click', () => fileInput.click());
    
    // Drag and drop
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });
    
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        const files = Array.from(e.dataTransfer.files);
        handleImageFiles(files);
    });
    
    // File input change
    fileInput.addEventListener('change', (e) => {
        const files = Array.from(e.target.files);
        handleImageFiles(files);
    });
}

function handleImageFiles(files) {
    // Limit to 5 images
    if (files.length > 5) {
        showMessage('Maximum 5 images allowed!', 'error');
        return;
    }
    
    // Check file sizes (5MB max each)
    const oversized = files.filter(f => f.size > 5 * 1024 * 1024);
    if (oversized.length > 0) {
        showMessage('Each image must be under 5MB!', 'error');
        return;
    }
    
    // Check file types
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    const invalidFiles = files.filter(f => !validTypes.includes(f.type));
    if (invalidFiles.length > 0) {
        showMessage('Only JPG, PNG, and WebP images are supported!', 'error');
        return;
    }
    
    selectedFiles = files;
    displayImagePreviews();
}

function displayImagePreviews() {
    const preview = document.getElementById('image-preview');
    preview.innerHTML = '';
    
    selectedFiles.forEach((file, index) => {
        const wrapper = document.createElement('div');
        wrapper.className = 'image-preview-item';
        
        const img = document.createElement('img');
        img.src = URL.createObjectURL(file);
        
        const removeBtn = document.createElement('button');
        removeBtn.className = 'remove-btn';
        removeBtn.innerHTML = '×';
        removeBtn.type = 'button';
        removeBtn.onclick = () => {
            selectedFiles.splice(index, 1);
            wrapper.remove();
            // Update file input
            const dt = new DataTransfer();
            selectedFiles.forEach(f => dt.items.add(f));
            document.getElementById('images').files = dt.files;
        };
        
        wrapper.appendChild(img);
        wrapper.appendChild(removeBtn);
        preview.appendChild(wrapper);
    });
}


// ===== REVIEW FUNCTIONS =====
function updateReview() {
    const title = document.getElementById('title').value.trim();
    const category = document.getElementById('category').value;
    const condition = document.getElementById('condition').value;
    const price = document.getElementById('price').value;
    const description = document.getElementById('description').value.trim();
    
    // Update review display
    document.getElementById('review-title').textContent = title || 'Not specified';
    
    const categoryText = category ? document.querySelector(`#category option[value="${category}"]`).textContent : 'Not specified';
    const conditionText = condition ? document.querySelector(`#condition option[value="${condition}"]`).textContent : 'Not specified';
    document.getElementById('review-category-condition').textContent = `${categoryText} • ${conditionText}`;
    
    document.getElementById('review-price').textContent = price ? `₱${parseFloat(price).toLocaleString()}` : 'Not specified';
    document.getElementById('review-description').textContent = description || 'Not specified';
    
    // Update images review
    const reviewImages = document.getElementById('review-images');
    reviewImages.innerHTML = '';
    
    if (selectedFiles.length === 0) {
        reviewImages.innerHTML = '<p style="color: var(--text-light); font-style: italic;">No images uploaded</p>';
    } else {
        selectedFiles.forEach(file => {
            const img = document.createElement('img');
            img.src = URL.createObjectURL(file);
            reviewImages.appendChild(img);
        });
    }
}

// ===== UPLOAD IMAGES TO CLOUDINARY =====
async function uploadImages() {
    if (selectedFiles.length === 0) {
        return []; // No images to upload
    }
    
    const uploadPromises = selectedFiles.map(async (file) => {
        try {
            // Use the global uploadToCloudinary function
            const imageUrl = await uploadToCloudinary(file);
            return imageUrl;
        } catch (error) {
            console.error('Error uploading image:', error);
            throw error;
        }
    });
    
    try {
        const imageUrls = await Promise.all(uploadPromises);
        return imageUrls;
    } catch (error) {
        console.error('Error uploading images:', error);
        throw error;
    }
}


// ===== FORM SUBMISSION =====
document.getElementById('listing-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (!currentUser) {
        showMessage('You must be logged in to create a listing!', 'error');
        return;
    }
    
    // Validate all steps
    if (!validateStep(1)) {
        showStep(1);
        showMessage('Please fix the errors in step 1', 'error');
        return;
    }
    
    // Get form values
    const title = document.getElementById('title').value.trim();
    const category = document.getElementById('category').value;
    const condition = document.getElementById('condition').value;
    const price = parseFloat(document.getElementById('price').value);
    const description = document.getElementById('description').value.trim();
    
    // Show loading state
    const submitBtn = document.getElementById('submit-btn');
    const originalBtnText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating listing...';
    
    try {
        // Get user info from Firestore
        const userDoc = await db.collection('users').doc(currentUser.uid).get();
        const userData = userDoc.exists ? userDoc.data() : {};
        
        // Upload images to Cloudinary if any
        let imageUrls = [];
        if (selectedFiles.length > 0) {
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Uploading images...';
            imageUrls = await uploadImages();
            console.log('Images uploaded to Cloudinary:', imageUrls);
        }
        
        // Create listing object
        const listing = {
            title: title,
            category: category,
            condition: condition,
            price: price,
            description: description,
            imageUrl: imageUrls[0] || '', // First image as main
            imageUrls: imageUrls, // All images
            sellerId: currentUser.uid,
            sellerName: userData.name || currentUser.displayName || currentUser.email.split('@')[0],
            sellerEmail: currentUser.email,
            status: 'available',
            views: 0,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        // Save to Firestore
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving listing...';
        const listingRef = await db.collection('listings').add(listing);
        
        // Clear draft
        await db.collection('drafts').doc(currentUser.uid).delete();
        
        console.log('Listing created successfully!', listingRef.id);
        
        // Success feedback
        showMessage(`Listing "${title}" posted successfully! 🎉`, 'success');
        
        // Redirect to dashboard after a short delay
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 2000);
        
    } catch (error) {
        console.error('Error creating listing:', error);
        showMessage('Error creating listing: ' + error.message, 'error');
        
        // Reset button
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnText;
    }
});


// ===== EVENT LISTENERS =====
document.addEventListener('DOMContentLoaded', () => {
    // Setup image upload
    setupImageUpload();
    
    // Character count updates
    document.getElementById('title')?.addEventListener('input', () => {
        updateCharacterCount('title', 100);
    });
    
    document.getElementById('description')?.addEventListener('input', () => {
        updateCharacterCount('description', 1000);
    });
    
    // Form navigation
    document.getElementById('next-step-btn')?.addEventListener('click', () => {
        if (validateStep(1)) {
            saveFormData();
            showStep(2);
        }
    });
    
    document.getElementById('next-step-2-btn')?.addEventListener('click', () => {
        updateReview();
        showStep(3);
    });
    
    document.getElementById('prev-step-btn')?.addEventListener('click', () => {
        showStep(1);
    });
    
    document.getElementById('prev-step-2-btn')?.addEventListener('click', () => {
        showStep(2);
    });
    
    // Save draft
    document.getElementById('save-draft-btn')?.addEventListener('click', () => {
        saveDraft();
    });
    
    // Auto-save draft every 30 seconds
    setInterval(() => {
        if (currentUser && currentStep === 1) {
            saveFormData();
            saveDraft();
        }
    }, 30000);
});

// ===== NAVIGATION HANDLERS =====
document.getElementById('notifications')?.addEventListener('click', () => {
    showMessage('No new notifications. (Feature coming soon!)', 'info');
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
            showMessage('Error logging out. Please try again.', 'error');
        }
    }
});

// ===== SEARCH (STUB) =====
document.getElementById('search-input')?.addEventListener('input', (e) => {
    console.log('Searching drafts:', e.target.value);
    // Could implement draft saving/searching later
});