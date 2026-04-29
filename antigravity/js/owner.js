/**
 * owner.js
 * Logic for the Seller/Owner Dashboard SPA.
 */

const OwnerLogic = {
    session: null,
    ownerData: null,
    myProducts: [],
    myOrders: [], // Orders that contain products from this owner
    tempImages: [],

    init() {
        this.session = Auth.requireRole('owner');
        if (!this.session) return;
        
        const owners = AppDB.getOwners();
        this.ownerData = owners.find(o => o.id === this.session.userId);

        document.getElementById('shopName').textContent = this.ownerData.shopName;
        document.getElementById('shopLogo').src = this.ownerData.shopLogo;
        document.getElementById('p_category').value = this.ownerData.category;

        this.bindEvents();
        this.loadData();
        
        // Initial setup
        this.renderDashboard();
    },

    bindEvents() {
        // Nav switching
        document.querySelectorAll('.sidebar-nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.getAttribute('data-section');
                switchSection(section);
                
                document.querySelectorAll('.sidebar-nav-link').forEach(l => l.classList.remove('active'));
                link.classList.add('active');
            });
        });

        // Add Product Form
        document.getElementById('addProductForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveProduct();
        });

        // Search Products
        document.getElementById('searchProducts').addEventListener('input', debounce((e) => {
            this.renderProductsTable(e.target.value.toLowerCase());
        }));

        // Order Filter Tabs
        document.querySelectorAll('#ordersTabs .nav-link').forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.preventDefault();
                document.querySelectorAll('#ordersTabs .nav-link').forEach(t => {
                    t.classList.remove('active', 'text-neon', 'fw-bold');
                    t.classList.add('text-muted');
                });
                tab.classList.remove('text-muted');
                tab.classList.add('active', 'text-neon', 'fw-bold');
                this.renderOrdersTable(tab.getAttribute('data-filter'));
            });
        });
    },

    loadData() {
        const allProducts = AppDB.getProducts();
        this.myProducts = allProducts.filter(p => p.ownerId === this.session.userId);
        
        const allOrders = AppDB.getOrders();
        // An order is relevant if it contains at least one item from myProducts
        this.myOrders = [];
        allOrders.forEach(order => {
            let relevantItems = order.items.filter(item => this.myProducts.some(mp => mp.id === item.productId));
            if(relevantItems.length > 0) {
                // clone order and override items conceptually
                let orderCopy = JSON.parse(JSON.stringify(order));
                orderCopy.items = relevantItems;
                // Calculate partial amount (ignoring cross-store discounts for now)
                orderCopy.ownerRevenue = relevantItems.reduce((sum, item) => sum + (item.price*item.qty), 0);
                this.myOrders.push(orderCopy);
            }
        });
    },

    renderDashboard() {
        // KPIs
        const totalRev = this.myOrders.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + o.ownerRevenue, 0);
        document.getElementById('kpiRevenue').textContent = formatCurrency(totalRev);
        document.getElementById('kpiOrders').textContent = this.myOrders.length;
        document.getElementById('kpiProducts').textContent = this.myProducts.filter(p => p.status === 'active').length;
        document.getElementById('kpiPending').textContent = this.myOrders.filter(o => o.status === 'placed').length;

        // Alerts
        const lowStock = this.myProducts.filter(p => p.stock < 10);
        const alertBody = document.getElementById('lowStockTableBody');
        alertBody.innerHTML = lowStock.slice(0,5).map(p => `
            <tr>
                <td>${p.title}</td>
                <td>${p.id}</td>
                <td class="${p.stock === 0 ? 'text-danger' : 'text-warning'}">${p.stock}</td>
                <td><button class="btn btn-sm btn-outline-neon" onclick="switchSection('inventory')">Update</button></td>
            </tr>
        `).join('');
        if(lowStock.length === 0) alertBody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">Stock levels are healthy.</td></tr>`;

        // Mock Charts (ChartJS)
        this.renderCharts();
    },

    renderCharts() {
        // Only render if we are on dashboard or analytics and they aren't initialized
        const ctxRev = document.getElementById('revenueChart');
        if(ctxRev && !window.revChartInit) {
            new Chart(ctxRev, {
                type: 'line',
                data: {
                    labels: ['W1', 'W2', 'W3', 'W4'],
                    datasets: [{
                        label: 'Revenue',
                        data: [12000, 19000, 15000, 25000],
                        borderColor: '#4f46e5', tension: 0.4, fill: true, backgroundColor: 'rgba(79, 70, 229, 0.2)'
                    }]
                },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
                           scales: { y: { grid: { color: 'rgba(255,255,255,0.1)' } }, x: { grid: { color: 'rgba(255,255,255,0.1)' } } }
                }
            });
            window.revChartInit = true;
        }

        const ctxStat = document.getElementById('statusChart');
        if(ctxStat && !window.statChartInit) {
            let sCounts = { placed:0, confirmed:0, shipped:0, delivered:0, cancelled:0 };
            this.myOrders.forEach(o => { if(sCounts[o.status]!==undefined) sCounts[o.status]++; });
            
            new Chart(ctxStat, {
                type: 'doughnut',
                data: {
                    labels: ['New', 'Processing', 'Delivered', 'Cancelled'],
                    datasets: [{
                        data: [sCounts.placed, sCounts.confirmed+sCounts.shipped, sCounts.delivered, sCounts.cancelled],
                        backgroundColor: ['#ffd60a', '#4f46e5', '#06d6a0', '#ff4d4d'],
                        borderWidth: 0
                    }]
                },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: {color:'#fff'} } } }
            });
            window.statChartInit = true;
        }
    },

    renderProductsTable(search = '') {
        const body = document.getElementById('productsTableBody');
        let filtered = this.myProducts;
        if (search) {
            filtered = filtered.filter(p => p.title.toLowerCase().includes(search));
        }

        if(filtered.length === 0) {
            body.innerHTML = `<tr><td colspan="7" class="text-center text-muted">No products found.</td></tr>`;
            return;
        }

        body.innerHTML = filtered.map(p => `
            <tr>
                <td><img src="${p.images[0]}" class="rounded" width="40" height="40" style="object-fit:cover"></td>
                <td class="fw-bold">${truncateText(p.title, 30)}</td>
                <td>${p.category}</td>
                <td>${formatCurrency(p.price)} <br><small class="text-muted text-decoration-line-through">${formatCurrency(p.mrp)}</small></td>
                <td><span class="badge ${p.stock>10?'bg-success':(p.stock>0?'bg-warning':'bg-danger')}">${p.stock}</span></td>
                <td><span class="status-badge ${p.status==='active'?'status-active':'status-pending'}">${p.status}</span></td>
                <td>
                    <i class="bi bi-pencil-square action-icon" onclick="OwnerLogic.editProduct('${p.id}')"></i>
                    <i class="bi bi-trash action-icon text-danger" onclick="OwnerLogic.deleteProduct('${p.id}')"></i>
                </td>
            </tr>
        `).join('');
    },

    saveProduct() {
        if(this.tempImages.length === 0) {
            Toast.show("Please add at least one image", 'error');
            return;
        }

        const title = document.getElementById('p_title').value;
        const desc = document.getElementById('p_desc').value;
        const tags = document.getElementById('p_tags').value.split(',').map(s=>s.trim()).filter(s=>s);
        const price = parseFloat(document.getElementById('p_price').value);
        const mrp = parseFloat(document.getElementById('p_mrp').value);
        const stock = parseInt(document.getElementById('p_stock').value);
        const sizes = document.getElementById('p_sizes').value.split(',').map(s=>s.trim()).filter(s=>s);
        const colors = document.getElementById('p_colors').value.split(',').map(s=>s.trim()).filter(s=>s);
        const status = document.getElementById('p_status').value;
        const discount = Math.floor(((mrp - price) / mrp) * 100);

        const newProd = {
            id: generateId(),
            ownerId: this.session.userId,
            title, description, price, mrp, discount,
            images: [...this.tempImages],
            category: this.ownerData.category, subcategory: 'General',
            stock, sizes, colors, tags,
            rating: 0, reviews: [], status,
            createdAt: new Date().toISOString()
        };

        const products = AppDB.getProducts();
        products.push(newProd);
        AppDB.set(DB_KEYS.PRODUCTS, products);

        this.loadData();
        Toast.show("Product Added Successfully", 'success');
        
        // Reset form
        document.getElementById('addProductForm').reset();
        this.tempImages = [];
        this.renderImagePreviews();
        switchSection('products');
    },

    deleteProduct(id) {
        if(confirm("Delete this product?")) {
            let products = AppDB.getProducts();
            products = products.filter(p => p.id !== id);
            AppDB.set(DB_KEYS.PRODUCTS, products);
            Toast.show("Product deleted", 'info');
            this.loadData();
            this.renderProductsTable();
        }
    },

    renderImagePreviews() {
        const target = document.getElementById('imgPreviewTarget');
        target.innerHTML = this.tempImages.map((src, i) => `
            <div class="preview-thumb">
                <img src="${src}" class="w-100 h-100 rounded" style="object-fit:cover;">
                <div class="preview-thumb-remove" onclick="OwnerLogic.removeTempImage(${i})"><i class="bi bi-x"></i></div>
            </div>
        `).join('');
    },

    addTempImage(url) {
        if(url && this.tempImages.length < 5) {
            this.tempImages.push(url);
            this.renderImagePreviews();
        }
    },

    removeTempImage(idx) {
        this.tempImages.splice(idx, 1);
        this.renderImagePreviews();
    },

    renderOrdersTable(filter = 'all') {
        const body = document.getElementById('ordersTableBody');
        let filtered = this.myOrders;
        if(filter !== 'all') {
            filtered = filtered.filter(o => o.status === filter);
        }

        if(filtered.length === 0) {
            body.innerHTML = `<tr><td colspan="7" class="text-center text-muted">No orders found.</td></tr>`;
            return;
        }

        body.innerHTML = filtered.map(o => `
            <tr>
                <td class="fw-bold text-neon">${o.id}</td>
                <td>${formatDate(o.createdAt)}</td>
                <td title="${o.customerId}">${o.customerId.substring(0,8)}...</td>
                <td>${o.items.length}</td>
                <td>${formatCurrency(o.ownerRevenue)}</td>
                <td><span class="status-badge status-${o.status==='cancelled'?'suspended':(o.status==='placed'?'pending':'active')}">${o.status}</span></td>
                <td>
                    <button class="btn btn-sm btn-outline-secondary" onclick="OwnerLogic.openOrderUpdate('${o.id}')">Update</button>
                </td>
            </tr>
        `).join('');
    },

    activeUpdateOrder: null,
    openOrderUpdate(id) {
        const order = this.myOrders.find(o => o.id === id);
        if(!order) return;
        this.activeUpdateOrder = order;
        document.getElementById('u_orderId').textContent = order.id;
        document.getElementById('u_orderStatus').value = order.status;
        new bootstrap.Modal(document.getElementById('orderUpdateModal')).show();
    },

    saveOrderStatus() {
        if(!this.activeUpdateOrder) return;
        const newStatus = document.getElementById('u_orderStatus').value;
        const dbOrders = AppDB.getOrders();
        
        // Update in global DB
        let idx = dbOrders.findIndex(o => o.id === this.activeUpdateOrder.id);
        if(idx !== -1) {
            dbOrders[idx].status = newStatus;
            dbOrders[idx].updatedAt = new Date().toISOString();
            AppDB.set(DB_KEYS.ORDERS, dbOrders);
            
            Toast.show("Order status updated", 'success');
            bootstrap.Modal.getInstance(document.getElementById('orderUpdateModal')).hide();
            
            this.loadData();
            this.renderOrdersTable();
            this.renderDashboard(); // refresh counts
        }
    },

    renderInventory() {
        let out = 0, low = 0, ok = 0;
        const body = document.getElementById('inventoryTableBody');
        
        body.innerHTML = this.myProducts.map(p => {
            if(p.stock === 0) out++;
            else if(p.stock < 10) low++;
            else ok++;

            return `
            <tr>
                <td>${p.title}</td>
                <td class="fs-5 ${p.stock===0?'text-danger':''}">${p.stock}</td>
                <td>
                    <div class="input-group input-group-sm" style="width: 150px;">
                      <input type="number" class="form-control" value="${p.stock}" id="inv_qty_${p.id}">
                      <button class="btn btn-outline-neon" type="button" onclick="OwnerLogic.updateStock('${p.id}')">Save</button>
                    </div>
                </td>
            </tr>
            `;
        }).join('');

        document.getElementById('invOutOfStock').textContent = out;
        document.getElementById('invLowStock').textContent = low;
        document.getElementById('invHealthy').textContent = ok;
    },

    updateStock(id) {
        const input = document.getElementById(`inv_qty_${id}`);
        const newVal = parseInt(input.value);
        if(isNaN(newVal) || newVal < 0) return;

        let dbProducts = AppDB.getProducts();
        let idx = dbProducts.findIndex(p => p.id === id);
        if(idx !== -1) {
            dbProducts[idx].stock = newVal;
            AppDB.set(DB_KEYS.PRODUCTS, dbProducts);
            Toast.show('Stock updated', 'success');
            this.loadData();
            this.renderInventory();
        }
    }
};

