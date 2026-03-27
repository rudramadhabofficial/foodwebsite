import './style.css';
import { auth, db } from './src/firebase.js';
import { onAuthStateChanged, signOut } from "firebase/auth";
import { collection, query, where, onSnapshot } from "firebase/firestore";

import { renderLogin } from './src/pages/login.js';
import { renderHome } from './src/pages/home.js';
import { renderRestaurant } from './src/pages/restaurant.js';
import { renderNotifications } from './src/pages/notifications.js';
import { renderProfile } from './src/pages/profile.js';
import { renderCart } from './src/pages/cart.js';
import { renderPolls } from './src/pages/polls.js';

const routes = [
    { path: '#/login', render: renderLogin, isPublic: true },
    { path: '#/', render: renderHome },
    { path: '#/restaurant', render: renderRestaurant },
    { path: '#/notifications', render: renderNotifications },
    { path: '#/profile', render: renderProfile },
    { path: '#/cart', render: renderCart },
    { path: '#/polls', render: renderPolls }
];

function renderLayout(contentHtml) {
    const hash = window.location.hash || '#/';
    return `
      <div class="layout-wrapper" style="flex-direction:column; padding-bottom:70px; background:#fff;">
         
         <header style="background:var(--color-primary-maroon); color:white; padding:15px 20px; display:flex; justify-content:space-between; align-items:center; position:sticky; top:0; z-index:100; box-shadow:0 2px 10px rgba(0,0,0,0.1);">
            <div class="d-flex align-center gap-xs">
                <img src="/logo.png" style="height:28px; border-radius:4px; box-shadow:0 0 5px rgba(255,255,255,0.5);" onerror="this.style.display='none'">
                <div style="font-family:'Lora', serif; font-size:1.3rem; font-weight:700; margin:0;">Satvic Taste</div>
            </div>
            <div class="d-flex gap-sm">
                <a href="#/notifications" style="color:white; position:relative;">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
                </a>
                <a href="#/cart" id="header-cart" style="color:white; position:relative;">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
                    <div id="header-green-dot" style="display:none; position:absolute; top:-2px; right:-5px; width:10px; height:10px; background:#4CAF50; border-radius:50%; border:2px solid var(--color-primary-maroon);"></div>
                </a>
            </div>
         </header>

         <main class="main-content" style="padding:15px; margin-left:0; width:100%; overflow-x:hidden; position:relative;">
            ${contentHtml}
            <!-- Floating Global Cart Button -->
            <a href="#/cart" id="global-float-cart" style="position:fixed; bottom:85px; right:20px; background:var(--color-accent-gold); color:var(--color-primary-maroon); width:60px; height:60px; border-radius:50%; display:flex; justify-content:center; align-items:center; box-shadow:0 4px 15px rgba(0,0,0,0.3); z-index:9999; text-decoration:none;">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
                <div id="cart-green-dot" style="display:none; position:absolute; top:12px; right:12px; width:12px; height:12px; background:#4CAF50; border-radius:50%; border:2px solid white;"></div>
            </a>
         </main>

         <!-- Mobile Bottom Navigation -->
         <nav style="position:fixed; bottom:0; left:0; width:100%; background:white; border-top:1px solid #eee; display:flex; justify-content:space-around; align-items:center; height:65px; z-index:1000; box-shadow:0 -2px 10px rgba(0,0,0,0.05);">
            <a href="#/" style="display:flex; flex-direction:column; align-items:center; text-decoration:none; color:${hash === '#/' || hash === '' ? 'var(--color-primary-maroon)' : '#888'};">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
                <span style="font-size:0.7rem; margin-top:4px;">Home</span>
            </a>
            <a href="#/polls" style="display:flex; flex-direction:column; align-items:center; text-decoration:none; color:${hash === '#/polls' ? 'var(--color-primary-maroon)' : '#888'};">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
                <span style="font-size:0.7rem; margin-top:4px;">Community</span>
            </a>
            <a href="#/profile" style="display:flex; flex-direction:column; align-items:center; text-decoration:none; color:${hash === '#/profile' ? 'var(--color-primary-maroon)' : '#888'};">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                <span style="font-size:0.7rem; margin-top:4px;">Profile</span>
            </a>
         </nav>
      </div>
    `;
}

document.addEventListener('DOMContentLoaded', () => {
    const app = document.getElementById('app');

    onAuthStateChanged(auth, (user) => {
        window.currentConsumerUser = user;
        handleRouting();
    });

    window.addEventListener('hashchange', handleRouting);

    function handleRouting() {
        const hash = window.location.hash || '#/';
        const route = routes.find(r => hash === r.path || hash.startsWith(r.path + '?'));
        
        // Consumer app requires login for mostly everything except home page discovery?
        // Wait, user exact plan: "1. First website ask for permission... 2. click -> open page... add to cart -> login (if not login)".
        // So Home and Restaurant are Public!

        const isPublicRoute = hash === '#/' || hash.startsWith('#/restaurant') || hash === '#/login' || hash === '#/cart' || hash === '#/polls';
        
        if (!window.currentConsumerUser && !isPublicRoute) {
            window.location.hash = '#/login';
            return;
        }

        if (route) {
            app.innerHTML = "";
            app.innerHTML = renderLayout('<div id="consumer-content"></div>');
            if(typeof route.render === 'function') {
                route.render(document.getElementById('consumer-content'));
            }
        }
        
        // Dynamic Notification Green Dot Logic mapped directly to physical delivery loops
        if(window.currentConsumerUser) {
            const dq = query(collection(db, 'orders'), where("consumer_id", "==", window.currentConsumerUser.uid), where("status", "==", "pending_user_acknowledgement"));
            onSnapshot(dq, (snap) => {
                const headDot = document.getElementById('header-green-dot');
                if(headDot) {
                    headDot.style.display = snap.size > 0 ? 'block' : 'none';
                    if(snap.size > 0) headDot.style.animation = 'pulse 2s infinite';
                }
            });
        }
    }
});
