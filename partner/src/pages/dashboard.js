import { auth, db } from '../firebase.js';
import { collection, query, where, onSnapshot, updateDoc, doc, addDoc, getDocs, getDoc } from 'firebase/firestore';

export async function renderDashboard(container) {
    container.innerHTML = `
        <div class="d-flex justify-between align-center mb-lg">
            <div>
                <h2>Live Order Dispatcher</h2>
                <p class="text-muted">Strict adherence to the 4-phase dispatch protocol required.</p>
            </div>
        </div>

        <div class="grid-2">
            <!-- Regular Orders Column -->
            <div style="grid-column: span 2;">
                <h3 class="mb-sm text-center" style="background:var(--color-cream-light); padding:10px; border-radius:4px;">Incoming Orders & Scheduled Drops</h3>
                <div id="regular-orders">Executing logistics sync...</div>
            </div>
        </div>
    `;

    const uid = auth.currentUser.uid;
    
    // Lazy Cron: Generate Today's Membership Drops dynamically
    async function executeDailyMembershipDrops() {
        try {
            const todayStr = new Date().toISOString().split('T')[0];
            const mq = query(collection(db, 'purchased_memberships'), where("restaurant_id", "==", uid), where("status", "==", "active"));
            const mSnap = await getDocs(mq);
            
            for(let d of mSnap.docs) {
                const mem = d.data();
                // Check if already deployed today
                const oq = query(collection(db, 'orders'), 
                    where("membership_id", "==", d.id),
                    where("delivery_date", "==", todayStr)
                );
                const orderSnap = await getDocs(oq);
                
                if(orderSnap.empty) {
                    // Need user address
                    let addr = "Membership Subscriber";
                    let town = "Unknown Zone";
                    try {
                        const uSnap = await getDoc(doc(db, 'users', mem.consumer_id));
                        if(uSnap.exists()) {
                            addr = uSnap.data().address;
                            town = uSnap.data().pin;
                        }
                    } catch(e){}

                    await addDoc(collection(db, 'orders'), {
                        consumer_id: mem.consumer_id,
                        restaurant_id: uid,
                        membership_id: d.id, // Links back to contract
                        items: mem.daily_items,
                        total_amount: mem.daily_credit_deduction, // Visual marker, doesn't actually bill
                        delivery_address: addr,
                        delivery_address_town: town,
                        payment_method: 'prepaid_membership',
                        status: 'pending',
                        delivery_date: todayStr,
                        created_at: new Date().toISOString()
                    });
                }
            }
        } catch(e) { console.error("Auto-Drop Engine Error:", e); }
    }
    
    executeDailyMembershipDrops();

    const qOrders = query(collection(db, 'orders'), where("restaurant_id", "==", uid));
    
    onSnapshot(qOrders, (snapshot) => {
        const regularCont = document.getElementById('regular-orders');
        const orders = [];
        
        snapshot.forEach(d => orders.push({ id: d.id, ...d.data() }));

        // Filter actively processing orders
        const activeOrders = orders.filter(o => 
            o.status === 'pending' || 
            o.status === 'preparing' || 
            o.status === 'ready_for_pickup' || 
            o.status === 'partner_confirmation_pending'
        );
        
        activeOrders.sort((a,b) => new Date(a.created_at) - new Date(b.created_at));

        if(activeOrders.length === 0) {
            regularCont.innerHTML = '<p class="text-center text-muted mt-md">Kitchen is clear. Awaiting tickets.</p>';
            return;
        }

        regularCont.innerHTML = activeOrders.map(o => `
            <div class="card mb-sm" style="border-left: 5px solid ${o.payment_method==='prepaid_membership'?'#4CAF50':'var(--color-primary-maroon)'};">
                <div class="d-flex justify-between align-center mb-xs">
                    <div>
                        <b style="font-size:1.1rem; color:var(--color-text-main);">Ticket ${o.id.substring(0,5).toUpperCase()}</b>
                        ${o.payment_method==='prepaid_membership' ? '<span class="badge" style="background:#4CAF50; color:white; margin-left:5px;">DAILY DROP</span>' : ''}
                    </div>
                    <span class="badge ${o.status === 'pending' ? 'bg-gold' : ''}">${o.status.replace(/_/g, ' ').toUpperCase()}</span>
                </div>
                
                <hr style="margin:10px 0; border:0; border-top:1px dashed var(--color-border);">
                
                <!-- Explicitly NO user details per spec -->
                <div class="text-muted mb-sm" style="font-size:0.9rem;">
                    <div>Destination Town: <b style="color:var(--color-text-main);">${o.delivery_address_town || 'Unknown'}</b></div>
                    <div>Value: <b>₹${o.total_amount}</b></div>
                </div>
                
                <h5 style="margin-bottom:5px;">Food Modules:</h5>
                <ul style="margin:0 0 15px 15px; font-size:0.9rem; padding:0;">
                    ${o.items?.map(i => `<li>${i.name} (x${i.qty || 1})</li>`).join('') || '<li>N/A</li>'}
                </ul>

                <div style="background:var(--color-bg-primary); padding:10px; border-radius:4px;">
                    ${renderLockProtocol(o.id, o.status, o.driver_id)}
                </div>
            </div>
        `).join('');
    });

    function renderLockProtocol(id, status, driverId) {
        if(status === 'pending') {
            return `<button class="btn-primary w-100" onclick="updateStatus('${id}', 'preparing')">Step 1: Accept & Prepare Order</button>`;
        }
        if(status === 'preparing') {
            return `
                <div class="text-muted" style="font-size:0.8rem; margin-bottom:5px; text-align:center;">Print ticket <b>${id.substring(0,5).toUpperCase()}</b> and attach to package.</div>
                <button class="btn-primary w-100" style="background:#4CAF50; border-color:#4CAF50;" onclick="updateStatus('${id}', 'ready_for_pickup')">Step 2: Mark Prepared (Alert Driver)</button>
            `;
        }
        if(status === 'ready_for_pickup') {
            return `<div class="text-center text-muted" style="font-size:0.9rem;"><b>Step 3:</b> Awaiting Driver Arrival & Scan...</div>`;
        }
        if(status === 'partner_confirmation_pending') {
            return `
                <div style="text-align:center; margin-bottom:10px;">
                    <b style="color:var(--color-accent-gold);">Rider marked package TAKEN.</b><br>
                    <span style="font-size:0.8rem;" class="text-muted">Do you confirm physical handover?</span>
                </div>
                <button class="btn-gold w-100" onclick="confirmHandover('${id}')">Step 4: Yes, Order Given to Driver</button>
            `;
        }
        return ``;
    }

    window.updateStatus = async (id, newStatus) => {
        try { await updateDoc(doc(db, 'orders', id), { status: newStatus }); } catch (e) { alert(e.message); }
    };

    window.confirmHandover = async (id) => {
        try { 
            await updateDoc(doc(db, 'orders', id), { status: 'out_for_delivery' }); 
            // Delivery boy gets confirmed ping via Snapshot naturally
        } catch (e) { alert(e.message); }
    };
}