function switchSection(sectionId) {
    document.querySelectorAll('.dashboard-section').forEach(s => s.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');

    // Title update
    const titles = {
        'dashboard': 'Dashboard',
        'products': 'My Products',
        'add-product': 'Add New Product',
        'orders': 'Orders Management',
        'inventory': 'Inventory',
        'analytics': 'Analytics & Reports'
    };
    document.getElementById('topHeaderTitle').textContent = titles[sectionId] || 'Dashboard';

    // Lazy load logic
    if(sectionId === 'products') OwnerLogic.renderProductsTable();
    if(sectionId === 'orders') OwnerLogic.renderOrdersTable();
    if(sectionId === 'inventory') OwnerLogic.renderInventory();
    if(sectionId === 'analytics') renderAnalyticsCharts();
}

function addImageUrl() {
    const input = document.getElementById('imgUrlInput');
    OwnerLogic.addTempImage(input.value);
    input.value = '';
}

function renderAnalyticsCharts() {
    // Top products bar chart
    const ctxTop = document.getElementById('topProductsChart');
    if(ctxTop && !window.topChartInit) {
        new Chart(ctxTop, {
            type: 'bar',
            data: {
                labels: ['Product A', 'Product B', 'Product C', 'Product D'],
                datasets: [{
                    label: 'Units Sold',
                    data: [120, 95, 70, 55],
                    backgroundColor: '#06d6a0'
                }]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend:{display:false} } }
        });
        window.topChartInit = true;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    OwnerLogic.init();
});
