//  Cloudinary Configuration

const CLOUDINARY_CONFIG = {
    cloudName: 'dimkxwon7',  
    uploadPreset: 'unithrift_listings'   
};

// Upload function for images
async function uploadToCloudinary(file) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_CONFIG.uploadPreset);
    formData.append('folder', 'listings'); // Optional: organize in folder
    
    try {
        const response = await fetch(
            `https://api.cloudinary.com/v1_1/${CLOUDINARY_CONFIG.cloudName}/image/upload`,
            {
                method: 'POST',
                body: formData
            }
        );
        
        if (!response.ok) {
            throw new Error('Upload failed');
        }
        
        const data = await response.json();
        return data.secure_url; // Returns the image URL
        
    } catch (error) {
        console.error('Cloudinary upload error:', error);
        throw error;
    }
}

// Export for use in other files
window.uploadToCloudinary = uploadToCloudinary;
window.CLOUDINARY_CONFIG = CLOUDINARY_CONFIG;