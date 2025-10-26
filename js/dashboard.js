const mockListings = [
    { 
        img: 'https://pup-assets.imgix.net/onix/images/9780691181318.jpg?w=410&auto=format&fit=max',
        title: 'Calculus Textbook', 
        price: 'P450', 
        desc: 'Barely used, 2nd ed. Great condition for finals.',
        category: 'books'
    },
    { 
        img: 'https://graziamagazine.com/me/wp-content/uploads/sites/16/2024/07/Gym-Shark-UAE-Collection-3.jpg',
        title: 'Gym Uniform Set', 
        price: 'P100', 
        desc: 'Size M, clean and ironed. Pickup at dorms.',
        category: 'uniforms'
    },
    { 
        img: 'https://i.ebayimg.com/images/g/HgYAAOSwt0dcJrl1/s-l400.jpg',
        title: 'used comic books', 
        price: 'P120', 
        desc: 'Lightly worn, various titles available.',
        category: 'books'
    },
    { 
        img: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=250&fit=crop',
        title: 'Biology Notes Bundle', 
        price: 'P80', 
        desc: 'Handwritten, color-coded. Ace your midterms!',
        category: 'books'
    },
    { 
        img: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&h=600&fit=crop',
        title: 'Used laptop', 
        price: 'P4500', 
        desc: 'Lightly used, works perfect for lectures.',
        category: 'electronics'
    },
    { 
        img: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&h=250&fit=crop',
        title: 'Old Iphone', 
        price: 'P5200', 
        desc: 'For note-taking, charger included.',
        category: 'electronics'
    }
];

const grid = document.getElementById('feed-grid');

function renderCards(items = mockListings) {
    grid.innerHTML = '';
    items.forEach(item => {
        const card = `
            <div class="card">
                <img src="${item.img}" alt="${item.title}">
                <h3>${item.title}</h3>
                <p>${item.desc}</p>
                <div class="price">${item.price}</div>
                <button onclick="window.location='product-detail.html?id=${item.title.toLowerCase().replace(/\s+/g, '-')}'">View</button>
            </div>
        `;
        grid.innerHTML += card;
    });
}

renderCards();

// Live search filter
document.getElementById('search-input').addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    const filtered = mockListings.filter(item => 
        item.title.toLowerCase().includes(term) || item.desc.toLowerCase().includes(term)
    );
    renderCards(filtered);
});

// Category filter
document.getElementById('category-select').addEventListener('change', (e) => {
    const cat = e.target.value;
    const filtered = cat === 'all' ? mockListings : mockListings.filter(item => item.category === cat);
    renderCards(filtered);
});

// Tab switches (stub)
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (btn.textContent === 'Top Sellers') {
            alert('Filtering top sellers... (Coming soon!)');
        }
    });
});

// Icon stubs
document.getElementById('notifications').addEventListener('click', () => 
    alert('New match: Cheap textbook nearby!')
);

document.getElementById('profile-link').addEventListener('click', () => 
    window.location = 'profile.html'
);