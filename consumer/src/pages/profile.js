import { auth, db } from '../firebase.js';
import { doc, getDoc, collection, query, where, getDocs, updateDoc, increment, addDoc } from 'firebase/firestore';

export async function renderProfile(container) {
    if(!auth.currentUser) return window.location.hash = '#/login';

    container.innerHTML = `
        <div class="d-flex justify-between align-center mb-lg">
            <div>
                <h2 style="color:var(--color-primary-maroon);">Identity Profile</h2>
                <p class="text-muted">Manage reserves and review logistics trails.</p>
            </div>
            <button class="btn-secondary" onclick="signOutLocal()">Sign Out</button>
        </div>

        <!-- Ecosystem Wallet Module -->
        <div class="card mb-lg pb-0" style="background:var(--color-cream-light); border-top: 4px solid var(--color-accent-gold);">
            <div class="text-center mb-md">
                <div class="text-muted mb-xs" style="font-size:0.85rem; text-transform:uppercase; letter-spacing:1px;">Global Virtual Credits</div>
                <h1 style="color:var(--color-primary-maroon); font-size:3rem; margin:0;" id="w-bal">₹--</h1>
            </div>

            <div style="background:white; margin:0 -20px; padding:20px; border-top:1px dashed var(--color-border); border-bottom-left-radius:8px; border-bottom-right-radius:8px;">
                <h4 class="mb-sm">Inject Liquid Funds</h4>
                <div style="background:var(--color-bg-primary); padding:15px; border-radius:8px; border:1px solid var(--color-border); margin-bottom:15px;">
                    <p style="font-size:0.9rem; margin:0 0 10px 0;">1. Pay via UPI to VIP Gateway:<br><b style="color:var(--color-primary-maroon); font-size:1.1rem;">rudramadhabmishra1@oksbi</b></p>
                    <p style="font-size:0.8rem; margin:0 0 10px 0; color:var(--color-text-muted);">2. Upload transaction screenshot below.</p>
                    
                    <div class="d-flex gap-sm mb-sm">
                        <input type="number" id="add-amt" class="input-control" placeholder="₹ Amount Sent" style="flex:1;">
                        <input type="file" id="add-proof" class="input-control" accept="image/*" style="flex:2; padding:8px;">
                    </div>
                    <button class="btn-gold w-100" id="btn-deposit" style="padding:10px 20px;" onclick="requestDeposit()">Submit Evidence for HQ Approval</button>
                    <p class="text-muted mt-sm" style="font-size:0.75rem; text-align:center; margin-bottom:0;">No trial money. All injects strictly require Admin validation.</p>
                </div>
            </div>
        </div>

        <h3 class="mb-sm">Active Subscription Contracts</h3>
        <div id="props-list"></div>
        <div id="mems-list">Reticulating splines...</div>

        <h3 class="mb-sm mt-md">Historical Logistics Log</h3>
        <div id="orders-list">Analyzing blockchain paths...</div>
    `;

    const uid = auth.currentUser.uid;

    async function loadData() {
        // Load Wallet
        const userSnap = await getDoc(doc(db, 'users', uid));
        document.getElementById('w-bal').innerText = `₹${userSnap.data().wallet_balance || 0}`;

        // Load Orders
        const q = query(collection(db, 'orders'), where("consumer_id", "==", uid));
        const oSnap = await getDocs(q);
        const orders = [];
        oSnap.forEach(d => orders.push({id: d.id, ...d.data()}));
        
        orders.sort((a,b) => new Date(b.created_at) - new Date(a.created_at));

        const list = document.getElementById('orders-list');
        if(orders.length === 0) {
            list.innerHTML = '<div class="text-center text-muted card">No logistics pathways executed.</div>';
        } else {
            list.innerHTML = orders.map(o => `
                <div class="card mb-xs" style="border-left: 3px solid var(--color-border);">
                    <div class="d-flex justify-between align-center mb-xs">
                        <b>Ticket ${o.id.substring(0,5).toUpperCase()}</b>
                        <span class="badge ${o.status === 'pending'?'bg-gold':o.status==='completed'?'bg-maroon':''}">${o.status.toUpperCase()}</span>
                    </div>
                    <p class="text-muted" style="font-size:0.85rem; margin-bottom:5px;">${new Date(o.created_at).toLocaleDateString()}</p>
                    <div class="d-flex justify-between align-center mt-sm pt-sm" style="border-top:1px dashed #eee;">
                        <span style="font-size:0.9rem;">${o.items?.length || 0} Modules</span>
                        <b style="color:var(--color-primary-maroon);">₹${o.total_amount}</b>
                    </div>
                </div>
            `).join('');
        }

        // Load Active Memberships
        const mq = query(collection(db, 'purchased_memberships'), where("consumer_id", "==", uid));
        const mSnap = await getDocs(mq);
        const mems = [];
        mSnap.forEach(d => mems.push({id: d.id, ...d.data()}));
        
        const mList = document.getElementById('mems-list');
        if(mems.length === 0) {
            mList.innerHTML = '<div class="text-center text-muted card">No recurring drop contracts active.</div>';
            return;
        }

        mList.innerHTML = mems.map(m => `
            <div class="card mb-sm" style="border-left: 3px solid var(--color-accent-gold);">
                <div class="d-flex justify-between align-center mb-xs">
                    <b style="color:var(--color-primary-maroon); font-size:1.1rem;">${m.plan_name}</b>
                    <span class="badge" style="background:#4CAF50; color:white;">ACTIVE</span>
                </div>
                <div class="text-muted mb-sm" style="font-size:0.9rem;">Daily Deduction: <b>₹${m.daily_credit_deduction}</b></div>
                
                <h5 style="margin-bottom:5px;">Daily Components:</h5>
                <ul style="margin:0 0 10px 15px; font-size:0.85rem; padding:0;">
                    ${m.daily_items ? m.daily_items.map(i => `<li>${i.name} (₹${i.price})</li>`).join('') : '<li>Legacy blob</li>'}
                </ul>

                <hr style="border:0; border-top:1px solid #eee; margin:10px 0;">
                
                <!-- Modification Query Interface -->
                <p style="font-size:0.8rem; margin:0 0 5px 0;">Request Blueprint Changes (Add/Remove component, pause days, etc.)</p>
                <div class="d-flex gap-xs">
                    <input type="text" id="mq-${m.id}" class="input-control" placeholder="e.g. 'Skip deliveries for this Saturday & Sunday'" style="font-size:0.85rem; padding:6px;">
                    <button class="btn-primary" style="padding:4px 10px; font-size:0.8rem;" onclick="sendMembershipQuery('${m.id}', '${m.restaurant_id}')">Push Query</button>
                </div>
            </div>
        `).join('');

        // Load Pending Partner Proposals
        const pq = query(collection(db, 'membership_queries'), where("consumer_id", "==", uid), where("status", "==", "pending_user_approval"));
        const pSnap = await getDocs(pq);
        const pList = document.getElementById('props-list');
        
        if(!pSnap.empty) {
            let phs = '';
            pSnap.forEach(d => {
                const pd = d.data();
                phs += `
                    <div class="card mb-sm" style="border: 2px dashed var(--color-primary-maroon); background:#fff5f5;">
                        <div class="d-flex justify-between mb-xs">
                            <h4 style="color:var(--color-primary-maroon); margin:0;">Partner Counter-Offer</h4>
                            <span class="badge" style="background:#F44336; color:white;">ACTION REQUIRED</span>
                        </div>
                        <p style="font-size:0.85rem;" class="mb-xs text-muted">Original Query: "${pd.query}"</p>
                        <p style="font-size:0.95rem; margin-bottom:12px;">Partner Proposed Daily Deduct: <b style="color:var(--color-primary-maroon);">₹${pd.proposed_deduction}</b></p>
                        <div class="d-flex gap-sm">
                            <button class="btn-primary w-100" style="padding:8px;" onclick="authorizeProposal('${d.id}', '${pd.membership_id}', ${pd.proposed_deduction})">Authorize & Lock</button>
                            <button class="btn-secondary w-100" style="padding:8px;" onclick="rejectProposal('${d.id}')">Decline Proposal</button>
                        </div>
                    </div>
                `;
            });
            pList.innerHTML = phs;
        } else {
            pList.innerHTML = '';
        }
    }

    loadData();

    window.requestDeposit = async () => {
        const val = parseInt(document.getElementById('add-amt').value);
        const fileInput = document.getElementById('add-proof');
        if(!val || val <= 0) return alert("Injection payload invalid.");
        if(fileInput.files.length === 0) return alert("Screenshot evidence strictly required.");
        
        const btn = document.getElementById('btn-deposit');
        btn.innerText = "Encrypting & Uploading Evidence...";
        btn.disabled = true;

        try {
            // Upload to Cloudinary Unsigned
            const formData = new FormData();
            formData.append('file', fileInput.files[0]);
            formData.append('upload_preset', 'satvic_unsigned'); // Created via central node

            const res = await fetch('https://api.cloudinary.com/v1_1/dwghxrxlf/image/upload', {
                method: 'POST',
                body: formData
            });
            const data = await res.json();
            if(!data.secure_url) throw new Error("Cloud storage rejected image stream.");

            // Inject into Firestore pending approvals
            await addDoc(collection(db, 'deposit_requests'), {
                consumer_id: uid,
                amount: val,
                proof_url: data.secure_url,
                status: 'pending',
                created_at: new Date().toISOString()
            });

            document.getElementById('add-amt').value = '';
            fileInput.value = '';
            alert("Deposit Evidence Sent. Funds will reflect in Global Credits upon HQ Approval.");
            
            btn.innerText = "Submit Evidence for HQ Approval";
            btn.disabled = false;
        } catch(e) { 
            alert(e.message);
            btn.innerText = "Submit Evidence for HQ Approval";
            btn.disabled = false;
        }
    };

    window.sendMembershipQuery = async (memId, restId) => {
        const input = document.getElementById(`mq-${memId}`);
        const msg = input.value;
        if(!msg) return alert("Text required for modification queries.");
        
        try {
            await addDoc(collection(db, 'membership_queries'), {
                consumer_id: uid,
                restaurant_id: restId,
                membership_id: memId,
                query: msg,
                status: 'pending_partner',
                created_at: new Date().toISOString()
            });
            input.value = '';
            alert("Modification query securely transmitted to Kitchen HQ.");
        } catch(e) { alert("Transmission failed: " + e.message); }
    };

    window.authorizeProposal = async (queryId, memId, newDeduct) => {
        try {
            await updateDoc(doc(db, 'purchased_memberships', memId), {
                daily_credit_deduction: parseFloat(newDeduct)
            });
            await updateDoc(doc(db, 'membership_queries', queryId), { status: 'approved' });
            alert("Blueprint officially authorized and restructured.");
            loadData();
        } catch(e) { alert(e.message); }
    };
    
    window.rejectProposal = async (queryId) => {
        try {
            await updateDoc(doc(db, 'membership_queries', queryId), { status: 'rejected_by_user' });
            alert("Counter-offer discarded.");
            loadData();
        } catch(e) { alert(e.message); }
    };

    window.signOutLocal = async () => {
        await auth.signOut();
        window.location.hash = '#/login';
    };
}
