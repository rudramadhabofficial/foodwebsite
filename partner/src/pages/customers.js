import { auth, db } from '../firebase.js';
import { collection, query, where, getDocs, addDoc } from 'firebase/firestore';

export async function renderCustomers(container) {
    container.innerHTML = `
        <div class="d-flex justify-between align-center mb-lg">
            <div>
                <h2>Direct Customers & Credit Billing</h2>
                <p class="text-muted">Initiate physical store wallet deductions directly via user app push notifications.</p>
            </div>
        </div>

        <div class="grid-2">
            <div class="card" style="border-top: 4px solid var(--color-primary-maroon);">
                <h3 class="mb-sm">Search User Node</h3>
                <div class="d-flex gap-sm mb-sm">
                    <input type="tel" id="cust-search" class="input-control" placeholder="Enter exactly +91...">
                    <button class="btn-primary" style="padding:10px 20px;" onclick="searchCustomer()">Scan Network</button>
                </div>
                <p class="text-muted" style="font-size:0.8rem;">Ensure the consumer's location module is active and phone matches exact DB registration including country code.</p>
            </div>

            <div id="cust-result" class="card d-none" style="border-top: 4px solid var(--color-accent-gold); background:var(--color-bg-primary);">
                <div class="d-flex justify-between align-center mb-sm">
                    <h3 id="r-name" style="color:var(--color-primary-maroon); margin:0;">User Profile</h3>
                    <div class="badge bg-gold">VERIFIED</div>
                </div>
                
                <p class="text-muted mb-md" id="r-phone" style="font-size:0.9rem;">+910000000000</p>
                
                <hr style="border:0; border-top:1px dashed var(--color-border); margin:15px 0;">

                <div class="input-group">
                    <label>Requested Deduction Amount (₹)</label>
                    <input type="number" id="deduct-amount" class="input-control" placeholder="e.g. 500" style="font-size:1.5rem; font-weight:bold; color:var(--color-accent-gold);">
                </div>
                
                <button class="btn-gold w-100" style="padding:15px; font-size:1.1rem;" onclick="sendDeductRequest()">Send Authorization Push to User App</button>
            </div>
        </div>
    `;

    let foundUserId = null;

    window.searchCustomer = async () => {
        const phone = document.getElementById('cust-search').value.trim();
        if(!phone) return alert("Query cannot be empty.");
        
        const q = query(collection(db, 'users'), where("phone", "==", phone), where("role", "==", "consumer"));
        const snap = await getDocs(q);
        
        if(snap.empty) {
            alert("Network Error: No consumer node found matching this exact signature.");
            document.getElementById('cust-result').classList.add('d-none');
            foundUserId = null;
            return;
        }

        const userDoc = snap.docs[0];
        foundUserId = userDoc.id;
        document.getElementById('r-name').innerText = userDoc.data().name || 'Anonymous Identifier';
        document.getElementById('r-phone').innerText = userDoc.data().phone;
        
        document.getElementById('cust-result').classList.remove('d-none');
    };

    window.sendDeductRequest = async () => {
        if(!foundUserId) return;
        const amount = document.getElementById('deduct-amount').value;
        if(!amount || amount <= 0) return alert("Amount must be positive nonzero integer.");

        try {
            await addDoc(collection(db, 'notifications'), {
                target_uid: foundUserId,
                type: 'wallet_deduct_request',
                restaurant_id: auth.currentUser.uid,
                amount: parseFloat(amount),
                message: `Partner requested authorization to deduct ₹${amount} for static purchase.`,
                is_read: false,
                created_at: new Date().toISOString()
            });

            alert(`Secured Payload Sent. The consumer must open their Application Inbox to authorize the ₹${amount} deduction.`);
            
            // Log to local sales instantly conceptually (in a real app, logic waits for approval)
            
            document.getElementById('deduct-amount').value = '';
            document.getElementById('cust-result').classList.add('d-none');
        } catch(e) {
            alert(e.message);
        }
    }
}
