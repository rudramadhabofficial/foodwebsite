import './style.css';
import { auth, db } from './src/firebase.js';
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";

import { renderLogin } from './src/pages/login.js';
import { renderBucket } from './src/pages/bucket.js';
import { renderDelivery } from './src/pages/delivery.js';
import { renderScanner } from './src/pages/scanner.js';

const routes = [
    { path: '#/login', render: renderLogin, isPublic: true },
    { path: '#/', render: renderBucket },
    { path: '#/delivery', render: renderDelivery },
    { path: '#/scanner', render: renderScanner }
];

function renderLayout(contentHtml) {
    const hash = window.location.hash || '#/';
    return `
      <div class="layout-wrapper" style="flex-direction:column; padding-bottom:70px; background:#f4f4f9;">
         
         <header style="background:var(--color-text-main); color:white; padding:15px 20px; display:flex; justify-content:space-between; align-items:center; position:sticky; top:0; z-index:100; box-shadow:0 2px 10px rgba(0,0,0,0.2);">
            <div class="d-flex align-center gap-xs">
                <img src="/logo.png" style="height:28px; border-radius:4px; box-shadow:0 0 5px rgba(0,0,0,0.5);" onerror="this.style.display='none'">
                <div style="font-family:'Outfit', sans-serif; font-size:1.2rem; font-weight:700; margin:0;" id="driver-id-label">Satvic Fleet</div>
            </div>
            <div class="d-flex align-center gap-sm">
                <div id="driver-wallet-badge" class="badge d-none" style="background:var(--color-accent-gold); color:var(--color-primary-maroon); font-weight:bold;">₹0</div>
                <button id="logout-btn" style="background:transparent; border:none; color:white;">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                </button>
            </div>
         </header>

         <main class="main-content" style="padding:15px; margin-left:0; width:100%; overflow-x:hidden;">
            ${contentHtml}
         </main>

         <!-- Mobile Bottom Navigation (Driver Tactical Interface) -->
         <nav style="position:fixed; bottom:0; left:0; width:100%; background:white; border-top:1px solid #ddd; display:flex; justify-content:space-around; align-items:center; height:65px; z-index:1000; box-shadow:0 -4px 15px rgba(0,0,0,0.1);">
            <a href="#/" style="display:flex; flex-direction:column; align-items:center; text-decoration:none; color:${hash === '#/' || hash === '' ? 'var(--color-primary-maroon)' : '#888'};">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
                <span style="font-size:0.7rem; margin-top:4px; font-weight:bold;">Pickup Que</span>
            </a>
            <a href="#/delivery" style="display:flex; flex-direction:column; align-items:center; text-decoration:none; color:${hash === '#/delivery' ? 'var(--color-primary-maroon)' : '#888'};">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                <span style="font-size:0.7rem; margin-top:4px; font-weight:bold;">Routing</span>
            </a>
            <a href="#/scanner" style="display:flex; flex-direction:column; align-items:center; text-decoration:none; color:${hash === '#/scanner' ? 'var(--color-primary-maroon)' : '#888'};">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg>
                <span style="font-size:0.7rem; margin-top:4px; font-weight:bold;">Finalize</span>
            </a>
         </nav>
      </div>
    `;
}

document.addEventListener('DOMContentLoaded', () => {
    const app = document.getElementById('app');

    onAuthStateChanged(auth, (user) => {
        window.currentDriverUser = user;
        handleRouting();
    });

    window.addEventListener('hashchange', handleRouting);

    function handleRouting() {
        const hash = window.location.hash || '#/';
        const route = routes.find(r => hash === r.path || hash.startsWith(r.path + '?'));
        
        if (!window.currentDriverUser && (!route || !route.isPublic)) {
            window.location.hash = '#/login';
            return;
        }

        if (window.currentDriverUser && hash === '#/login') {
            window.location.hash = '#/';
            return;
        }

        if (route) {
            if (route.isPublic) {
                app.innerHTML = "";
                route.render(app);
            } else {
                app.innerHTML = "";
                app.innerHTML = renderLayout('<div id="driver-content"></div>');
                if(typeof route.render === 'function') {
                    route.render(document.getElementById('driver-content'));
                }

                const logoutBtn = document.getElementById('logout-btn');
                if (logoutBtn) {
                    logoutBtn.addEventListener('click', async () => {
                        await signOut(auth);
                        window.location.hash = '#/login';
                    });
                }
                
                // Real-Time Identity Sync
                if(window.currentDriverUser) {
                    onSnapshot(doc(db, 'users', window.currentDriverUser.uid), (snap) => {
                        if(snap.exists()) {
                            const data = snap.data();
                            document.getElementById('driver-id-label').innerText = data.name ? data.name.split(' ')[0] : 'Pilot';
                            const wBadge = document.getElementById('driver-wallet-badge');
                            wBadge.classList.remove('d-none');
                            wBadge.innerText = '₹' + (data.credits || 0); // Using credits for driver payouts based on existing schema
                        }
                    });
                }
            }
        }
    }
});
