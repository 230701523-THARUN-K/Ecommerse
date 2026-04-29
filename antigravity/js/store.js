/**
 * store.js
 * Handles product display, search, and storefront logic.
 */

document.addEventListener('DOMContentLoaded', () => {
    initStorefront();
});

function initStorefront() {
    loadProducts();
    setupSearch();
}

let allActiveProducts = [];

function loadProducts() {
    allActiveProducts = AppDB.getProducts().filter(p => p.status === 'active');
    
    // Trending: Let's pick 5 random items for demo
    const trending = [...allActiveProducts].sort(() => 0.5 - Math.random()).slice(0, 5);
    renderProductScrollRow('trendingProducts', trending);

    // Top Deals: Discounts > 40%
    const topDeals = allActiveProducts.filter(p => p.discount > 40);
    renderProductScrollRow('topDealsProducts', topDeals);

    // Initial Full Product Render
    renderAllProducts(allActiveProducts);
    setupFilters();
}

function renderAllProducts(productsToRender) {
    const container = document.getElementById('recyclerViewContainer');
    if (!container) return;

    if (productsToRender.length === 0) {
         container.innerHTML = `<div class="col-12"><div class="glass-panel text-center p-5 text-muted">No products found.</div></div>`;
         return;
    }

    container.innerHTML = productsToRender.map(p => `
        <div class="col-sm-6 col-md-4 col-lg-3 col-xl-2">
            ${createProductCardHtml(p, false)}
        </div>
    `).join('');
}

function setupFilters() {
    const filterCategory = document.getElementById('filterCategory');
    const sortList = document.getElementById('sortList');
    
    if(!filterCategory || !sortList) return;

    function applyFilters() {
        let filtered = [...allActiveProducts];
        const cat = filterCategory.value;
        const sort = sortList.value;

        if (cat !== 'All') {
            filtered = filtered.filter(p => p.category === cat);
        }

        if (sort === 'price-low') {
            filtered.sort((a, b) => a.price - b.price);
        } else if (sort === 'price-high') {
            filtered.sort((a, b) => b.price - a.price);
        } else if (sort === 'newest') {
            filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        }

        renderAllProducts(filtered);
    }

    filterCategory.addEventListener('change', applyFilters);
    sortList.addEventListener('change', applyFilters);
}

function renderProductScrollRow(containerId, productsList) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    if(productsList.length === 0) {
        container.innerHTML = `<p class="text-muted ms-3">Check back later for products here.</p>`;
        return;
    }

    container.innerHTML = productsList.map(p => createProductCardHtml(p, true)).join('');
}

// renderCategory is deprecated in favor of renderAllProducts and filters
function renderCategory(categoryStr) {
    // Keep for backward compatibility with other pages if needed
    console.log("renderCategory deprecated. Use filters instead.");
}

function createProductCardHtml(product, isScrollRow = false) {
    const badgeHTML = product.discount > 0 ? `<div class="ribbon-badge">-${product.discount}%</div>` : '';
    const styleClass = isScrollRow ? 'class="glass-panel product-card flex-shrink-0"' : 'class="glass-panel product-card h-100"';
    
    return `
        <div ${styleClass}>
            ${badgeHTML}
            <div class="img-wrapper bg-white">
                <img src="${product.images[0]}" alt="${product.title}">
                <div class="quick-view-overlay">
                    <a href="product.html?id=${product.id}" class="btn btn-primary rounded-pill px-4 shadow">Quick View</a>
                </div>
            </div>
            <div class="card-body p-3">
                <div class="product-brand mb-1">${product.category}</div>
                <h5 class="product-title" title="${product.title}">${product.title}</h5>
                <div class="rating-stars text-gold small mb-2">
                    <i class="bi bi-star-fill"></i> <span class="text-muted ms-1">${product.rating || 'N/A'}</span>
                </div>
                <div class="d-flex justify-content-between align-items-end mt-auto pt-2">
                    <div class="price-block">
                        <div class="sale-price">${formatCurrency(product.price)}</div>
                        ${product.discount > 0 ? `<div class="mrp">${formatCurrency(product.mrp)}</div>` : ''}
                    </div>
                    <div>
                        <button class="btn btn-sm btn-outline-secondary rounded-circle me-1" title="Wishlist" onclick="toggleWishlist('${product.id}')">
                            <i class="bi bi-heart"></i>
                        </button>
                        <button class="btn btn-sm btn-neon rounded-circle" title="Add to Cart" onclick="quickAddToCart('${product.id}')">
                            <i class="bi bi-cart-plus"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function setupSearch() {
    const searchInput = document.getElementById('searchInput');
    if (!searchInput) return;

    searchInput.addEventListener('input', debounce((e) => {
        const query = e.target.value.toLowerCase();
        if(query.length < 2) {
             const filterCategory = document.getElementById('filterCategory');
             if (filterCategory) filterCategory.dispatchEvent(new Event('change')); // Reset via filters
             else renderAllProducts(allActiveProducts);
             
             const titleEl = document.getElementById('activeCategoryTitle');
             if (titleEl) titleEl.textContent = `All Products`;
             return;
        }

        const products = allActiveProducts.filter(p => 
            (p.title.toLowerCase().includes(query) || p.tags.some(t => t.toLowerCase().includes(query)) || p.category.toLowerCase().includes(query))
        );

        const titleEl = document.getElementById('activeCategoryTitle');
        if (titleEl) titleEl.textContent = `Search results for "${query}"`;
        
        renderAllProducts(products);

        // scroll to results
        const section = document.getElementById('allProductsSection');
        if(section) section.scrollIntoView({behavior: 'smooth'});
    }, 400));
}

// Global scope actions
window.quickAddToCart = function(productId) {
    const session = Auth.getSession();
    if (!session || session.role !== 'customer') {
        Toast.show('Please login as a customer to add items to cart', 'warning');
        setTimeout(() => window.location.href = 'login.html', 1500);
        return;
    }

    const products = AppDB.getProducts();
    const product = products.find(p => p.id === productId);
    if (!product) return;

    let cart = JSON.parse(localStorage.getItem('ag_cart_' + session.userId)) || [];
    
    // Check if exists
    let existingItem = cart.find(i => i.productId === productId);
    if (existingItem) {
        existingItem.qty += 1;
    } else {
        cart.push({
            productId: product.id,
            title: product.title,
            price: product.price,
            image: product.images[0],
            qty: 1,
            size: product.sizes && product.sizes.length > 0 ? product.sizes[0] : null,
            color: product.colors && product.colors.length > 0 ? product.colors[0] : null,
        });
    }

    localStorage.setItem('ag_cart_' + session.userId, JSON.stringify(cart));
    Toast.show('Added to cart!', 'success');
    updateNavbarState();
};

window.toggleWishlist = function(productId) {
    const session = Auth.getSession();
    if (!session || session.role !== 'customer') {
        Toast.show('Please login as a customer to wishlist items', 'warning');
        return;
    }

    const users = AppDB.getUsers();
    let u = users.find(x => x.id === session.userId);
    if (!u) return;

    const idx = u.wishlist.indexOf(productId);
    if (idx === -1) {
        u.wishlist.push(productId);
        Toast.show('Added to wishlist', 'success');
    } else {
        u.wishlist.splice(idx, 1);
        Toast.show('Removed from wishlist', 'info');
    }
    
    AppDB.set(DB_KEYS.USERS, users);
    updateNavbarState();
};
