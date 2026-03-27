import { supabase } from '../supabaseClient.js';

export async function renderLedger(container) {
    container.innerHTML = `
        <div class="container" style="max-width: 1400px;">
            <h2 class="mb-md">Master Ledger (God Mode)</h2>
            <div class="card mb-md d-flex justify-between align-center" style="background: var(--color-maroon); color: white;">
                <div>
                    <h4 style="color: var(--color-gold-light);">Total Platform Active Orders</h4>
                    <h1 id="active-count">0</h1>
                </div>
                <div>
                    <h4 style="color: var(--color-gold-light);">Current Platform Holdings (Escrow)</h4>
                    <h1 id="escrow-total">₹0</h1>
                </div>
                <button class="btn-gold" onclick="fetchLedger()">Refresh State</button>
            </div>
            
            <div class="card">
                <table style="width:100%; text-align:left; border-collapse:collapse; font-size: 0.9rem;">
                    <thead>
                        <tr style="border-bottom: 2px solid var(--color-gold); background: var(--color-cream-dark);">
                            <th style="padding:10px;">ID</th>
                            <th style="padding:10px;">Consumer</th>
                            <th style="padding:10px;">Restaurant</th>
                            <th style="padding:10px;">Driver</th>
                            <th style="padding:10px;">Status</th>
                            <th style="padding:10px;">Total (₹)</th>
                            <th style="padding:10px;">Action</th>
                        </tr>
                    </thead>
                    <tbody id="ledger-body">
                        <tr><td colspan="7" style="padding:10px;text-align:center;">Loading ledger...</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    window.fetchLedger = async () => {
        const { data: orders, error } = await supabase.from('orders')
            .select('*, users!consumer_id(name), restaurants(name), drivers:users!driver_id(name)')
            .order('created_at', { ascending: false })
            .limit(50);
            
        const tbody = document.getElementById('ledger-body');
        
        if (error || !orders || orders.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="padding:10px;text-align:center;">No orders completely found in system.</td></tr>';
            document.getElementById('active-count').innerText = 0;
            document.getElementById('escrow-total').innerText = '₹0';
            return;
        }

        let activeCount = 0;
        let escrow = 0;

        tbody.innerHTML = orders.map(o => {
            if (['pending', 'preparing', 'ready', 'picked_up', 'arrived'].includes(o.status)) {
                activeCount++;
                escrow += parseFloat(o.total_amount);
            }
            return `
            <tr style="border-bottom: 1px solid var(--color-cream-dark);">
                <td style="padding:10px;">#${o.id.substring(0,6)}</td>
                <td style="padding:10px;">${o.users?.name || 'N/A'}</td>
                <td style="padding:10px;">${o.restaurants?.name || 'N/A'}</td>
                <td style="padding:10px;">${o.drivers?.name || 'Unassigned'}</td>
                <td style="padding:10px;"><span class="badge">${o.status}</span></td>
                <td style="padding:10px;">
                    <button class="btn-secondary" style="padding:4px; margin-right:5px;" onclick="overrideOrder('${o.id}')">Status</button>
                    <button class="btn-primary" style="padding:4px; background:green;" onclick="forceComplete('${o.id}')">Force Complete</button>
                </td>
            </tr>
            `;
        }).join('');
        
        document.getElementById('active-count').innerText = activeCount;
        document.getElementById('escrow-total').innerText = `₹${escrow}`;
    };

    window.overrideOrder = async (orderId) => {
        const newStatus = prompt("Enter new status override (e.g., completed, cancelled):");
        if (newStatus) {
            await supabase.from('orders').update({status: newStatus}).eq('id', orderId);
            fetchLedger();
        }
    }

    window.forceComplete = async (orderId) => {
        if(confirm("EMERGENCY FAILSAFE: Force this order to 'completed'?")) {
            await supabase.from('orders').update({status: 'completed'}).eq('id', orderId);
            fetchLedger();
        }
    }

    fetchLedger();
}
