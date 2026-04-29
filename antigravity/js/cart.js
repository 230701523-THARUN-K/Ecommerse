/**
 * cart.js
 * Handles Cart logic, coupon application, and checkout process
 */

const CartLogic = {
    session: null,
    cartItems: [],
    subtotal: 0,
    delivery: 100,
    discountValue: 0,
    appliedCoupon: null,
    selectedAddressId: null,

    init() {
        this.session = Auth.requireRole('customer');
        if (!this.session) return;

        this.loadCart();
        this.renderCart();
        
        // Form binds
        const addrForm = document.getElementById('newAddressForm');
        if(addrForm) addrForm.addEventListener('submit', (e) => this.handleNewAddress(e));
    },

    loadCart() {
        const cartStr = localStorage.getItem('ag_cart_' + this.session.userId);
        this.cartItems = cartStr ? JSON.parse(cartStr) : [];
    },

    saveCart() {
        localStorage.setItem('ag_cart_' + this.session.userId, JSON.stringify(this.cartItems));
        updateNavbarState();
    },

    renderCart() {
        const container = document.getElementById('cartItemsList');
        if (!container) return;

        if (this.cartItems.length === 0) {
            container.innerHTML = `
                <div class="text-center py-5">
                    <i class="bi bi-cart-x text-muted" style="font-size: 3rem;"></i>
                    <h4 class="mt-3 text-muted">Your cart is empty.</h4>
                    <a href="index.html" class="btn btn-primary mt-3">Start Shopping</a>
                </div>`;
            document.getElementById('btnCheckout').disabled = true;
            this.updateSummary();
            return;
        }

        document.getElementById('btnCheckout').disabled = false;
        container.innerHTML = this.cartItems.map((item, index) => `
            <div class="d-flex align-items-center mb-4 ${index !== this.cartItems.length - 1 ? 'border-bottom border-secondary pb-4' : ''}">
                <img src="${item.image}" class="cart-item-img me-3">
                <div class="flex-grow-1">
                    <h5 class="mb-1">${item.title}</h5>
                    <div class="text-muted small mb-2">
                        ${item.size ? `Size: ${item.size}` : ''}
                        ${item.size && item.color ? ' | ' : ''}
                        ${item.color ? `Color: ${item.color}` : ''}
                    </div>
                    <div class="d-flex align-items-center mt-2">
                        <div class="qty-stepper border border-secondary rounded p-1 me-4 bg-navy-lighter">
                            <button class="btn btn-sm text-text" onclick="CartLogic.updateQty(${index}, -1)"><i class="bi bi-dash"></i></button>
                            <input type="text" class="form-control form-control-sm border-0 bg-transparent text-white text-center p-0" value="${item.qty}" readonly style="width: 30px;">
                            <button class="btn btn-sm text-text" onclick="CartLogic.updateQty(${index}, 1)"><i class="bi bi-plus"></i></button>
                        </div>
                        <span class="fs-5 fw-bold text-neon">${formatCurrency(item.price * item.qty)}</span>
                    </div>
                </div>
                <div class="ms-3 text-end">
                    <button class="btn btn-sm btn-link text-danger text-decoration-none" onclick="CartLogic.removeItem(${index})">
                        <i class="bi bi-trash3 fs-5"></i>
                    </button>
                </div>
            </div>
        `).join('');

        this.updateSummary();
    },

    updateQty(index, change) {
        if (this.cartItems[index].qty + change < 1) return;
        this.cartItems[index].qty += change;
        this.saveCart();
        this.renderCart();
    },

    removeItem(index) {
        this.cartItems.splice(index, 1);
        this.saveCart();
        this.renderCart();
    },

    applyCoupon() {
        const codeInput = document.getElementById('couponCode');
        const code = codeInput.value.trim().toUpperCase();
        if (!code) return;

        const coupons = AppDB.getCoupons();
        const coupon = coupons.find(c => c.code === code);
        
        if (!coupon) {
            Toast.show('Invalid Coupon Code', 'error');
            return;
        }

        if (this.subtotal < coupon.minOrder) {
            Toast.show(`Minimum order value for this coupon is ${formatCurrency(coupon.minOrder)}`, 'warning');
            return;
        }

        this.appliedCoupon = coupon;
        Toast.show('Coupon applied successfully!', 'success');
        this.updateSummary();
    },

    updateSummary() {
        this.subtotal = this.cartItems.reduce((sum, item) => sum + (item.price * item.qty), 0);
        document.getElementById('summarySubtotal').textContent = formatCurrency(this.subtotal);
        
        let deliveryCost = this.subtotal > 0 ? this.delivery : 0;
        document.getElementById('summaryDelivery').textContent = formatCurrency(deliveryCost);

        if (this.appliedCoupon && this.subtotal >= this.appliedCoupon.minOrder) {
            if (this.appliedCoupon.discountType === 'percent') {
                this.discountValue = (this.subtotal * this.appliedCoupon.discountValue) / 100;
            } else {
                this.discountValue = this.appliedCoupon.discountValue;
            }
            document.getElementById('summaryDiscountRow').classList.remove('d-none');
            document.getElementById('summaryDiscount').textContent = `-${formatCurrency(this.discountValue)}`;
        } else {
            this.appliedCoupon = null;
            this.discountValue = 0;
            document.getElementById('summaryDiscountRow').classList.add('d-none');
        }

        const total = this.subtotal + deliveryCost - this.discountValue;
        document.getElementById('summaryTotal').textContent = formatCurrency(total < 0 ? 0 : total);
    },

    proceedToCheckout() {
        document.getElementById('cartContainer').style.display = 'none';
        document.getElementById('checkoutContainer').style.display = 'flex';
        
        // Move summary to right column of checkout
        const summaryCard = document.querySelector('.sticky-top');
        document.getElementById('checkoutSummaryCol').appendChild(summaryCard);
        document.getElementById('btnCheckout').style.display = 'none'; // hide checkout btn in summary
        document.getElementById('couponCode').disabled = true; // disable coupon changes

        this.renderAddresses();
    },

    renderAddresses() {
        const users = AppDB.getUsers();
        let u = users.find(x => x.id === this.session.userId);
        const container = document.getElementById('addressList');
        
        if (!u.address || u.address.length === 0) {
            container.innerHTML = `<p class="text-muted">No addresses saved. Please add one.</p>`;
            return;
        }

        if (!this.selectedAddressId) {
            this.selectedAddressId = 0; // Default first
        }

        container.innerHTML = u.address.map((addr, idx) => `
            <div class="col-md-6">
                <div class="glass-panel p-3 cursor-pointer ${this.selectedAddressId === idx ? 'border-neon' : ''}" onclick="CartLogic.selectAddress(${idx})" style="cursor: pointer;">
                    <div class="fw-bold mb-1">${addr.name} - ${addr.phone}</div>
                    <div class="text-muted small mb-2">${addr.address}<br>PIN: ${addr.pin}</div>
                    ${this.selectedAddressId === idx ? '<span class="badge bg-neon text-navy"><i class="bi bi-check2"></i> Selected</span>' : ''}
                </div>
            </div>
        `).join('');
        
        // Add specific style for selected
        const selectedPanels = document.querySelectorAll('.border-neon');
        selectedPanels.forEach(p => {
             p.style.borderColor = 'var(--ag-neon)';
             p.style.backgroundColor = 'rgba(6, 214, 160, 0.05)';
        });
    },

    selectAddress(idx) {
        this.selectedAddressId = idx;
        this.renderAddresses();
    },

    handleNewAddress(e) {
        e.preventDefault();
        const users = AppDB.getUsers();
        let u = users.find(x => x.id === this.session.userId);
        
        const newAddr = {
            name: document.getElementById('addrName').value,
            phone: document.getElementById('addrPhone').value,
            pin: document.getElementById('addrPin').value,
            address: document.getElementById('addrText').value
        };

        if(!u.address) u.address = [];
        u.address.push(newAddr);
        AppDB.set(DB_KEYS.USERS, users);
        
        this.selectedAddressId = u.address.length - 1; // select newly added
        
        // Close modal
        const modalEl = document.getElementById('addressModal');
        const modal = bootstrap.Modal.getInstance(modalEl);
        modal.hide();
        e.target.reset();
        
        Toast.show('Address added!', 'success');
        this.renderAddresses();
    },

    useLiveLocation() {
        const btn = document.getElementById('btnLiveLocation');
        if(!btn) return;
        
        btn.innerHTML = `<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Fetching GPS Location...`;
        btn.disabled = true;

        if (!navigator.geolocation) {
            Toast.show('Geolocation is not supported by your browser', 'error');
            this.resetLiveLocationBtn(btn);
            return;
        }

        navigator.geolocation.getCurrentPosition(async (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            try {
                // Free reverse geocoding via OpenStreetMap API
                const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
                const data = await response.json();
                
                if (data && data.address) {
                    const addr = data.address;
                    document.getElementById('addrPin').value = addr.postcode || '000000';
                    document.getElementById('addrText').value = data.display_name || 'Current Location';
                    Toast.show('Location detected automatically!', 'success');
                } else {
                    throw new Error("No specific address resolved");
                }
            } catch (err) {
                console.error(err);
                // Fallback Mock Address if API fails or offline
                document.getElementById('addrPin').value = 'MOCK22';
                document.getElementById('addrText').value = `GPS Coordinate Match (Lat: ${lat.toFixed(4)}, Lon: ${lon.toFixed(4)})`;
                Toast.show('Using approximate GPS location', 'info');
            }
            this.resetLiveLocationBtn(btn);
        }, (error) => {
            console.error('Geolocation Error:', error);
            Toast.show('Location access denied. Please enter manually.', 'warning');
            this.resetLiveLocationBtn(btn);
        }, { timeout: 10000 });
    },

    resetLiveLocationBtn(btn) {
        btn.innerHTML = `<i class="bi bi-geo-alt-fill me-2 fs-5"></i> Use My Current Location`;
        btn.disabled = false;
    },

    togglePaymentSection(radioEl) {
        // Hide all detail expansions first
        document.querySelectorAll('.payment-details').forEach(el => el.style.display = 'none');
        // Remove highlighting from all options
        document.querySelectorAll('.payment-option').forEach(el => el.classList.remove('bg-neon-transparent'));
        
        // Expand and highlight selected
        if (radioEl.checked) {
            const detailsDiv = document.getElementById('details-' + radioEl.id);
            if(detailsDiv) detailsDiv.style.display = 'block';
            
            const parentOption = radioEl.closest('.payment-option');
            if (parentOption) parentOption.classList.add('bg-neon-transparent');
        }
    },

    placeOrder() {
        if (this.selectedAddressId === null) {
            Toast.show('Please select a delivery address', 'warning');
            return;
        }
        
        const users = AppDB.getUsers();
        let u = users.find(x => x.id === this.session.userId);
        const address = u.address[this.selectedAddressId];
        
        const payMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
        const totalAmount = this.subtotal + (this.subtotal > 0 ? this.delivery : 0) - this.discountValue;

        const newOrder = {
            id: generateId().toUpperCase(),
            customerId: this.session.userId,
            items: this.cartItems,
            totalAmount: totalAmount,
            discount: this.discountValue,
            shippingAddress: address,
            paymentMethod: payMethod,
            status: 'placed',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        const orders = AppDB.getOrders();
        orders.push(newOrder);
        AppDB.set(DB_KEYS.ORDERS, orders);

        // Deduct stock
        const products = AppDB.getProducts();
        this.cartItems.forEach(item => {
            let p = products.find(prod => prod.id === item.productId);
            if(p && p.stock >= item.qty) {
                p.stock -= item.qty;
            }
        });
        AppDB.set(DB_KEYS.PRODUCTS, products);

        // Add to coupon usage
        if (this.appliedCoupon) {
            const coupons = AppDB.getCoupons();
            let cIndex = coupons.findIndex(c => c.id === this.appliedCoupon.id);
            if(cIndex !== -1) coupons[cIndex].usedCount++;
            AppDB.set(DB_KEYS.COUPONS, coupons);
        }

        // Clear Cart
        this.cartItems = [];
        this.saveCart();

        // Show Success UI
        document.getElementById('checkoutContainer').style.display = 'none';
        document.getElementById('successContainer').style.display = 'block';
        document.getElementById('successOrderId').textContent = newOrder.id;
    }
};

document.addEventListener('DOMContentLoaded', () => {
    CartLogic.init();
});
