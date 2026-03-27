import { db, auth } from '../firebase.js';
import { collection, query, where, onSnapshot, doc, updateDoc, addDoc } from 'firebase/firestore';

export async function renderDelivery(container) {
    container.innerHTML = `
        <div class="mb-md">
            <h2 style="color:var(--color-primary-maroon);">Route Navigation</h2>
            <p class="text-muted" style="font-size:0.9rem;">Payloads physically secured. Proceed to waypoints and ping arrival.</p>
        </div>

        <div id="route-loader" style="height:150px; background:var(--color-bg-primary); border-radius:8px; display:flex; flex-direction:column; align-items:center; justify-content:center; border:1px solid var(--color-border); margin-bottom:20px; position:relative; overflow:hidden;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary-maroon)" stroke-width="2" style="margin-bottom:5px;"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
            <div style="font-size:0.85rem; color:var(--color-text-main); font-weight:bold;">Satellite Route Active</div>
            <div style="font-size:0.75rem;" class="text-muted">Optimizing delivery paths...</div>
        </div>

        <div id="delivery-feed">Connecting...</div>
    `;

    const q = query(
        collection(db, 'orders'), 
        where("status", "==", "out_for_delivery"),
        where("driver_id", "==", auth.currentUser.uid)
    );
    
    onSnapshot(q, (snap) => {
        const feed = document.getElementById('delivery-feed');
        if(snap.empty) {
            feed.innerHTML = '<div class="card text-center text-muted" style="border:1px dashed #ccc;">No payloads currently in transit.</div>';
            return;
        }

        const orders = [];
        snap.forEach(d => orders.push({ id: d.id, ...d.data() }));

        // Group by exact address literal string as per prompt "same addresses will be make a bunch"
        const grouped = {};
        for(let o of orders) {
            const addr = o.delivery_address || 'Unspecified Target';
            if(!grouped[addr]) grouped[addr] = [];
            grouped[addr].push(o);
        }

        let html = '';
        for(let addr in grouped) {
            html += `
                <div class="card mb-md p-0" style="border:1px solid var(--color-accent-gold); overflow:hidden; border-radius:8px;">
                    <div class="d-flex gap-sm align-center" style="background:var(--color-cream-light); padding:15px; border-bottom:1px solid #eee;">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent-gold)" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                        <h4 style="margin:0; font-size:1.05rem;">${addr}</h4>
                    </div>
                    <div style="padding:15px;">
                        ${grouped[addr].map(o => `
                            <div class="d-flex justify-between align-center mb-sm pb-sm" style="border-bottom:1px dashed #eee;">
                                <div>
                                    <b style="font-size:1.1rem;">Ticket ${o.id.substring(0,5).toUpperCase()}</b>
                                    <div class="text-muted" style="font-size:0.85rem;">[${o.items.length} units] ₹${o.total_amount} (${o.payment_method.toUpperCase()})</div>
                                </div>
                                <button class="btn-primary" style="padding:8px 15px; font-size:0.8rem; border-radius:4px; background:#4CAF50; border-color:#4CAF50;" onclick="reachDestination('${o.id}', '${o.consumer_id}')">Yes, Reached Target</button>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        feed.innerHTML = html;
    });

    window.reachDestination = async (orderId, targetUid) => {
        try {
            await updateDoc(doc(db, 'orders', orderId), { status: 'arrived' });
            
            // Explicit requirement: Ping user
            await addDoc(collection(db, 'notifications'), {
                target_uid: targetUid,
                type: 'driver_arrived',
                message: `Pilot physically reached your perimeter with Ticket ${orderId.substring(0,5).toUpperCase()}. Please prep for handover.`,
                is_read: false,
                created_at: new Date().toISOString()
            });
            // Snapshot handles UI removal
        } catch(e) { alert(e.message); }
    };
}
