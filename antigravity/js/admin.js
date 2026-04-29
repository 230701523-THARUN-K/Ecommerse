/**
 * admin.js
 * Logic for the Admin Dashboard SPA
 */

const AdminLogic = {
    session: null,

    init() {
        this.session = Auth.requireRole('admin');
        if (!this.session) return;
        
        this.bindEvents();
        this.renderDashboard();
    },

    bindEvents() {
        document.querySelectorAll('.sidebar-nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.getAttribute('data-section');
                switchSection(section);
                
                document.querySelectorAll('.sidebar-nav-link').forEach(l => l.classList.remove('active'));
                link.classList.add('active');
            });
        });

        // Sellers Tabs
        document.querySelectorAll('#sellersTabs .nav-link').forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.preventDefault();
                document.querySelectorAll('#sellersTabs .nav-link').forEach(t => {
                    t.classList.remove('active', 'text-neon', 'fw-bold');
                    t.classList.add('text-muted');
                });
                tab.classList.remove('text-muted');
                tab.classList.add('active', 'text-neon', 'fw-bold');
                this.renderSellers(tab.getAttribute('data-filter'));
            });
        });

        // Coupon Form
        document.getElementById('createCouponForm').addEventListener('submit', (e) => this.handleCreateCoupon(e));
    },

    renderDashboard() {
        const users = AppDB.getUsers();
        const sellers = AppDB.getOwners();
        const orders = AppDB.getOrders();
        
        const totalRev = orders.filter(o => o.status!=='cancelled').reduce((s,o)=>s+o.totalAmount, 0);

        document.getElementById('kpiUsers').textContent = users.filter(u=>u.role==='customer').length;
        document.getElementById('kpiSellers').textContent = sellers.filter(s=>s.status==='active').length;
        document.getElementById('kpiOrders').textContent = orders.length;
        document.getElementById('kpiRev').textContent = formatCurrency(totalRev);
        
        const pendingSellers = sellers.filter(s=>s.status==='pending');
        document.getElementById('kpiPending').textContent = pendingSellers.length;

        // Pending Sellers list
        const pendBody = document.getElementById('dashPendingSellers');
        if(pendingSellers.length === 0) {
            pendBody.innerHTML = `<tr><td colspan="3" class="text-muted text-center text-sm">No pending requests.</td></tr>`;
        } else {
            pendBody.innerHTML = pendingSellers.slice(0,5).map(s => `
                <tr>
                    <td>${s.shopName}</td>
                    <td>${s.email}</td>
                    <td><button class="btn btn-xs btn-outline-success py-0" onclick="AdminLogic.changeSellerStatus('${s.id}', 'active')">Approve</button></td>
                </tr>
            `).join('');
        }

        // Recent Orders
        const recBody = document.getElementById('dashRecentOrders');
        const sortedOrders = [...orders].sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
        if(sortedOrders.length === 0) {
            recBody.innerHTML = `<tr><td colspan="4" class="text-muted text-center text-sm">No recent orders.</td></tr>`;
        } else {
            recBody.innerHTML = sortedOrders.slice(0,5).map(o => `
                <tr>
                    <td class="text-neon">${o.id}</td>
                    <td title="${o.customerId}">${o.customerId.substring(0,8)}...</td>
                    <td>${formatCurrency(o.totalAmount)}</td>
                    <td><span class="badge ${o.status==='cancelled'?'bg-danger':'bg-secondary'}">${o.status}</span></td>
                </tr>
            `).join('');
        }
    },

    renderUsers() {
        const users = AppDB.getUsers(); // includes customers & admins
        const body = document.getElementById('usersTableBody');
        body.innerHTML = users.map(u => `
            <tr>
                <td class="text-muted">${u.id.substring(0,8)}</td>
                <td class="fw-bold">${u.name}</td>
                <td>${u.email}</td>
                <td>${u.role==='admin'?'<span class="badge bg-danger">Admin</span>':'<span class="badge bg-info text-dark">Customer</span>'}</td>
                <td>${formatDate(u.createdAt)}</td>
                <td><span class="badge bg-success">Active</span></td>
                <td>
                    <button class="btn btn-sm btn-outline-danger" ${u.role==='admin'?'disabled':''} onclick="AdminLogic.deleteUser('${u.id}')"><i class="bi bi-trash"></i></button>
                </td>
            </tr>
        `).join('');
    },

    deleteUser(id) {
        if(confirm("Are you sure you want to delete this user?")) {
            let users = AppDB.getUsers();
            users = users.filter(u => u.id !== id);
            AppDB.set(DB_KEYS.USERS, users);
            Toast.show("User deleted", "info");
            this.renderUsers();
            this.renderDashboard();
        }
    },

    renderSellers(filter = 'all') {
        let sellers = AppDB.getOwners();
        if(filter !== 'all') {
            sellers = sellers.filter(s => s.status === filter);
        }

        const body = document.getElementById('ownersTableBody');
        body.innerHTML = sellers.map(s => {
            let actionBtn = '';
            if(s.status === 'pending') {
                actionBtn = `<button class="btn btn-sm btn-success me-1" onclick="AdminLogic.changeSellerStatus('${s.id}', 'active')">Approve</button>
                             <button class="btn btn-sm btn-danger" onclick="AdminLogic.changeSellerStatus('${s.id}', 'suspended')">Reject</button>`;
            } else if (s.status === 'active') {
                actionBtn = `<button class="btn btn-sm btn-warning" onclick="AdminLogic.changeSellerStatus('${s.id}', 'suspended')">Suspend</button>`;
            } else if (s.status === 'suspended') {
                actionBtn = `<button class="btn btn-sm btn-success" onclick="AdminLogic.changeSellerStatus('${s.id}', 'active')">Reactivate</button>`;
            }

            return `
            <tr>
                <td><img src="${s.shopLogo}" width="40" height="40" class="rounded"></td>
                <td class="fw-bold text-neon">${s.shopName}</td>
                <td>${s.name}</td>
                <td>${s.category}</td>
                <td><span class="status-badge status-${s.status}">${s.status}</span></td>
                <td>${actionBtn}</td>
            </tr>
            `;
        }).join('');
    },

    changeSellerStatus(id, newStatus) {
        let sellers = AppDB.getOwners();
        let idx = sellers.findIndex(s => s.id === id);
        if(idx !== -1) {
            sellers[idx].status = newStatus;
            AppDB.set(DB_KEYS.OWNERS, sellers);
            Toast.show(`Seller status updated to ${newStatus}`, "success");
            
            // Re-render currently active tab for sellers
            const activeTab = document.querySelector('#sellersTabs .nav-link.active');
            let filter = activeTab ? activeTab.getAttribute('data-filter') : 'all';
            this.renderSellers(filter);
            this.renderDashboard();
        }
    },

    renderProducts() {
        const products = AppDB.getProducts();
        const sellers = AppDB.getOwners();
        const body = document.getElementById('gProductsTableBody');

        body.innerHTML = products.map(p => {
            let shop = sellers.find(s => s.id === p.ownerId);
            return `
            <tr>
                <td><img src="${p.images[0]}" width="40" height="40" class="rounded"></td>
                <td><div class="fw-bold text-truncate" style="max-width:200px;">${p.title}</div><small class="text-muted">${p.id}</small></td>
                <td>${shop ? shop.shopName : 'Unknown'}</td>
                <td>${formatCurrency(p.price)}</td>
                <td>${p.stock}</td>
                <td><span class="badge ${p.status==='active'?'bg-success':'bg-secondary'}">${p.status}</span></td>
                <td>
                    <button class="btn btn-sm btn-outline-danger" onclick="AdminLogic.deleteProduct('${p.id}')"><i class="bi bi-trash"></i></button>
                </td>
            </tr>
            `;
        }).join('');
    },

    deleteProduct(id) {
        if(confirm("Global delete. Are you sure?")) {
            let products = AppDB.getProducts();
            products = products.filter(p => p.id !== id);
            AppDB.set(DB_KEYS.PRODUCTS, products);
            Toast.show("Product Globally Deleted", "info");
            this.renderProducts();
        }
    },

    renderOrders() {
        const orders = AppDB.getOrders();
        const users = AppDB.getUsers();
        const body = document.getElementById('gOrdersTableBody');

        body.innerHTML = [...orders].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).map(o => {
            let cust = users.find(u => u.id === o.customerId);
            return `
            <tr>
                <td class="text-neon fw-bold">${o.id}</td>
                <td>${formatDate(o.createdAt)}</td>
                <td>${cust ? cust.name : o.customerId.substring(0,8)}</td>
                <td>${formatCurrency(o.totalAmount)}</td>
                <td><span class="badge ${o.status==='cancelled'?'bg-danger':(o.status==='delivered'?'bg-success':'bg-secondary')}">${o.status}</span></td>
                <td>
                    <button class="btn btn-sm btn-outline-info" onclick="alert('View full details (Not implemented in demo UI)')">View</button>
                </td>
            </tr>
            `;
        }).join('');
    },

    renderCoupons() {
        const coupons = AppDB.getCoupons();
        const body = document.getElementById('couponsTableBody');

        body.innerHTML = coupons.map(c => `
            <tr>
                <td class="fw-bold">${c.code}</td>
                <td class="text-neon">${c.discountType === 'percent' ? c.discountValue + '%' : formatCurrency(c.discountValue)}</td>
                <td>${formatCurrency(c.minOrder)}</td>
                <td>${c.usedCount} / ${c.usageLimit}</td>
                <td>${c.expiryDate}</td>
                <td>
                    <button class="btn btn-sm btn-outline-danger" onclick="AdminLogic.deleteCoupon('${c.id}')"><i class="bi bi-trash"></i></button>
                </td>
            </tr>
        `).join('');
    },

    handleCreateCoupon(e) {
        e.preventDefault();
        const newCoupon = {
            id: generateId(),
            code: document.getElementById('c_code').value.toUpperCase(),
            discountType: document.getElementById('c_type').value,
            discountValue: parseFloat(document.getElementById('c_val').value),
            minOrder: parseFloat(document.getElementById('c_min').value) || 0,
            expiryDate: document.getElementById('c_exp').value,
            usageLimit: 1000,
            usedCount: 0
        };

        const coupons = AppDB.getCoupons();
        if(coupons.find(c => c.code === newCoupon.code)) {
            Toast.show("Coupon code already exists", 'error');
            return;
        }

        coupons.push(newCoupon);
        AppDB.set(DB_KEYS.COUPONS, coupons);
        
        Toast.show("Coupon created successfully", "success");
        e.target.reset();
        this.renderCoupons();
    },

    deleteCoupon(id) {
        if(confirm("Delete this coupon?")) {
            let coupons = AppDB.getCoupons();
            coupons = coupons.filter(c => c.id !== id);
            AppDB.set(DB_KEYS.COUPONS, coupons);
            Toast.show("Coupon deleted", "info");
            this.renderCoupons();
        }
    }
};

function switchSection(sectionId) {
    document.querySelectorAll('.dashboard-section').forEach(s => s.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');

    const titles = {
        'dashboard': 'Admin Dashboard',
        'users': 'Users & Customers',
        'owners': 'Sellers Management',
        'products': 'Global Products',
        'orders': 'All Orders',
        'coupons': 'Coupons & Marketing'
    };
    document.getElementById('topHeaderTitle').textContent = titles[sectionId] || 'Dashboard';

    // Lazy load logic
    if(sectionId === 'users') AdminLogic.renderUsers();
    if(sectionId === 'owners') {
        const activeTab = document.querySelector('#sellersTabs .nav-link.active');
        let filter = activeTab ? activeTab.getAttribute('data-filter') : 'all';
        AdminLogic.renderSellers(filter);
    }
    if(sectionId === 'products') AdminLogic.renderProducts();
    if(sectionId === 'orders') AdminLogic.renderOrders();
    if(sectionId === 'coupons') AdminLogic.renderCoupons();
}

document.addEventListener('DOMContentLoaded', () => {
    AdminLogic.init();
});
