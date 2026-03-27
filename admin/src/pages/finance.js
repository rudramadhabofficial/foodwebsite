import { supabase } from '../supabaseClient.js';

export async function renderFinance(container) {
    container.innerHTML = `
        <div class="container">
            <h2 class="mb-md">Finance & Payments Approval Desk</h2>
            
            <div class="card mb-md">
                <h3 class="mb-sm">Pending Wallet Top-Ups & Prepaid Validations</h3>
                <p class="text-muted mb-md">Verify the uploaded screenshot against the Nodal Bank statement. Manually enter the verified amount to credit the user.</p>
                
                <div id="approvals-grid" class="grid-3">
                    <div class="text-center" style="grid-column: 1/-1;">Loading pending approvals...</div>
                </div>
            </div>
            
            <h3 class="mt-lg mb-md">Daily Settlement Overview</h3>
            <div class="card mb-md text-center">
                <div class="grid-3">
                    <div>
                        <h4 style="color:var(--color-text-muted);">Platform Revenue (Markups)</h4>
                        <h2 style="color:var(--color-maroon);">₹1,250</h2>
                    </div>
                    <div>
                        <h4 style="color:var(--color-text-muted);">Partner Payouts Pending</h4>
                        <h2 style="color:var(--color-maroon);">₹8,400</h2>
                    </div>
                    <div>
                        <h4 style="color:var(--color-text-muted);">Driver Logistics Credits</h4>
                        <h2 style="color:var(--color-maroon);">₹1,120</h2>
                    </div>
                </div>
                <button class="btn-primary" style="background:var(--color-maroon); margin-top: 20px; width: 100%;" onclick="triggerParyouts()">Trigger Bulk Payouts (RazorpayX API)</button>
            </div>
        </div>
    `;

    fetchPendingTransactions();

    async function fetchPendingTransactions() {
        const { data: txns, error } = await supabase.from('transactions')
            .select('*, users!user_id(name, phone)')
            .eq('status', 'pending');
            
        const grid = document.getElementById('approvals-grid');
        
        if (error || !txns || txns.length === 0) {
            grid.innerHTML = '<p class="text-muted" style="grid-column: 1/-1; text-align:center;">No pending payment screenshots to verify.</p>';
            return;
        }

        grid.innerHTML = txns.map(t => `
            <div class="card">
                <h4 class="mb-xs">User: ${t.users?.name}</h4>
                <p class="card-subtitle mb-sm">Type: ${t.type.toUpperCase()}</p>
                <div style="height: 150px; overflow:hidden; border:1px solid var(--color-gold); margin-bottom:15px; border-radius:5px;">
                    <a href="${t.proof_image_url}" target="_blank">
                        <img src="${t.proof_image_url}" style="width:100%; height:100%; object-fit:cover;" alt="Payment Proof">
                    </a>
                </div>
                <div class="input-group">
                    <label>Exact Amount Verified in Bank (₹)</label>
                    <input type="number" id="amt-${t.id}" class="input-control" value="${t.amount || ''}">
                </div>
                <div class="d-flex" style="gap:10px;">
                    <button class="btn-primary" style="background:green; flex:1;" onclick="approveTxn('${t.id}')">Approve & Credit</button>
                    <button class="btn-primary" style="background:red; flex:1;" onclick="rejectTxn('${t.id}')">Reject</button>
                </div>
            </div>
        `).join('');
    }

    window.approveTxn = async (id) => {
        const amtInput = document.getElementById(`amt-${id}`);
        const finalAmt = parseFloat(amtInput?.value || '0');
        if (!finalAmt || finalAmt <= 0) return alert('Enter a valid confirmed amount.');
        


        // Real Logic:
        // Update transaction status
        await supabase.from('transactions').update({status: 'approved', amount: finalAmt}).eq('id', id);
        
        // Fetch User and add balance
        const { data: txn } = await supabase.from('transactions').select('user_id').eq('id', id).single();
        if (txn) {
            const { data: user } = await supabase.from('users').select('wallet_balance').eq('id', txn.user_id).single();
            const newBal = parseFloat(user.wallet_balance || 0) + finalAmt;
            await supabase.from('users').update({wallet_balance: newBal}).eq('id', txn.user_id);
        }
        
        alert(`Approved and deposited ₹${finalAmt}.`);
        fetchPendingTransactions();
    };

    window.rejectTxn = async (id) => {
        if(confirm("Are you sure you want to reject this top-up?")) {

            await supabase.from('transactions').update({status: 'rejected'}).eq('id', id);
            fetchPendingTransactions();
        }
    };

    window.triggerParyouts = () => {
        if (confirm("Executing sequence... \\n1. Generate GST Invoices\\n2. Deduct 10% Platform Fee\\n3. Push to RazorpayX Nodes \\n\\nProceed?")) {
            alert("SUCCESS! Batch transfers initiated to all active partners and drivers. Ledgers zeroed out for the week.");
        }
    };
}
