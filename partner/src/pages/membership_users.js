import { auth, db } from '../firebase.js';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, onSnapshot } from 'firebase/firestore';

export async function renderMembershipUsers(container) {
    container.innerHTML = `
        <div class="d-flex justify-between align-center mb-lg">
            <div>
                <h2>Subscribers & Daily Operations</h2>
                <p class="text-muted">Manage real active members and approve dynamic meal modification protocols.</p>
            </div>
        </div>

        <div class="card mb-lg" style="border-top: 4px solid var(--color-accent-gold);">
            <h3 class="mb-sm">Current Active Members Tracker</h3>
            <table style="width:100%; text-align:left; border-collapse:collapse;">
                <thead>
                    <tr style="border-bottom:2px solid var(--color-border);">
                        <th style="padding:12px 8px;">Consumer Node</th>
                        <th style="padding:12px 8px;">Blueprint Name</th>
                        <th style="padding:12px 8px;">Status</th>
                    </tr>
                </thead>
                <tbody id="subs-table">
                    <tr><td colspan="3" class="text-center text-muted" style="padding:15px;">Scanning architecture...</td></tr>
                </tbody>
            </table>
        </div>

        <h3 class="mb-sm">Dynamic Modification Requests</h3>
        <p class="text-muted mb-sm" style="font-size:0.85rem;">You may accept modifications freely, or explicitly request credit deductions if the customer requires an upgrade.</p>
        
        <div class="grid-2" id="mod-requests">
            <div class="card text-center text-muted" style="grid-column:1/-1;">No explicit modification requests pending.</div>
        </div>
    `;

    const uid = auth.currentUser.uid;

    async function loadSubscribers() {
        const q = query(collection(db, 'purchased_memberships'), where("restaurant_id", "==", uid));
        const snap = await getDocs(q);
        const subs = [];
        snap.forEach(d => subs.push({ id: d.id, ...d.data() }));

        const tbody = document.getElementById('subs-table');
        if(subs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted" style="padding:15px;">No active structural subscribers bound to this node.</td></tr>';
            return;
        }

        tbody.innerHTML = subs.map(s => `
            <tr style="border-bottom:1px solid #eee;">
                <td style="padding:15px 8px; font-weight:bold;">USR_${s.consumer_id.substring(0,4).toUpperCase()}</td>
                <td style="padding:15px 8px;">${s.plan_name || 'Active Plan'}</td>
                <td style="padding:15px 8px;"><span class="badge" style="background:#4CAF50; color:white;">ACTIVE</span></td>
            </tr>
        `).join('');

        // For MVP, modification requests are still structurally a concept, so we leave it visually clean.
    }

    loadSubscribers();

    // Modification Queries Engine
    const qq = query(collection(db, 'membership_queries'), where("restaurant_id", "==", uid), where("status", "==", "pending_partner"));
    onSnapshot(qq, (snap) => {
        const modBox = document.getElementById('mod-requests');
        if(snap.empty) {
            modBox.innerHTML = '<div class="card text-center text-muted" style="grid-column:1/-1;">No explicit modification requests pending.</div>';
            return;
        }
        let hs = '';
        snap.forEach(d => {
            const qData = d.data();
            hs += `
                <div class="card mb-sm p-md" style="border-left: 4px solid var(--color-primary-maroon);">
                    <div class="d-flex justify-between mb-xs">
                        <b style="color:var(--color-primary-maroon);">UID Tracker: ${qData.consumer_id.substring(0,8)}...</b>
                        <span class="badge bg-gold">Consumer Re-routing Request</span>
                    </div>
                    <p style="font-size:0.95rem; margin-bottom:15px; font-weight:500;">Consumer states: "${qData.query}"</p>
                    <div class="d-flex gap-sm align-center">
                        <input type="number" id="nq-${d.id}" class="input-control" placeholder="Propose New Daily Cost (₹)" style="flex:2;">
                        <div class="d-flex gap-xs" style="flex:1;">
                            <button class="btn-primary w-100" style="padding:8px;" onclick="processQuery('${d.id}', '${qData.membership_id}', true)">Send Proposed Offer</button>
                            <button class="btn-secondary w-100" style="padding:8px;" onclick="processQuery('${d.id}', '${qData.membership_id}', false)">Deny</button>
                        </div>
                    </div>
                </div>
            `;
        });
        modBox.innerHTML = hs;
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
