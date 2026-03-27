import { db } from '../firebase.js';
import { collection, query, getDocs, doc, updateDoc, increment } from 'firebase/firestore';

export async function renderMoneyApprove(container) {
    container.innerHTML = `
        <div class="d-flex justify-between align-center mb-lg">
            <div>
                <h2>Money Approval Matrix</h2>
                <p class="text-muted">Validate screenshots to inject liquid fiat directly into consumer profiles.</p>
            </div>
            <button class="btn-secondary" onclick="fetchDeposits()">Refresh Terminal</button>
        </div>

        <div class="card" style="border-top: 4px solid var(--color-accent-gold);">
            <div id="deposits-list">Scanning global ledger...</div>
        </div>
    `;

    window.fetchDeposits = async () => {
        try {
            const snap = await getDocs(query(collection(db, 'deposit_requests')));
            const deposits = [];
            snap.forEach(d => deposits.push({ id: d.id, ...d.data() }));

            deposits.sort((a,b) => {
                // Pending first, then by date newest first
                if (a.status === 'pending' && b.status !== 'pending') return -1;
                if (b.status === 'pending' && a.status !== 'pending') return 1;
                return new Date(b.created_at) - new Date(a.created_at);
            });

            const list = document.getElementById('deposits-list');
            if(deposits.length === 0) {
                list.innerHTML = '<div class="text-center text-muted" style="padding:40px;">No pending liquid injection requests detected.</div>';
                return;
            }

            list.innerHTML = deposits.map(d => `
                <div class="mb-md pb-md d-flex gap-sm" style="border-bottom:1px solid var(--color-border); align-items:flex-start;">
                    <a href="${d.proof_url}" target="_blank">
                        <img src="${d.proof_url}" style="width:120px; height:180px; object-fit:cover; border-radius:8px; border:1px solid #ddd; box-shadow:0 2px 10px rgba(0,0,0,0.1);">
                    </a>
                    <div style="flex:1;">
                        <div class="d-flex justify-between align-center mb-xs">
                            <h3 style="margin:0; color:var(--color-primary-maroon);">+ ₹${d.amount}</h3>
                            <span class="badge ${d.status === 'pending' ? 'bg-gold' : 'bg-maroon'}" style="text-transform:uppercase;">${d.status}</span>
                        </div>
                        <p class="text-muted mb-sm" style="font-size:0.8rem;">Consumer Node ID: ${d.consumer_id}</p>
                        <p class="text-muted mb-sm" style="font-size:0.8rem;">Timestamp: ${new Date(d.created_at).toLocaleString()}</p>
                        
                        ${d.status === 'pending' ? `
                            <button class="btn-primary" style="padding:10px 20px;" onclick="approveDeposit('${d.id}', '${d.consumer_id}', ${d.amount})">Approve & Synthesize Funds</button>
                            <button class="btn-secondary" style="padding:10px 15px; border-color:red; color:red;" onclick="rejectDeposit('${d.id}')">Reject Fraudulent Evidence</button>
                        ` : `
                            <div style="font-weight:bold; color:var(--color-accent-gold);">Transaction Concluded via HQ Override</div>
                        `}
                    </div>
                </div>
            `).join('');

        } catch(e) {
            document.getElementById('deposits-list').innerHTML = `<div style="color:red; padding:20px;">${e.message}</div>`;
        }
    };

    fetchDeposits();

    window.approveDeposit = async (docId, consumerId, amount) => {
        if(!confirm(`Extactly ₹${amount} will be minted to Consumer ${consumerId.substring(0,5)}. Proceed?`)) return;
        
        try {
            // Update user wallet
            await updateDoc(doc(db, 'users', consumerId), {
                wallet_balance: increment(amount)
            });

            // Mark request approved
            await updateDoc(doc(db, 'deposit_requests', docId), {
                status: 'approved',
                processed_at: new Date().toISOString()
            });

            alert(`₹${amount} Liquidated to User Reserve Profile.`);
            fetchDeposits();
        } catch(e) { alert(e.message); }
    };

    window.rejectDeposit = async (docId) => {
        if(!confirm("Terminate this financial claim entirely?")) return;
        try {
            await updateDoc(doc(db, 'deposit_requests', docId), {
                status: 'rejected',
                processed_at: new Date().toISOString()
            });
            fetchDeposits();
        } catch(e) { alert(e.message); }
    };
}
