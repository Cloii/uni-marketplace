# uni-marketplace

**Live Site:** [ubthrifty.vercel.app](https://ubthrifty.vercel.app)

---

## Overview

UniThrift is a campus marketplace for second-hand essentials, enabling students to buy, sell, and swap books, uniforms, gadgets, and more. The project aims to reduce waste, lower costs, and foster a community of thrifters. Expected outcomes include increased user engagement, cost savings for students, and a reduction in campus waste.

---

## Features

- **User Authentication** — Login, signup, and password reset functionalities.
- **Dashboard** — Personalized feed of listings, notifications, and user profile.
- **Listing Management** — Create, edit, and delete listings.
- **Product Details** — View detailed information about individual listings.
- **Reviews and Ratings** — Submit and view reviews for sellers.
- **Contact and Support** — Submit suggestions and contact support.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Programming Language | JavaScript |
| Frameworks and Libraries | Firebase, Font Awesome, Google Fonts, Cloudinary |
| System Requirements | Modern web browser, stable internet connection |

---

## Getting Started

### Prerequisites

- Node.js v14 or later
- npm v6 or later

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/uni-marketplace.git

# Navigate to the project directory
cd uni-marketplace

# Install dependencies
npm install

# Start the development server
npm start
```

### Alternative Installation Methods

- **Docker** — Containerize the application using Docker.
- **Package Managers** — Use npm or yarn to install dependencies.

---

## Usage

### Basic Usage

```javascript
// Example: Authenticate a user
const auth = firebase.auth();
auth.signInWithEmailAndPassword(email, password)
    .then(userCredential => {
        console.log('User signed in:', userCredential.user);
    })
    .catch(error => {
        console.error('Error signing in:', error);
    });
```

### Advanced Usage

- **Customize the Dashboard** — Modify `dashboard.html` and `dashboard.css` to change the layout and styling.
- **Add New Listings** — Use `create-listing.html` and `create.js` to create new listings.
- **Submit Reviews** — Use `product-detail.html` and `ratings-ui.js` to submit and view reviews.

---

## Project Structure

```
uni-marketplace/
├── assets/
│   └── images/
│       └── logo.png
├── css/
│   ├── about.css
│   ├── auth.css
│   ├── chat.css
│   ├── contact.css
│   ├── create.css
│   ├── dashboard.css
│   ├── global.css
│   ├── product.css
│   └── profile.css
├── js/
│   ├── about.js
│   ├── auth.js
│   ├── chat.js
│   ├── chat-rating-integration.js
│   ├── cloudinary-config.js
│   ├── contact.js
│   ├── create.js
│   ├── dashboard.js
│   ├── firebase-config.js
│   ├── global.js
│   ├── notifications-reviews.js
│   ├── order-system.js
│   ├── product.js
│   ├── profile.js
│   └── ratings-ui.js
├── index.html
├── about.html
├── contact.html
├── create-listing.html
├── dashboard.html
├── deploy.md
├── FIREBASE_STRUCTURE.md
├── product-detail.html
├── profile.html
├── signup.html
├── uni-marketplace-brd.md
├── uni-marketplace-trd.md
└── vercel.json
```

---

## Configuration

- **Environment Variables** — Set up required environment variables in a `.env` file.
- **Firebase** — Modify `firebase-config.js` to configure your Firebase project settings.

---

## Contributing

1. Fork the repository and create a new branch for your changes.
2. Follow the existing code style and formatting conventions.
3. Ensure your changes are well-tested before submitting.
4. Open a pull request with a clear description of the changes made.

---

## Authors and Contributors

- **Maintainers:** [Your Name]
- **Contributors:** [List of contributors]

---

## Issues and Support

- **Report Issues** — Create a new issue on the GitHub repository.
- **Get Help** — Contact the maintainers directly or open a discussion in the repository.

---

## Roadmap

- Add advanced search filters, payment integration, and a mobile app.
- Address known bugs and performance issues.
- Enhance the user experience based on ongoing feedback.

---

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
