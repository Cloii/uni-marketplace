document.querySelectorAll('.stars i').forEach(star => {
    star.addEventListener('click', () => {
        const value = star.dataset.value;
        document.querySelectorAll('.stars i').forEach(s => {
            s.classList.toggle('active', s.dataset.value <= value);
        });
    });
});

document.getElementById('review-form').addEventListener('submit', (e) => {
    e.preventDefault();
    alert('Review submitted! (Stub: POST to /reviews, redirect to dashboard.html)');
    // window.location = 'dashboard.html';
});