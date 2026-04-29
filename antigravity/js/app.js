/**
 * app.js
 * Core data layer simulating a database using localStorage.
 * Handles initialization and seed data on first run.
 * Designed to be easily replaced by Azure Cosmos DB / Fetch calls later.
 */

const DB_KEYS = {
    USERS: 'ag_users',
    OWNERS: 'ag_owners',
    PRODUCTS: 'ag_products',
    ORDERS: 'ag_orders',
    COUPONS: 'ag_coupons',
};

const AppDB = {
    _init() {
        if (!localStorage.getItem('_ag_seeded_v2')) {
            // Clear old DB data to ensure clean state
            localStorage.clear();
            this._seedData();
            localStorage.setItem('_ag_seeded_v2', 'true');
            console.log("AntiGravity Platform Seeded (v2)");
        }
    },
    
    // Core CRUD
    get(key) {
        return JSON.parse(localStorage.getItem(key)) || [];
    },
    set(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    },
    
    // Specific Getters
    getUsers() { return this.get(DB_KEYS.USERS); },
    getOwners() { return this.get(DB_KEYS.OWNERS); },
    getProducts() { return this.get(DB_KEYS.PRODUCTS); },
    getOrders() { return this.get(DB_KEYS.ORDERS); },
    getCoupons() { return this.get(DB_KEYS.COUPONS); },
    
    // Seed Data
    _seedData() {
        const users = [
            { id: generateId(), name: 'Admin', email: 'admin@antigravity.com', password: btoa('Admin@123'), role: 'admin', address: [], wishlist: [], createdAt: new Date().toISOString() },
            { id: generateId(), name: 'John Doe', email: 'customer@antigravity.com', password: btoa('Customer@123'), role: 'customer', address: [{
                name: 'John Doe', phone: '1234567890', pin: '10001', address: '123 Pixel Street, Cyber City'
            }], wishlist: [], createdAt: new Date().toISOString() },
            // Add a few more users
            { id: generateId(), name: 'Jane Smith', email: 'jane@antigravity.com', password: btoa('Customer@123'), role: 'customer', address: [], wishlist: [], createdAt: new Date().toISOString() }
        ];

        const owners = [
            { id: generateId(), name: 'Tech Master', email: 'owner@antigravity.com', password: btoa('Owner@123'), shopName: 'Tech Haven', shopLogo: 'https://placehold.co/100x100/0a0e1a/06d6a0?text=TH', category: 'Electronics', status: 'active', createdAt: new Date().toISOString() },
            { id: generateId(), name: 'Style Guru', email: 'owner2@antigravity.com', password: btoa('Owner@123'), shopName: 'Style Street', shopLogo: 'https://placehold.co/100x100/0a0e1a/06d6a0?text=SS', category: 'Clothing', status: 'active', createdAt: new Date().toISOString() }
        ];

        const rawProducts = [
            // Electronics
            { id: '1', title: "Smartphone", price: 19999.0, category: "Electronics", keyword: "smartphone", desc: "Android smartphone" },
            { id: '2', title: "Laptop", price: 59999.0, category: "Electronics", keyword: "laptop", desc: "Powerful laptop" },
            { id: '3', title: "Headphones", price: 2999.0, category: "Electronics", keyword: "headphones", desc: "Noise cancelling" },
            { id: '4', title: "Smart Watch", price: 4999.0, category: "Electronics", keyword: "smartwatch", desc: "Fitness tracker" },
            { id: '5', title: "Bluetooth Speaker", price: 1999.0, category: "Electronics", keyword: "speaker", desc: "Portable speaker" },
            { id: '6', title: "Tablet", price: 15999.0, category: "Electronics", keyword: "tablet", desc: "10-inch display" },
            { id: '7', title: "Camera", price: 45999.0, category: "Electronics", keyword: "camera", desc: "DSLR camera" },
            // Clothing
            { id: '8', title: "T-Shirt", price: 499.0, category: "Clothing", keyword: "tshirt", desc: "Cotton t-shirt" },
            { id: '9', title: "Jeans", price: 1299.0, category: "Clothing", keyword: "jeans", desc: "Slim fit jeans" },
            { id: '10', title: "Jacket", price: 2499.0, category: "Clothing", keyword: "jacket", desc: "Winter jacket" },
            { id: '11', title: "Shirt", price: 999.0, category: "Clothing", keyword: "shirt", desc: "Formal shirt" },
            { id: '12', title: "Hoodie", price: 1499.0, category: "Clothing", keyword: "hoodie", desc: "Casual hoodie" },
            { id: '13', title: "Shorts", price: 799.0, category: "Clothing", keyword: "shorts", desc: "Comfort wear" },
            { id: '14', title: "Sweater", price: 1799.0, category: "Clothing", keyword: "sweater", desc: "Warm sweater" },
            // Footwear
            { id: '15', title: "Running Shoes", price: 2999.0, category: "Footwear", keyword: "shoes", desc: "Comfort running shoes" },
            { id: '16', title: "Sneakers", price: 2499.0, category: "Footwear", keyword: "sneakers", desc: "Stylish sneakers" },
            { id: '17', title: "Sandals", price: 999.0, category: "Footwear", keyword: "sandals", desc: "Daily wear" },
            { id: '18', title: "Formal Shoes", price: 3499.0, category: "Footwear", keyword: "shoes,formal", desc: "Office wear" },
            { id: '19', title: "Boots", price: 3999.0, category: "Footwear", keyword: "boots", desc: "Leather boots" },
            { id: '20', title: "Flip Flops", price: 499.0, category: "Footwear", keyword: "slippers", desc: "Casual wear" },
            { id: '21', title: "Sports Shoes", price: 2799.0, category: "Footwear", keyword: "sports,shoes", desc: "Gym shoes" },
            // Home
            { id: '22', title: "Chair", price: 1999.0, category: "Home", keyword: "chair", desc: "Comfort chair" },
            { id: '23', title: "Table", price: 2999.0, category: "Home", keyword: "table", desc: "Wooden table" },
            { id: '24', title: "Lamp", price: 999.0, category: "Home", keyword: "lamp", desc: "Night lamp" },
            { id: '25', title: "Fan", price: 2499.0, category: "Home", keyword: "fan", desc: "Ceiling fan" },
            { id: '26', title: "Bed Sheet", price: 799.0, category: "Home", keyword: "bedsheet", desc: "Soft bedsheet" },
            { id: '27', title: "Sofa", price: 15999.0, category: "Home", keyword: "sofa", desc: "Luxury sofa" },
            { id: '28', title: "Curtains", price: 1299.0, category: "Home", keyword: "curtain", desc: "Window curtains" },
            // Beauty
            { id: '29', title: "Face Wash", price: 299.0, category: "Beauty", keyword: "facewash", desc: "Skin care" },
            { id: '30', title: "Perfume", price: 999.0, category: "Beauty", keyword: "perfume", desc: "Fragrance" },
            { id: '31', title: "Lipstick", price: 499.0, category: "Beauty", keyword: "lipstick", desc: "Makeup" },
            { id: '32', title: "Foundation", price: 899.0, category: "Beauty", keyword: "foundation", desc: "Base makeup" },
            { id: '33', title: "Shampoo", price: 399.0, category: "Beauty", keyword: "shampoo", desc: "Hair care" },
            { id: '34', title: "Conditioner", price: 399.0, category: "Beauty", keyword: "conditioner", desc: "Hair smooth" },
            { id: '35', title: "Face Cream", price: 599.0, category: "Beauty", keyword: "cream", desc: "Moisturizer" },
            // Sports
            { id: '36', title: "Football", price: 799.0, category: "Sports", keyword: "football", desc: "Outdoor play" },
            { id: '37', title: "Cricket Bat", price: 1499.0, category: "Sports", keyword: "cricket,bat", desc: "Wooden bat" },
            { id: '38', title: "Tennis Racket", price: 1999.0, category: "Sports", keyword: "tennis,racket", desc: "Professional racket" },
            { id: '39', title: "Gym Gloves", price: 499.0, category: "Sports", keyword: "gloves", desc: "Workout gloves" },
            { id: '40', title: "Yoga Mat", price: 999.0, category: "Sports", keyword: "yoga,mat", desc: "Exercise mat" },
            { id: '41', title: "Dumbbells", price: 1999.0, category: "Sports", keyword: "dumbbell", desc: "Fitness weights" },
            { id: '42', title: "Skipping Rope", price: 299.0, category: "Sports", keyword: "rope", desc: "Cardio exercise" },
            // Books
            { id: '43', title: "Java Programming", price: 599.0, category: "Books", keyword: "book,java", desc: "Learn Java" },
            { id: '44', title: "Kotlin Guide", price: 699.0, category: "Books", keyword: "book,kotlin", desc: "Android Kotlin" },
            { id: '45', title: "Data Structures", price: 799.0, category: "Books", keyword: "book,data", desc: "DSA concepts" },
            { id: '46', title: "Machine Learning", price: 999.0, category: "Books", keyword: "book,ml", desc: "ML basics" },
            { id: '47', title: "AI Basics", price: 899.0, category: "Books", keyword: "book,ai", desc: "Intro to AI" },
            { id: '48', title: "Web Development", price: 699.0, category: "Books", keyword: "book,web", desc: "HTML CSS JS" },
            { id: '49', title: "Python Programming", price: 649.0, category: "Books", keyword: "book,python", desc: "Learn Python" }
        ];

        const products = rawProducts.map(p => {
            const mrp = Math.round(p.price * 1.25); // 25% markup for MRP to show discount
            return {
                id: p.id,
                ownerId: owners[0].id,
                title: p.title,
                description: p.desc,
                price: p.price,
                mrp: mrp,
                discount: Math.floor(((mrp - p.price) / mrp) * 100),
                images: [`https://loremflickr.com/500/500/${p.keyword}?random=${p.id}`, `https://loremflickr.com/500/500/${p.keyword}?random=${p.id}b`],
                category: p.category,
                subcategory: '',
                stock: 50,
                sizes: (p.category === 'Clothing' || p.category === 'Footwear') ? ['S', 'M', 'L', 'XL'] : [],
                colors: [],
                tags: [p.category.toLowerCase(), p.keyword.split(',')[0]],
                rating: (4 + Math.random()).toFixed(1),
                reviews: [],
                status: 'active',
                createdAt: new Date().toISOString()
            };
        });

        const coupons = [
            { id: generateId(), code: 'SAVE10', discountType: 'percent', discountValue: 10, minOrder: 500, expiryDate: '2030-12-31', usageLimit: 1000, usedCount: 0 },
            { id: generateId(), code: 'FLAT200', discountType: 'flat', discountValue: 200, minOrder: 1000, expiryDate: '2030-12-31', usageLimit: 500, usedCount: 0 }
        ];

        this.set(DB_KEYS.USERS, users);
        this.set(DB_KEYS.OWNERS, owners);
        this.set(DB_KEYS.PRODUCTS, products);
        this.set(DB_KEYS.ORDERS, []); // Empty initially, can seed later if needed
        this.set(DB_KEYS.COUPONS, coupons);
    }
};

// Wait for all scripts to load before initializing data (fixes missing shared.js functions)
document.addEventListener('DOMContentLoaded', () => {
    AppDB._init();
});
