export async function renderSupport(container) {
    container.innerHTML = `
        <div class="container">
            <h2 class="mb-md">Trust, Support & Dispute Resolution</h2>
            <p class="text-muted mb-md">Manage user complaints, reviews, and 3-strike partner policies natively.</p>

            <div class="grid-2">
                <!-- Ticketing System -->
                <div class="card" style="grid-row: span 2;">
                    <h3 class="mb-sm">Active Support Tickets</h3>
                    
                    <div class="card mb-sm" style="background:var(--color-cream-light); border-left: 4px solid red;">
                        <div class="d-flex justify-between">
                            <b>#TKT-992</b>
                            <span class="badge" style="background:#eee; color:#333;">Open</span>
                        </div>
                        <p class="mt-sm mb-xs"><b>User:</b> Neha S. <br><b>Complaint:</b> Food spilled severely during transit.</p>
                        <p class="mb-sm" style="color:var(--color-maroon);">Target: Driver Ramesh</p>
                        
                        <div style="background:#ddd; width:100px; height:60px; display:flex; align-items:center; justify-content:center; margin-bottom:10px;">
                            <i>[Spill Photo]</i>
                        </div>
                        
                        <div class="d-flex" style="gap:10px;">
                            <button class="btn-primary" style="flex:1;" onclick="alert('Wallet Refund Processed to Neha (₹120)')">Issue Refund</button>
                            <button class="btn-primary" style="flex:1; background:red; color:white;" onclick="strikeDriver()">Add Strike to Driver (-₹120)</button>
                        </div>
                    </div>

                    <div class="card" style="background:var(--color-cream-light); border-left: 4px solid orange;">
                        <div class="d-flex justify-between">
                            <b>#TKT-881</b>
                            <span class="badge" style="background:#eee; color:#333;">Open</span>
                        </div>
                        <p class="mt-sm mb-xs"><b>User:</b> Vikas B. <br><b>Complaint:</b> Found onion in Jain thali.</p>
                        <p class="mb-sm" style="color:var(--color-maroon);">Target: Jain Bhojnalaya (Kitchen)</p>
                        <button class="btn-primary" style="width:100%; background:orange; color:white;" onclick="alert('Serious Strike added to Kitchen. Refund Triggered.')">Apply Strike & Final Warning</button>
                    </div>
                </div>

                <!-- 3-Strike Tracker -->
                <div class="card" style="border:2px solid red;">
                    <h3 class="mb-sm" style="color:red;">3-Strike Danger Zone Tracker</h3>
                    <p class="text-muted mb-sm">Accounts facing imminent automated suspension.</p>
                    <table style="width:100%; border-collapse:collapse; font-size:0.9rem;">
                        <tr style="border-bottom:1px solid #ddd;">
                            <td style="padding:5px;">Driver Ramesh</td>
                            <td style="padding:5px;"><span style="color:red;">★★☆</span> (2 Strikes)</td>
                        </tr>
                        <tr>
                            <td style="padding:5px;">Govinda's Cafe</td>
                            <td style="padding:5px;"><span style="color:red;">★★☆</span> (2 Strikes)</td>
                        </tr>
                    </table>
                </div>

                <!-- Review Moderation -->
                <div class="card bg-cream">
                    <h3 class="mb-sm">Review Moderation (AI Flagged)</h3>
                    <p class="mb-xs"><b>Review on 'Satvic Kitchen'</b> (5 Stars)</p>
                    <p class="text-muted" style="font-size:0.85rem;">"Amazing food order every day very good cheap wow"</p>
                    <p class="mb-sm" style="font-size:0.85rem; color:red;">Flagged: 5 reviews posted from same IP address.</p>
                    <div class="d-flex" style="gap:10px;">
                        <button class="btn-secondary" style="flex:1;" onclick="alert('Review Deleted from DB')">Delete Review</button>
                        <button class="btn-secondary" style="flex:1;" onclick="alert('Review Approved')">Mark Safe</button>
                    </div>
                </div>
            </div>
        </div>
    `;

    window.strikeDriver = () => {
        alert('Ledger Strike applied to Driver Ramesh. ₹120 deducted from payout. Strike count increased.');
    };
}
