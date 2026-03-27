import { db, auth } from '../firebase.js';
import { collection, query, where, onSnapshot, getDoc, doc, updateDoc } from 'firebase/firestore';

export async function renderBucket(container) {
    container.innerHTML = `
        <div class="mb-md">
            <h2 style="color:var(--color-primary-maroon);">Pickup Encampments</h2>
            <p class="text-muted" style="font-size:0.9rem;">Kitchens have marked these nodes ready for extraction. Secure the payload and ping the kitchen for handover verification.</p>
        </div>
        <div id="bucket-feed">Syncing with HQ database...</div>
    `;

    const q = query(collection(db, 'orders'), where("status", "in", ["ready_for_pickup", "partner_confirmation_pending"]));
    
    onSnapshot(q, async (snap) => {
        const feed = document.getElementById('bucket-feed');
        if(snap.empty) {
            feed.innerHTML = '<div class="card text-center text-muted" style="border:1px dashed #ccc;">No payloads ready for extraction network-wide.</div>';
            return;
        }

        const orders = [];
        snap.forEach(d => orders.push({ id: d.id, ...d.data() }));

        // Group by restaurant explicit requirement
        const grouped = {};
        for(let o of orders) {
            if(!grouped[o.restaurant_id]) {
                const restSnap = await getDoc(doc(db, 'restaurants', o.restaurant_id));
                grouped[o.restaurant_id] = {
                    name: restSnap.exists() ? restSnap.data().name : 'Unknown Node',
                    orders: []
                };
            }
            grouped[o.restaurant_id].orders.push(o);
        }

        let html = '';
        for(let rId in grouped) {
            const group = grouped[rId];
            html += `
                <div class="card mb-md p-0" style="border:1px solid var(--color-border); overflow:hidden; border-radius:8px;">
                    <h3 style="background:var(--color-cream-light); margin:0; padding:15px; border-bottom:1px solid #eee; color:var(--color-primary-maroon);">
                        ${group.name}
                    </h3>
                    <div style="padding:15px;">
                        ${group.orders.map(o => `
                            <div class="d-flex justify-between align-center mb-sm pb-sm" style="border-bottom:1px dashed #eee;">
                                <div>
                                    <b style="font-size:1.1rem;">Ticket ${o.id.substring(0,5).toUpperCase()}</b>
                                    <div class="text-muted" style="font-size:0.85rem; margin-top:2px;">[${o.items?.length||0} units] &rarr; ${o.delivery_address_town}</div>
                                    <div style="margin-top:5px;">
                                        ${(!o.payment_method || o.payment_method === 'cod') 
                                            ? '<span class="badge" style="background:var(--color-primary-maroon); color:white; font-size:0.75rem;">COLLECT CASH: ₹'+o.total_amount+'</span>' 
                                            : '<span class="badge" style="background:#4CAF50; color:white; font-size:0.75rem;">PRE-PAID (DO NOT COLLECT)</span>'}
                                    </div>
                                </div>
                                
                                ${o.status === 'ready_for_pickup' ? `
                                    <button class="btn-primary" style="padding:8px 15px; font-size:0.8rem; border-radius:4px;" onclick="takeOrder('${o.id}')">Yes, Payload Taken</button>
                                ` : `
                                    <div class="badge" style="background:#FF9800; color:white;">AWAITING KITCHEN</div>
                                `}
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        feed.innerHTML = html;
    });

    window.takeOrder = async (id) => {
        try {
            await updateDoc(doc(db, 'orders', id), {
                status: 'partner_confirmation_pending',
                driver_id: auth.currentUser.uid // explicitly bind this driver to the payload here
            });
            // System automatically updates UI via onSnapshot
        } catch(e) { alert(e.message); }
    };
}
