/**
 * auth.js
 * Handles login, registration, session management, and role-based redirects.
 */

const SESSION_KEY = 'ag_session';

const Auth = {
    login(email, password) {
        const hashedPwd = btoa(password); // Simple hash for demo
        
        // Check Admin
        const admins = AppDB.getUsers().filter(u => u.role === 'admin');
        let user = admins.find(u => u.email === email && u.password === hashedPwd);
        
        if (!user) {
            // Check Owners
            const owners = AppDB.getOwners();
            user = owners.find(o => o.email === email && o.password === hashedPwd);
            if (user) {
                if (user.status !== 'active') {
                    throw new Error("Owner account is not active. Please contact admin.");
                }
                user.role = 'owner'; // Force role property for session
            }
        }
        
        if (!user) {
            // Check Customers
            const reqUsers = AppDB.getUsers().filter(u => u.role === 'customer');
            user = reqUsers.find(u => u.email === email && u.password === hashedPwd);
            if(user) {
                 user.role = 'customer';
            }
        }
        
        if (!user) {
            throw new Error("Invalid email or password");
        }

        const session = {
            userId: user.id,
            role: user.role,
            name: user.name || user.shopName,
            token: btoa(user.id + Date.now()), // Dummy token
            expiresAt: Date.now() + 24 * 60 * 60 * 1000 // 24h
        };
        
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
        return session;
    },
    
    registerCustomer(name, email, password) {
        const users = AppDB.getUsers();
        if (users.find(u => u.email === email)) {
            throw new Error("Email already exists");
        }
        
        const newUser = {
            id: generateId(),
            name,
            email,
            password: btoa(password),
            role: 'customer',
            address: [],
            wishlist: [],
            createdAt: new Date().toISOString()
        };
        
        users.push(newUser);
        AppDB.set(DB_KEYS.USERS, users);
        return true;
    },

    registerOwner(shopName, ownerName, email, password, category) {
        const owners = AppDB.getOwners();
        if (owners.find(o => o.email === email)) {
            throw new Error("Email already exists");
        }
        
        const newOwner = {
            id: generateId(),
            name: ownerName,
            email,
            password: btoa(password),
            shopName,
            shopLogo: `https://placehold.co/100x100/0a0e1a/06d6a0?text=${shopName.charAt(0)}`,
            category,
            status: 'pending',
            createdAt: new Date().toISOString()
        };
        
        owners.push(newOwner);
        AppDB.set(DB_KEYS.OWNERS, owners);
        return true; // Requires admin approval
    },
    
    logout() {
        const urlStr = window.location.pathname;
        const isAdmin = urlStr.includes('admin');
        localStorage.removeItem(SESSION_KEY);
        window.location.href = isAdmin ? 'admin-login.html' : 'login.html';
    },
    
    getSession() {
        const sessionStr = localStorage.getItem(SESSION_KEY);
        if (!sessionStr) return null;
        
        const session = JSON.parse(sessionStr);
        if (Date.now() > session.expiresAt) {
            this.logout();
            return null;
        }
        return session;
    },
    
    requireRole(role) {
        const session = this.getSession();
        if (!session || session.role !== role) {
            window.location.href = 'login.html';
        }
        return session;
    },

    redirectIfLoggedIn() {
        const session = this.getSession();
        if (session) {
            if (session.role === 'admin') window.location.href = 'admin.html';
            else if (session.role === 'owner') window.location.href = 'owner.html';
            else window.location.href = 'index.html';
        }
    }
};
