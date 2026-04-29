/**
 * shared.js
 * Global utility functions, toast notifications, UI helpers
 */

// Generate a random ID (simulating UUID)
function generateId() {
    return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
}

// Format currency (INR)
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
}

// Format Date
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-IN', options);
}

// Truncate Text
function truncateText(text, length = 50) {
    if (text.length <= length) return text;
    return text.substring(0, length) + '...';
}

// Debounce util
function debounce(func, timeout = 300) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => { func.apply(this, args); }, timeout);
    };
}

// Toast Notification System
const Toast = {
    container: null,
    
    init() {
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
            this.container.style.zIndex = '1055'; // above bootstrap modals
            document.body.appendChild(this.container);
        }
    },
    
    show(message, type = 'info') {
        this.init();
        
        let bgClass = 'bg-primary text-white';
        let icon = '<i class="bi bi-info-circle"></i>';
        
        if (type === 'success') {
            bgClass = 'bg-success text-white';
            icon = '<i class="bi bi-check-circle"></i>';
        } else if (type === 'error') {
            bgClass = 'bg-danger text-white';
            icon = '<i class="bi bi-exclamation-circle"></i>';
        } else if (type === 'warning') {
            bgClass = 'bg-warning text-dark';
            icon = '<i class="bi bi-exclamation-triangle"></i>';
        }
        
        const toastId = 'toast-' + generateId();
        const html = `
            <div id="${toastId}" class="toast align-items-center border-0 ${bgClass}" role="alert" aria-live="assertive" aria-atomic="true">
              <div class="d-flex">
                <div class="toast-body">
                  ${icon} &nbsp; ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
              </div>
            </div>
        `;
        
        this.container.insertAdjacentHTML('beforeend', html);
        const toastElement = document.getElementById(toastId);
        // Use bootstrap's toast API if available, else simple timeout
        if (typeof bootstrap !== 'undefined') {
            const bsToast = new bootstrap.Toast(toastElement, { delay: 3000 });
            bsToast.show();
            toastElement.addEventListener('hidden.bs.toast', () => toastElement.remove());
        } else {
            toastElement.classList.add('show');
            setTimeout(() => {
                toastElement.classList.remove('show');
                setTimeout(() => toastElement.remove(), 300);
            }, 3000);
        }
    }
};

// Global Loader Overlay
const Loader = {
    overlay: null,
    show() {
        if (!this.overlay) {
            this.overlay = document.createElement('div');
            this.overlay.className = 'global-loader';
            this.overlay.innerHTML = `<div class="spinner-border text-neon" role="status"><span class="visually-hidden">Loading...</span></div>`;
            document.body.appendChild(this.overlay);
        }
        this.overlay.style.display = 'flex';
    },
    hide() {
        if (this.overlay) {
            this.overlay.style.display = 'none';
        }
    }
};

// Update Navbar if present
document.addEventListener('DOMContentLoaded', () => {
    updateNavbarState();
});

function updateNavbarState() {
    const session = Auth.getSession();
    const loginLink = document.getElementById('nav-login-link');
    const profileDropdown = document.getElementById('nav-profile-dropdown');
    
    if (loginLink && profileDropdown) {
        if (session) {
            loginLink.style.display = 'none';
            profileDropdown.style.display = 'block';
            const nameEl = document.getElementById('nav-user-name');
            if(nameEl) nameEl.textContent = session.name;
        } else {
            loginLink.style.display = 'block';
            profileDropdown.style.display = 'none';
        }
    }

    // Update cart and wishlist counts for customer
    if(session && session.role === 'customer') {
        const users = AppDB.getUsers();
        let u = users.find(x => x.id === session.userId);
        if(u) {
            const wlBadge = document.getElementById('wishlist-count');
            if(wlBadge) wlBadge.textContent = u.wishlist.length || '0';
        }
        const cartStr = localStorage.getItem('ag_cart_' + session.userId);
        if(cartStr) {
            const cart = JSON.parse(cartStr);
            const cartBadge = document.getElementById('cart-count');
            const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
            if(cartBadge) cartBadge.textContent = totalItems || '0';
        }
    }
}
