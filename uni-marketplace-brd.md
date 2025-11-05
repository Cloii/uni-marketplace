# Business Requirements Document
## Project: uni-marketplace

### 1. Executive Summary
UniThrift is a campus marketplace for second-hand essentials, enabling students to buy, sell, and swap books, uniforms, gadgets, and more. The project aims to reduce waste, lower costs, and foster a community of thrifters. The expected outcomes include increased user engagement, cost savings for students, and a reduction in campus waste.

### 2. Project Scope
#### In-scope Features and Functionalities
- **User Authentication:** Login, signup, and password reset functionalities.
- **Dashboard:** Personalized feed of listings, notifications, and user profile.
- **Listing Management:** Create, edit, and delete listings.
- **Product Details:** View detailed information about individual listings.
- **Reviews and Ratings:** Submit and view reviews for sellers.
- **Contact and Support:** Submit suggestions and contact support.

#### Out-of-Scope Items
- **Advanced Search:** Advanced search filters and sorting options.
- **Payment Integration:** Secure payment gateway for transactions.
- **Messaging System:** In-app messaging between users.
- **Mobile App:** Development of a mobile application.

#### Key Assumptions
- The project will be developed and deployed on a web platform.
- Users will have access to a stable internet connection.
- The project will be hosted on a reliable web server.

### 3. Business Requirements
#### Functional Requirements
- **User Authentication:**
  - Users should be able to sign up using their university email.
  - Users should be able to log in and log out securely.
  - Users should be able to reset their password.

- **Dashboard:**
  - Users should see a personalized feed of listings.
  - Users should be able to view and manage their profile.
  - Users should receive notifications for new listings and messages.

- **Listing Management:**
  - Users should be able to create new listings.
  - Users should be able to edit and delete their listings.
  - Listings should include title, category, price, description, and images.

- **Product Details:**
  - Users should be able to view detailed information about individual listings.
  - Users should be able to view and submit reviews for sellers.

- **Reviews and Ratings:**
  - Users should be able to submit reviews and ratings for sellers.
  - Reviews should be visible to other users.

- **Contact and Support:**
  - Users should be able to submit suggestions and contact support.
  - Support should be able to respond to user queries and suggestions.

#### Non-Functional Requirements
- **Performance:**
  - The application should load within 3 seconds on a standard internet connection.
  - The application should handle at least 1000 concurrent users without significant performance degradation.

- **Security:**
  - User data should be encrypted and stored securely.
  - The application should be protected against common web vulnerabilities (e.g., SQL injection, XSS).

- **Usability:**
  - The application should be intuitive and easy to navigate.
  - The application should be responsive and work well on various devices and screen sizes.

### 4. Technical Architecture Overview
- **High-Level System Architecture:**
  - The system will be a web application with a front-end built using HTML, CSS, and JavaScript.
  - The back-end will be a server-side application handling user authentication, listing management, and other business logic.
  - The database will store user data, listings, and reviews.

- **Technology Stack:**
  - Front-end: HTML, CSS, JavaScript
  - Back-end: Node.js, Express.js
  - Database: MongoDB

- **Integration Points:**
  - The front-end will communicate with the back-end via RESTful APIs.
  - The back-end will interact with the database to store and retrieve data.

### 5. User Personas & Use Cases
#### Target Users
- **Students:** Primary users who will buy, sell, and swap items.
- **Sellers:** Users who will list items for sale.
- **Administrators:** Users who will manage the platform and handle support queries.

#### Primary Use Cases
- **Student Use Cases:**
  - Browse and search for listings.
  - View detailed information about listings.
  - Submit reviews and ratings for sellers.
  - Contact support for assistance.

- **Seller Use Cases:**
  - Create and manage listings.
  - View and respond to reviews and messages.
  - Track sales and earnings.

- **Administrator Use Cases:**
  - Manage user accounts and permissions.
  - Monitor and moderate listings and reviews.
  - Handle support queries and suggestions.

#### User Journey Flows
- **Student Journey:**
  1. Visit the website.
  2. Sign up or log in.
  3. Browse listings.
  4. View listing details.
  5. Submit a review or contact support.

- **Seller Journey:**
  1. Visit the website.
  2. Sign up or log in.
  3. Create a new listing.
  4. Manage and update listings.
  5. View and respond to reviews and messages.

- **Administrator Journey:**
  1. Visit the website.
  2. Log in with admin credentials.
  3. Manage user accounts.
  4. Monitor and moderate listings.
  5. Handle support queries and suggestions.

### 6. Success Criteria
- **Key Performance Indicators (KPIs):**
  - Number of active users.
  - Number of listings created.
  - Average user engagement time.
  - Number of reviews submitted.

- **Acceptance Criteria:**
  - The application should meet all functional and non-functional requirements.
  - The application should be thoroughly tested and free of critical bugs.
  - The application should be deployed and accessible to users.

- **Business Value Metrics:**
  - Increased user engagement and retention.
  - Cost savings for students through second-hand purchases.
  - Reduction in campus waste through increased recycling and reuse.

### 7. Implementation Timeline
- **High-Level Milestones:**
  - **Phase 1: Planning and Design (2 weeks)**
    - Finalize project scope and requirements.
    - Design system architecture and database schema.
    - Create wireframes and prototypes.

  - **Phase 2: Development (8 weeks)**
    - Develop front-end and back-end components.
    - Implement user authentication and authorization.
    - Develop listing management and product detail pages.
    - Implement reviews and ratings functionality.
    - Develop contact and support pages.

  - **Phase 3: Testing (2 weeks)**
    - Conduct unit testing, integration testing, and user acceptance testing.
    - Fix any identified bugs or issues.

  - **Phase 4: Deployment (1 week)**
    - Deploy the application to a production environment.
    - Monitor application performance and user feedback.

- **Dependencies:**
  - Reliable web hosting and domain.
  - Database setup and configuration.
  - Third-party services for notifications and analytics.

- **Risk Considerations:**
  - Delays in development or testing.
  - Security vulnerabilities.
  - User adoption and engagement challenges.