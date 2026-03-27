import './style.css';
import { auth, db } from './src/firebase.js';
import { onAuthStateChanged, signOut } from "firebase/auth";
import { getDoc, doc } from 'firebase/firestore';

import { renderLogin } from './src/pages/login.js';
import { renderDashboard } from './src/pages/dashboard.js';
import { renderMenu } from './src/pages/menu.js';
import { renderFeedback } from './src/pages/feedback.js';
import { renderCustomers } from './src/pages/customers.js';
import { renderMembershipSetup } from './src/pages/membership_setup.js';
import { renderMembershipUsers } from './src/pages/membership_users.js';
import { renderAds } from './src/pages/ads.js';
import { renderAcademy } from './src/pages/academy.js';

const routes = [
  { path: '#/login', render: renderLogin, isPublic: true },
  { path: '#/', render: renderDashboard },
  { path: '#/menu', render: renderMenu },
  { path: '#/feedback', render: renderFeedback },
  { path: '#/customers', render: renderCustomers },
  { path: '#/membership-setup', render: renderMembershipSetup },
  { path: '#/membership-users', render: renderMembershipUsers },
  { path: '#/ads', render: renderAds },
  { path: '#/academy', render: renderAcademy }
];

function renderLayout(contentHtml) {
    const hash = window.location.hash || '#/';
    return `
      <div class="layout-wrapper">
         <aside class="sidebar" id="sidebar">
            <div class="sidebar-header">
                <div class="d-flex align-center gap-xs" style="margin-bottom:5px;">
                    <img src="/logo.png" style="height:32px; border-radius:4px;" onerror="this.style.display='none'">
                    <h2 style="color:var(--color-primary-maroon); font-weight:700; margin:0;">Satvic Kitchen</h2>
                </div>
                <div class="badge mt-sm bg-gold">Partner Network</div>
            </div>
            <nav class="sidebar-nav" style="overflow-y:auto;">
                <div class="text-muted" style="font-size:0.75rem; text-transform:uppercase; margin:10px 15px 5px; font-weight:bold;">Kitchen Core</div>
                <a class="nav-item ${hash === '#/' || hash === '' ? 'active' : ''}" href="#/">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:10px;"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg> Order Dispatcher
                </a>
                <a class="nav-item ${hash === '#/menu' ? 'active' : ''}" href="#/menu">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:10px;"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg> Menu Builder
                </a>
                
                <div class="text-muted" style="font-size:0.75rem; text-transform:uppercase; margin:20px 15px 5px; font-weight:bold;">Customer Relations</div>
                <a class="nav-item ${hash === '#/feedback' ? 'active' : ''}" href="#/feedback">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:10px;"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg> Feedbacks Inbox
                </a>
                <a class="nav-item ${hash === '#/customers' ? 'active' : ''}" href="#/customers">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:10px;"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg> Direct Physical Billing
                </a>

                <div class="text-muted" style="font-size:0.75rem; text-transform:uppercase; margin:20px 15px 5px; font-weight:bold;">Subscriptions</div>
                <a class="nav-item ${hash === '#/membership-setup' ? 'active' : ''}" href="#/membership-setup">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:10px;"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg> Config Plans
                </a>
                <a class="nav-item ${hash === '#/membership-users' ? 'active' : ''}" href="#/membership-users">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:10px;"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg> Active Members List
                </a>

                <div class="text-muted" style="font-size:0.75rem; text-transform:uppercase; margin:20px 15px 5px; font-weight:bold;">Branding & Training</div>
                <a class="nav-item ${hash === '#/ads' ? 'active' : ''}" href="#/ads">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:10px;"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg> Banners
                </a>
                <a class="nav-item ${hash === '#/academy' ? 'active' : ''}" href="#/academy">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:10px;"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg> Pocket Academy
                </a>
            </nav>
            <div class="sidebar-footer">
                <button id="logout-btn" class="btn-secondary w-100" style="display:flex; justify-content:center; align-items:center; gap:8px;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg> Clock Out
                </button>
            </div>
         </aside>
         <main class="main-content">
            <div class="d-flex justify-between align-center mb-md" style="padding-bottom:10px; border-bottom:1px solid var(--color-border);">
                <button class="mobile-menu-btn" onclick="document.getElementById('sidebar').classList.toggle('open')">☰ Menu</button>
                <h3 id="layout-partner-name" style="margin:0; font-weight:400; color:var(--color-text-main);">${window.partnerEntityName ? window.partnerEntityName + ' Terminal' : 'Satvic Partner Terminal'}</h3>
            </div>
            ${contentHtml}
         </main>
      </div>
    `;
}

document.addEventListener('DOMContentLoaded', () => {
    const app = document.getElementById('app');

    onAuthStateChanged(auth, async (user) => {
        window.currentPartnerUser = user;
        if(user) {
            try {
                const snap = await getDoc(doc(db, 'restaurants', user.uid));
                if(snap.exists()) {
                    window.partnerEntityName = snap.data().name;
                }
            } catch(e) {}
        } else {
            window.partnerEntityName = null;
        }
        handleRouting();
    });

    window.addEventListener('hashchange', handleRouting);

    function handleRouting() {
        const hash = window.location.hash || '#/';
        const route = routes.find(r => hash === r.path || hash.startsWith(r.path + '?'));
        
        if (!window.currentPartnerUser && (!route || !route.isPublic)) {
            window.location.hash = '#/login';
            return;
        }

        if (window.currentPartnerUser && hash === '#/login') {
            window.location.hash = '#/';
            return;
        }

        if (route) {
            if (route.isPublic) {
                app.innerHTML = "";
                route.render(app);
            } else {
                app.innerHTML = "";
                app.innerHTML = renderLayout('<div id="partner-content"></div>');
                if(typeof route.render === 'function') {
                    route.render(document.getElementById('partner-content'));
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
