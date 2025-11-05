const firebaseConfig = {
  apiKey: "AIzaSyCjD7OtEqbUL6UHfChDCM4QmTh6futJq50",
  authDomain: "unithrift-273a7.firebaseapp.com",
  projectId: "unithrift-273a7",
  storageBucket: "unithrift-273a7.firebasestorage.app",
  messagingSenderId: "622015921789",
  appId: "1:622015921789:web:4e8420cf045d8e9ad9fb14"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Export services for easy access
const auth = firebase.auth();
const db = firebase.firestore();

// Optional: Check auth state globally
auth.onAuthStateChanged((user) => {
    if (user) {
        console.log('User logged in:', user.email);
        // Store user info globally if needed
        window.currentUser = user;
    } else {
        console.log('No user logged in');
        window.currentUser = null;
    }
});