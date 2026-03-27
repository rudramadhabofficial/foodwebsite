import './style.css';
import { auth } from './src/firebase.js';
import { onAuthStateChanged, signOut } from "firebase/auth";

import { renderLogin } from './src/pages/login.js';
import { renderDashboard } from './src/pages/dashboard.js';
import { renderAddKitchen } from './src/pages/add_kitchen.js';
import { renderAddDriver } from './src/pages/add_driver.js';
import { renderRestaurants } from './src/pages/restaurants.js';
import { renderDrivers } from './src/pages/drivers.js';
import { renderMarketing } from './src/pages/marketing.js';
import { renderMoneyApprove } from './src/pages/money_approve.js';

const routes = [
  { path: '#/login', render: renderLogin, isPublic: true },
  { path: '#/', render: renderDashboard },
  { path: '#/add-kitchen', render: renderAddKitchen },
  { path: '#/add-driver', render: renderAddDriver },
  { path: '#/restaurants', render: renderRestaurants },
  { path: '#/drivers', render: renderDrivers },
  { path: '#/marketing', render: renderMarketing },
  { path: '#/money-approve', render: renderMoneyApprove }
];

function renderLayout(contentHtml) {
    return `
      <div class="layout-wrapper">
         <aside class="sidebar" id="sidebar">
            <div class="sidebar-header">
                <div class="d-flex align-center gap-xs" style="margin-bottom:5px;">
                    <img src="/logo.png" style="height:32px; border-radius:4px;" onerror="this.style.display='none'">
                    <h2 style="color:var(--color-primary-maroon); font-weight:700; margin:0;">Satvic Admin</h2>
                </div>
                <div class="badge mt-sm">HQ Portal</div>
            </div>
            <nav class="sidebar-nav">
                <div class="text-muted" style="font-size:0.75rem; text-transform:uppercase; margin:10px 15px 5px; font-weight:bold;">Overview</div>
                <a class="nav-item ${window.location.hash === '#/' || window.location.hash === '' ? 'active' : ''}" href="#/">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:10px;"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg> Dashboard
                </a>
                
                <div class="text-muted" style="font-size:0.75rem; text-transform:uppercase; margin:20px 15px 5px; font-weight:bold;">Network Registration</div>
                <a class="nav-item ${window.location.hash === '#/add-kitchen' ? 'active' : ''}" href="#/add-kitchen">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:10px;"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg> Register Kitchen/Seller
                </a>
                <a class="nav-item ${window.location.hash === '#/add-driver' ? 'active' : ''}" href="#/add-driver">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:10px;"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg> Register Driver
                </a>

                <div class="text-muted" style="font-size:0.75rem; text-transform:uppercase; margin:20px 15px 5px; font-weight:bold;">Databases</div>
                <a class="nav-item ${window.location.hash === '#/restaurants' ? 'active' : ''}" href="#/restaurants">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:10px;"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg> Kitchens Database
                </a>
                <a class="nav-item ${window.location.hash === '#/drivers' ? 'active' : ''}" href="#/drivers">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:10px;"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg> Pilots Database
                </a>

                <div class="text-muted" style="font-size:0.75rem; text-transform:uppercase; margin:20px 15px 5px; font-weight:bold;">Community</div>
                <a class="nav-item ${window.location.hash === '#/money-approve' ? 'active' : ''}" href="#/money-approve">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:10px;"><rect x="2" y="6" width="20" height="12" rx="2"></rect><circle cx="12" cy="12" r="2"></circle><path d="M6 12h.01M18 12h.01"></path></svg> Global Money Approval
                </a>
                <a class="nav-item ${window.location.hash === '#/marketing' ? 'active' : ''}" href="#/marketing">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:10px;"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg> Polls & Advertisements
                </a>
            </nav>
            <div class="sidebar-footer">
                <button id="logout-btn" class="btn-secondary w-100" style="display:flex; justify-content:center; align-items:center; gap:8px;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg> Sign Out
                </button>
            </div>
         </aside>
         <main class="main-content">
            <div class="d-flex justify-between align-center mb-md" style="padding-bottom:10px; border-bottom:1px solid var(--color-border);">
                <button class="mobile-menu-btn" onclick="document.getElementById('sidebar').classList.toggle('open')">☰ Menu</button>
                <h3 style="margin:0; font-weight:400; color:var(--color-text-main);">Satvic Taste Control Center</h3>
            </div>
            ${contentHtml}
         </main>
      </div>
    `;
}

document.addEventListener('DOMContentLoaded', () => {
    const app = document.getElementById('app');

    onAuthStateChanged(auth, (user) => {
        window.currentAdminUser = user;
        // Verify specifically for admin logic if needed, skipping for MVP simplicity
        handleRouting();
    });

    window.addEventListener('hashchange', handleRouting);

    function handleRouting() {
        const hash = window.location.hash || '#/';
        const route = routes.find(r => hash === r.path || hash.startsWith(r.path + '?'));
        
        if (!window.currentAdminUser && (!route || !route.isPublic)) {
            window.location.hash = '#/login';
            return;
        }

        if (window.currentAdminUser && hash === '#/login') {
            window.location.hash = '#/';
            return;
        }

        if (route) {
            if (route.isPublic) {
                app.innerHTML = "";
                route.render(app);
            } else {
                app.innerHTML = "";
                app.innerHTML = renderLayout('<div id="admin-content"></div>');
                if(typeof route.render === 'function') {
                    route.render(document.getElementById('admin-content'));
                }

                const logoutBtn = document.getElementById('logout-btn');
                if (logoutBtn) {
                    logoutBtn.addEventListener('click', async () => {
                        await signOut(auth);
                        window.location.hash = '#/login';
                    });
                }
            }
        }
    }
});
