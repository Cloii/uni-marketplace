const mockListings = [
    { 
        img: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=250&fit=crop',
        title: 'Calculus Textbook', 
        price: '$15', 
        desc: 'Barely used, 2nd ed. Great condition for finals.',
        category: 'books'
    },
    { 
        img: 'https://images.unsplash.com/photo-1587014616144-0ad00ac4e351?w=400&h=250&fit=crop',
        title: 'Gym Uniform Set', 
        price: '$10', 
        desc: 'Size M, clean and ironed. Pickup at dorms.',
        category: 'uniforms'
    },
    { 
        img: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=400&h=250&fit=crop',
        title: 'Wireless Headphones', 
        price: '$25', 
        desc: 'Lightly worn, works perfect for lectures.',
        category: 'electronics'
    },
    { 
        img: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=250&fit=crop',
        title: 'Biology Notes Bundle', 
        price: '$8', 
        desc: 'Handwritten, color-coded. Ace your midterms!',
        category: 'books'
    },
    { 
        img: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=250&fit=crop',
        title: 'Lab Coat', 
        price: '$12', 
        desc: 'White, size L. Barely stained.',
        category: 'uniforms'
    },
    { 
        img: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&h=250&fit=crop',
        title: 'Old iPad', 
        price: '$50', 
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