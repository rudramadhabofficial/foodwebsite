import { auth, db } from '../firebase.js';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, onSnapshot } from 'firebase/firestore';

export async function renderMembership(container) {
    let containerHtml = `
        <div class="d-flex justify-between align-center mb-lg">
            <h2>Memberships & Branding</h2>
            <p class="text-muted">Create meal plans, manage active subscribers, and upload your profile banners.</p>
        </div>

        <div class="grid-2">
            <!-- Memberships Planner -->
            <div>
                <div class="card mb-md" style="border-top: 4px solid var(--color-primary-maroon);">
                    <h3 class="card-header">Create Meal Plan</h3>
                    <form id="plan-form">
                        <div class="input-group">
                            <label>Plan Title</label>
                            <input type="text" id="m-title" class="input-control" placeholder="15-Day Satvik Tiffin" required>
                        </div>
                        <div class="input-group" style="background:var(--color-cream-light); padding:10px; border-radius:4px;">
                    <label>Module Setup (Add Items Dynamically)</label>
                    <div class="d-flex gap-sm mb-xs">
                        <input type="text" id="i-item-name" class="input-control" placeholder="Item Name (e.g. 1 Bowl Dal)" style="flex:2;">
                        <input type="number" id="i-item-price" class="input-control" placeholder="Your Base Cut (₹)" style="flex:1;">
                        <button type="button" class="btn-secondary" onclick="addMemItem()">Add to Module</button>
                    </div>
                    <div class="text-muted" style="font-size:0.8rem;">System mathematically enforces 20% Platform Margin to the Consumer Listing.</div>
                    <div id="item-list-container" class="mt-sm d-none" style="background:white; border:1px solid #ccc; border-radius:4px; padding:10px;">
                        <ul id="dynamic-item-list" style="margin:0; padding-left:15px; font-size:0.9rem;"></ul>
                    </div>
                </div><p class="text-muted" style="font-size:0.75rem;">Prices represent the daily value. Members multiplied by 30 days upfront.</p>
                        </div>
                        <button type="submit" class="btn-primary w-100">Publish Plan</button>
                    </form>
                </div>
                
                <div class="card">
                    <h4 class="mb-sm">Active Subscribers Requests</h4>
                    <div id="subs-list">Loading...</div>
                </div>
            </div>

            <!-- Profile Branding & Academy -->
            <div>
                <div class="card mb-md" style="border-top: 4px solid var(--color-accent-gold);">
                    <h3 class="card-header">Storefront Branding</h3>
                    <div class="input-group">
                        <label>Menu Banner Ad (Cloudinary URL)</label>
                        <input type="url" id="ad-url" class="input-control" placeholder="https://res.cloudinary.../banner.jpg">
                    </div>
                    <button class="btn-gold w-100" onclick="saveBanner()">Apply Banner to Consumer App</button>
                    <p class="text-muted mt-sm" style="font-size:0.8rem;">This banner displays at the bottom of your specific kitchen menu.</p>
                </div>

                <div class="card">
                    <h3 class="card-header">Pocket Academy</h3>
                    <div class="d-flex align-center gap-sm" style="background:var(--color-bg-primary); padding:15px; border-radius:8px;">
                        <span style="font-size:2rem;">🎓</span>
                        <div>
                            <h4 style="margin:0;">Hygiene Maintenance 101</h4>
                            <a href="#" class="text-muted" style="font-size:0.9rem;">Watch Required Video</a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    container.innerHTML = containerHtml;

    const uid = auth.currentUser.uid;

    let currentPlanItems = [];

    window.addMemItem = () => {
        const name = document.getElementById('i-item-name').value;
        const basePrice = parseFloat(document.getElementById('i-item-price').value);
        if(!name || !basePrice) return;
        
        const finalPrice = Math.round(basePrice * 1.20); // 20% system cut injected
        currentPlanItems.push({ name, price: finalPrice, partner_cut: basePrice });
        
        document.getElementById('i-item-name').value = '';
        document.getElementById('i-item-price').value = '';
        renderPlanItems();
    };

    window.removeMemItem = (idx) => {
        currentPlanItems.splice(idx, 1);
        renderPlanItems();
    };

    function renderPlanItems() {
        const cont = document.getElementById('item-list-container');
        const ul = document.getElementById('dynamic-item-list');
        if(currentPlanItems.length === 0) {
            cont.classList.add('d-none');
            return;
        }
        cont.classList.remove('d-none');
        ul.innerHTML = currentPlanItems.map((i, idx) => `
            <li class="d-flex justify-between align-center mb-xs">
                <span><b>${i.name}</b> (Base: ₹${i.partner_cut} -> Final List: ₹${i.price})</span>
                <button type="button" class="btn-secondary" style="padding:2px 6px; font-size:0.75rem; color:red; border-color:red;" onclick="removeMemItem(${idx})">Drop</button>
            </li>
        `).join('');
    }

    document.getElementById('plan-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        if(currentPlanItems.length === 0) return alert("Architecture requires at least 1 module to deploy.");
        
        try {
            await addDoc(collection(db, 'memberships'), {
                restaurant_id: uid,
                plan_name: document.getElementById('m-title').value,
                items: currentPlanItems,
                active: true,
                created_at: new Date().toISOString()
            });
            alert("Modular Membership Plan Deployed!");
            e.target.reset();
            currentPlanItems = [];
            renderPlanItems();
        } catch(err) { alert(err.message); }
    });

    window.saveBanner = async () => {
        const url = document.getElementById('ad-url').value;
        if(!url) return;
        try {
            await updateDoc(doc(db, 'restaurants', uid), { profile_banner: url });
            alert("Banner updated globally!");
        } catch(err) { alert(err.message); }
    }

    // Subs List Loader
    const qq = query(collection(db, 'membership_queries'), where("restaurant_id", "==", uid), where("status", "==", "pending_partner"));
    onSnapshot(qq, (snap) => {
        const subsBox = document.getElementById('subs-list');
        if(snap.empty) {
            subsBox.innerHTML = '<p class="text-muted text-center" style="font-size:0.9rem;">No active modification queries.</p>';
            return;
        }
        let hs = '';
        snap.forEach(d => {
            const qData = d.data();
            hs += `
                <div class="mb-sm pb-sm" style="border-bottom:1px solid var(--color-border);">
                    <div class="d-flex justify-between mb-xs">
                        <b>User UID: ${qData.consumer_id.substring(0,8)}...</b>
                        <span class="badge bg-gold">Mod Req.</span>
                    </div>
                    <p style="font-size:0.85rem; margin-bottom:10px;">Message: "${qData.query}"</p>
                    <div class="d-flex gap-xs mb-sm">
                        <input type="number" id="nq-${d.id}" class="input-control" placeholder="New Daily Deduct (₹)" style="flex:1;">
                    </div>
                    <div class="d-flex gap-sm">
                        <button class="btn-primary w-100" style="padding:4px; font-size:0.8rem;" onclick="processQuery('${d.id}', '${qData.membership_id}', true)">Propose Value to User</button>
                        <button class="btn-secondary w-100" style="padding:4px; font-size:0.8rem;" onclick="processQuery('${d.id}', '${qData.membership_id}', false)">Deny</button>
                    </div>
                </div>
            `;
        });
        subsBox.innerHTML = hs;
    });

    window.processQuery = async (queryId, membershipId, isApprove) => {
        try {
            if(isApprove) {
                const newMath = document.getElementById(`nq-${queryId}`).value;
                if(!newMath || parseFloat(newMath) < 0) return alert("Valid credit parameter required to propose blueprint change.");
                
                // Switch status to User Approval and append the proposed integer
                await updateDoc(doc(db, 'membership_queries', queryId), { 
                    status: 'pending_user_approval',
                    proposed_deduction: parseFloat(newMath)
                });
                alert("Proposal pushed securely to Consumer Network. Awaiting User authorization to lock contract.");
            } else {
                await updateDoc(doc(db, 'membership_queries', queryId), { status: 'denied' });
                alert("Query rejected.");
            }
        } catch(e) { alert(e.message); }
    };
}
