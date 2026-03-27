import { db, auth } from '../firebase.js';
import { collection, query, where, onSnapshot, doc, updateDoc, increment, getDoc } from 'firebase/firestore';

export async function renderScanner(container) {
    container.innerHTML = `
        <!-- Scanner Top per explicit mock request -->
        <div id="scanner-view" style="background:#111; height:200px; display:flex; flex-direction:column; justify-content:center; align-items:center; margin:-15px -15px 15px -15px; color:white; position:relative; overflow:hidden;">
            <div style="font-size:0.8rem; letter-spacing:2px; color:#00FF00; margin-bottom:10px;">HQ QR SIGNAL FETCHING...</div>
        </div>

        <div class="mb-md">
            <h2 style="color:var(--color-primary-maroon);">Handover & Collect</h2>
            <p class="text-muted" style="font-size:0.9rem;">Finalize financial transfer and physical payload handover.</p>
        </div>

        <div id="arrived-feed">Searching buffer...</div>
    `;

    const q = query(
        collection(db, 'orders'), 
        where("status", "==", "arrived"),
        where("driver_id", "==", auth.currentUser.uid)
    );
    
    // Fetch global QR
    getDoc(doc(db, 'system', 'config')).then(snap => {
        if(snap.exists() && snap.data().global_qr_url) {
            document.getElementById('scanner-view').innerHTML = `
                <img src="${snap.data().global_qr_url}" style="height:100%; object-fit:contain; border:2px solid #00FF00; border-radius:8px;">
                <div style="font-size:0.8rem; letter-spacing:2px; margin-top:5px; color:#00FF00;">SCANNER READY</div>
            `;
        } else {
            document.getElementById('scanner-view').innerHTML = `<div style="color:var(--color-primary-maroon);">HQ QR Link Missing</div>`;
        }
    });

    onSnapshot(q, (snap) => {
        const feed = document.getElementById('arrived-feed');
        if(snap.empty) {
            feed.innerHTML = '<div class="card text-center text-muted" style="border:1px dashed #ccc;">No payloads currently stationed at targets.</div>';
            return;
        }

        const orders = [];
        snap.forEach(d => orders.push({ id: d.id, ...d.data() }));

        feed.innerHTML = orders.map(o => `
            <div class="card mb-sm p-0" style="border:1px solid #4CAF50; overflow:hidden; border-radius:8px;">
                <div class="d-flex justify-between align-center" style="background:#E8F5E9; padding:15px; border-bottom:1px solid #C8E6C9;">
                    <h4 style="margin:0; font-size:1.1rem; color:#2E7D32;">Ticket ${o.id.substring(0,5).toUpperCase()}</h4>
                    <b style="color:#1B5E20; font-size:1.1rem;">₹${o.total_amount}</b>
                </div>
                
                <div style="padding:15px;">
                    <div class="d-flex justify-between align-center mb-md">
                        <span style="font-size:0.9rem; color:var(--color-text-main);">Payment Mechanism: <span class="badge" style="background:#555; color:white;">${o.payment_method.toUpperCase()}</span></span>
                    </div>

                    ${o.payment_method !== 'wallet' ? `
                        <button class="btn-gold w-100 mb-xs" style="padding:15px; font-size:1rem;" onclick="markPaid('${o.id}')">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:text-bottom; margin-right:5px;"><polyline points="20 6 9 17 4 12"></polyline></svg> Yes, Paid Structurally
                        </button>
                    ` : `
                        <p class="text-center mb-sm" style="font-size:0.85rem; color:#4CAF50; font-weight:bold;">Internal Wallet Route Pre-Cleared.</p>
                    `}

                    <button class="btn-primary w-100" style="padding:15px; font-size:1rem; background:var(--color-primary-maroon); border-color:var(--color-primary-maroon);" onclick="markDelivered('${o.id}')">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:text-bottom; margin-right:5px;"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg> Yes, Physically Delivered
                    </button>
                    <p class="text-muted text-center mt-xs" style="font-size:0.75rem; color:#F44336 !important; font-weight:bold;">Payout frozen until Consumer physically acknowledges receipt.</p>
                </div>
            </div>
        `).join('');
    });

    window.markPaid = async (id) => {
        alert("Payment logged securely locally.");
        // in a real app, update a sub-status
    };

    window.markDelivered = async (id) => {
        try {
            // Handover to Consumer explicitly
            await updateDoc(doc(db, 'orders', id), { 
                status: 'pending_user_acknowledgement',
                driver_id: auth.currentUser.uid 
            }); 
            
            alert("Delivery marked at coordinates! Awaiting User Acknowledgement & Feedback to process ₹50 Wallet Transfer.");
        } catch(e) { alert(e.message); }
    };
}
