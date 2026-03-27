import { auth, db } from '../firebase.js';
import { collection, query, where, getDocs, updateDoc, deleteDoc, doc, increment, getDoc, addDoc } from 'firebase/firestore';

export async function renderNotifications(container) {
    if(!auth.currentUser) return window.location.hash = '#/login';

    container.innerHTML = `
        <div class="mb-lg">
            <h2 style="color:var(--color-primary-maroon);">Digital Inbox</h2>
            <p class="text-muted">Direct communications from Kitchens and Fleet Pilots.</p>
        </div>

        <div id="notif-feed">Accessing core streams...</div>
    `;

    async function loadNotifs() {
        const q = query(collection(db, 'notifications'), where("target_uid", "==", auth.currentUser.uid));
        const snap = await getDocs(q);
        const feed = document.getElementById('notif-feed');
        const notes = [];
        
        snap.forEach(d => notes.push({ id: d.id, ...d.data() }));
        notes.sort((a,b) => new Date(b.created_at) - new Date(a.created_at));

        // Load Handshake Action Required Orders
        const oQ = query(collection(db, 'orders'), where("consumer_id", "==", auth.currentUser.uid), where("status", "==", "pending_user_acknowledgement"));
        const oSnap = await getDocs(oQ);
        const pendingOrders = [];
        oSnap.forEach(d => pendingOrders.push({ id: d.id, ...d.data() }));

        let pendingHtml = pendingOrders.map(o => `
            <div class="card mb-sm" style="border: 2px dashed #4CAF50; background:#f0fff0;" id="feed-block-${o.id}">
                <div class="d-flex justify-between align-center mb-xs">
                    <h4 style="margin:0; color:#2E7D32;">DELIVERY ARRIVED</h4>
                    <span class="badge" style="background:#F44336; color:white; animation: pulse 2s infinite;">ACTION REQUIRED</span>
                </div>
                <p style="font-size:0.95rem; margin-bottom:10px;">Ticket ${o.id.substring(0,5).toUpperCase()} has physically reached your location. Please confirm payload secured and rate the Kitchen.</p>
                <div id="btn-box-${o.id}">
                    <button class="btn-primary w-100" style="padding:15px; font-size:1.05rem; background:#4CAF50; border-color:#4CAF50;" onclick="openFeedback('${o.id}', '${o.restaurant_id}', '${o.driver_id}')">Yes order taken and give feedback please</button>
                </div>
            </div>
        `).join('');

        if(notes.length === 0 && pendingOrders.length === 0) {
            feed.innerHTML = '<div class="card text-center text-muted mt-md">System silent. No active flags.</div>';
            return;
        }

        feed.innerHTML = pendingHtml + notes.map(n => `
            <div class="card mb-sm" style="border-left: 4px solid ${n.type === 'wallet_deduct_request' ? '#FF9800' : 'var(--color-accent-gold)'};">
                <div class="d-flex justify-between align-center mb-xs">
                    <h4 style="margin:0;">${n.type.replace(/_/g, ' ').toUpperCase()}</h4>
                    <span class="text-muted" style="font-size:0.75rem;">${new Date(n.created_at).toLocaleTimeString()}</span>
                </div>
                <p style="font-size:0.95rem; margin-bottom:10px;">${n.message}</p>
                
                ${n.type === 'wallet_deduct_request' ? `
                    <div class="d-flex gap-sm mt-md">
                        <button class="btn-primary w-100" style="padding:10px; background:#4CAF50; border-color:#4CAF50;" onclick="approveDeduct('${n.id}', ${n.amount})">Authorize ₹${n.amount}</button>
                        <button class="btn-secondary w-100" style="padding:10px; color:#F44336; border-color:#F44336;" onclick="rejectDeduct('${n.id}')">Deny Request</button>
                    </div>
                ` : `
                    <button class="btn-secondary w-100 mt-xs" style="padding:4px;" rel="record-retention">Message Logged (No Action Needed)</button>
                `}
            </div>
        `).join('');
    }

    loadNotifs();

    window.dismissNotif = async (id) => {
        await deleteDoc(doc(db, 'notifications', id));
        loadNotifs();
    };

    window.approveDeduct = async (id, amount) => {
        try {
            const uid = auth.currentUser.uid;
            
            // Check wallet balance first
            const userSnap = await getDoc(doc(db, 'users', uid));
            const currentBal = userSnap.data().wallet_balance || 0;
            
            if(currentBal < amount) {
                alert(`Insufficient Ecosystem Funds. Current Balance: ₹${currentBal}. Please Top-Up Profile Wallet.`);
                return;
            }

            // Perform transaction math
            await updateDoc(doc(db, 'users', uid), {
                wallet_balance: increment(-amount)
            });

            // Note: In real app, we'd log this transaction and notify partner.
            alert(`Physical extraction authorized. ₹${amount} debited globally.`);
            await deleteDoc(doc(db, 'notifications', id));
            loadNotifs();
        } catch(e) { alert(e.message); }
    };

    window.rejectDeduct = async (id) => {
        if(confirm("Deny kitchen extraction parameter?")) {
            await deleteDoc(doc(db, 'notifications', id));
            loadNotifs();
        }
    };

    window.openFeedback = (orderId, restId, driverId) => {
        document.getElementById(`btn-box-${orderId}`).innerHTML = `
            <div style="background:white; padding:15px; border-radius:8px; border:1px solid #ccc; margin-top:10px;">
                <h5 class="mb-xs">Rate the Kitchen & Finalize</h5>
                <select id="star-${orderId}" class="input-control mb-xs">
                    <option value="5">5 Stars - Superb</option>
                    <option value="4">4 Stars - Good</option>
                    <option value="3">3 Stars - Average</option>
                    <option value="2">2 Stars - Poor</option>
                    <option value="1">1 Star - Unacceptable</option>
                </select>
                <textarea id="txt-${orderId}" class="input-control mb-sm" rows="2" placeholder="Write your feedback..." required></textarea>
                <button class="btn-primary w-100" onclick="submitFeedback('${orderId}', '${restId}', '${driverId}')">Submit Feedback & Release Driver Payout</button>
            </div>
        `;
    };

    window.submitFeedback = async (orderId, restId, driverId) => {
        const stars = document.getElementById(`star-${orderId}`).value;
        const txt = document.getElementById(`txt-${orderId}`).value;
        if(!txt) return alert("Please write a short feedback text.");
        
        try {
            // 1. Submit Feedback to Platform
            await addDoc(collection(db, 'feedbacks'), {
                restaurant_id: restId,
                consumer_id: auth.currentUser.uid,
                rating: parseInt(stars),
                message: txt,
                created_at: new Date().toISOString()
            });

            // 2. Terminate Active Loop
            await updateDoc(doc(db, 'orders', orderId), { status: 'completed' });

            // 3. Payout Driver API (10 Global Credits per route architecture)
            if(driverId && driverId !== 'undefined') {
                await updateDoc(doc(db, 'users', driverId), { credits: increment(10) });
            }

            alert("Handshake complete! Feedback secured and Driver Payout safely routed.");
            loadNotifs();
        } catch(e) { alert(e.message); }
    };
}
