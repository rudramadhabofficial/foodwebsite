import { auth, db } from '../firebase.js';
import { collection, query, where, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';

export async function renderMembershipSetup(container) {
    container.innerHTML = `
        <div class="d-flex justify-between align-center mb-lg">
            <div>
                <h2>Subscription Architecture Engine</h2>
                <p class="text-muted">Design recurring meal plans. Consumers map these to their profiles.</p>
            </div>
        </div>

        <div class="grid-2">
            <div class="card" style="border-top: 4px solid var(--color-primary-maroon);">
                <h3 class="mb-sm">Compile New Plan</h3>
                <form id="plan-form">
                    <div class="input-group">
                        <label>Architecture Name</label>
                        <input type="text" id="m-title" class="input-control" placeholder="15-Day Ultimate Satvik Node" required>
                    </div>
                    <div class="input-group" style="background:var(--color-cream-light); padding:10px; border-radius:4px;">
                        <label>Module Setup (Add Items Dynamically)</label>
                        <div class="d-flex gap-sm mb-xs">
                            <input type="text" id="i-item-name" class="input-control" placeholder="Item Name (e.g. 1 Bowl Dal)" style="flex:2;">
                            <input type="number" id="i-item-price" class="input-control" placeholder="Your Base Cut (₹)" style="flex:1;">
                            <button type="button" class="btn-secondary" onclick="addMemItem()">Add to Module</button>
                        </div>
                        <div class="text-muted" style="font-size:0.8rem;">System mathematically enforces 20% Platform Margin to the Consumer's Final Blueprint Total.</div>
                        <div id="item-list-container" class="mt-sm d-none" style="background:white; border:1px solid #ccc; border-radius:4px; padding:10px;">
                            <ul id="dynamic-item-list" style="margin:0; padding-left:15px; font-size:0.9rem;"></ul>
                        </div>
                    </div>
                    <button type="submit" class="btn-primary w-100 mt-md" style="padding:12px;">Publish Plan to Network</button>
                </form>
            </div>
            
            <div>
                <h3 class="mb-sm">Active Subscription Blueprints</h3>
                <div id="plans-list">Loading blueprints...</div>
            </div>
        </div>
    `;

    const uid = auth.currentUser.uid;

    async function fetchPlans() {
        const q = query(collection(db, 'memberships'), where("restaurant_id", "==", uid));
        const snap = await getDocs(q);
        const plans = [];
        snap.forEach(d => plans.push({ id: d.id, ...d.data() }));

        const list = document.getElementById('plans-list');
        if(plans.length === 0) {
            list.innerHTML = '<p class="text-muted card text-center">No blueprints configured yet.</p>';
            return;
        }

        list.innerHTML = plans.map(p => `
            <div class="card mb-sm" style="border-left: 4px solid var(--color-accent-gold);">
                <div class="d-flex justify-between align-center mb-xs">
                    <h4 style="margin:0;">${p.plan_name}</h4>
                    <span class="badge bg-gold">₹${p.price}</span>
                </div>
                <p class="text-muted" style="font-size:0.85rem; margin-bottom:10px;">${p.items ? p.items.map(i => i.name + ' (₹' + i.price + ')').join(', ') : 'Legacy Framework'}</p>
                <button class="btn-secondary w-100" style="padding:6px; font-size:0.85rem; color:#F44336; border-color:#F44336;" onclick="deletePlan('${p.id}')">Deactivate Framework</button>
            </div>
        `).join('');
    }

    fetchPlans();

    let currentPlanItems = [];

    window.addMemItem = () => {
        const name = document.getElementById('i-item-name').value;
        const basePrice = parseFloat(document.getElementById('i-item-price').value);
        if(!name || !basePrice) return;
        
        currentPlanItems.push({ name, price: basePrice });
        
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
                <span><b>${i.name}</b> (Base Allocation: ₹${i.price}/day)</span>
                <button type="button" class="btn-secondary" style="padding:2px 6px; font-size:0.75rem; color:red; border-color:red;" onclick="removeMemItem(${idx})">Drop</button>
            </li>
        `).join('');
    }

    document.getElementById('plan-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        if(currentPlanItems.length === 0) return alert("Architecture requires at least 1 module to deploy.");
        
        const btn = e.target.querySelector('button');
        btn.innerText = "Publishing Blueprint...";

        try {
            await addDoc(collection(db, 'memberships'), {
                restaurant_id: uid,
                plan_name: document.getElementById('m-title').value,
                items: currentPlanItems,
                active: true,
                created_at: new Date().toISOString()
            });
            alert("Framework Deployed Success!");
            e.target.reset();
            currentPlanItems = [];
            renderPlanItems();
            fetchPlans();
            btn.innerText = "Publish Plan to Network";
        } catch(err) { 
            alert(err.message); 
            btn.innerText = "Publish Plan to Network";
        }
    });

    window.deletePlan = async (id) => {
        if(confirm("Permanent network deletion of this subscription blueprint? Current subscribers will be orphaned.")) {
            await deleteDoc(doc(db, 'memberships', id));
            fetchPlans();
        }
    };
}
