

// ===== LOGIN HANDLER =====
document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const submitBtn = e.target.querySelector('.submit-btn');
    
    // Validate university email
    if (!email.includes('@universityofbohol.edu.ph')) {
        alert('Please use your University of Bohol email!');
        return;
    }
    
    // Show loading state
    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in...';
    
    try {
        // Sign in with Firebase Auth
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        window.location.href = 'dashboard.html';
        
    } catch (error) {
        console.error('Login error:', error);
        
        // User-friendly error messages
        let errorMessage = 'Login failed. Please try again.';
        
        switch (error.code) {
            case 'auth/user-not-found':
                errorMessage = 'No account found with this email. Sign up first!';
                break;
            case 'auth/wrong-password':
                errorMessage = 'Incorrect password. Try again!';
                break;
            case 'auth/invalid-email':
                errorMessage = 'Invalid email format!';
                break;
            case 'auth/user-disabled':
                errorMessage = 'This account has been disabled.';
                break;
            case 'auth/too-many-requests':
                errorMessage = 'Too many attempts. Try again later.';
                break;
        }
        
        alert(errorMessage);
        
    } finally {
        // Reset button
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In';
    }
});


// ===== SIGNUP HANDLER =====
document.getElementById('signup-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirm-password').value;
    const submitBtn = e.target.querySelector('.submit-btn');
    
    // Validation
    if (!name || !email || !password || !confirmPassword) {
        alert('Fill all fields, champ—we need the full deets!');
        return;
    }
    
    if (password !== confirmPassword) {
        alert('Passwords don\'t match—double-check and try again!');
        return;
    }
    
    if (!email.includes('@universityofbohol.edu.ph')) {
        alert('Uni email only—keep it campus-fresh!');
        return;
    }
    
    if (password.length < 6) {
        alert('Password too short—make it 6+ chars for security!');
        return;
    }
    
    // Show loading state
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account...';
    
    try {
        // Create user with Firebase Auth
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        // Update display name
        await user.updateProfile({
            displayName: name
        });
        
        // Store additional user info in Firestore
        await db.collection('users').doc(user.uid).set({
            name: name,
            email: email,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            university: 'University of Bohol'
        });
        
        console.log('Signup successful:', user.email);
        alert(`Welcome aboard, ${name}! Redirecting to dashboard...`);
        window.location.href = 'dashboard.html';
        
    } catch (error) {
        console.error('Signup error:', error);
        
        // User-friendly error messages
        let errorMessage = 'Signup failed. Please try again.';
        
        switch (error.code) {
            case 'auth/email-already-in-use':
                errorMessage = 'This email is already registered. Try logging in!';
                break;
            case 'auth/invalid-email':
                errorMessage = 'Invalid email format!';
                break;
            case 'auth/weak-password':
                errorMessage = 'Password is too weak. Use at least 6 characters!';
                break;
            case 'auth/operation-not-allowed':
                errorMessage = 'Email/password signup is not enabled. Contact support.';
                break;
        }
        
        alert(errorMessage);
        
    } finally {
        // Reset button
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Account';
    }
});


// ===== GOOGLE OAUTH (OPTIONAL - for future) =====
document.querySelectorAll('.oauth-btn')?.forEach(btn => {
    btn.addEventListener('click', async () => {
        try {
            const provider = new firebase.auth.GoogleAuthProvider();
            const result = await auth.signInWithPopup(provider);
            
            // Store user in Firestore if new
            const userDoc = await db.collection('users').doc(result.user.uid).get();
            if (!userDoc.exists) {
                await db.collection('users').doc(result.user.uid).set({
                    name: result.user.displayName,
                    email: result.user.email,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    university: 'University of Bohol'
                });
            }
            
            alert('Google sign-in successful!');
            window.location.href = 'dashboard.html';
            
        } catch (error) {
            console.error('Google sign-in error:', error);
            alert('Google sign-in failed. Try again!');
        }
    });
});