import { db } from '../firebase.js';
import { collection, query, where, getDocs } from 'firebase/firestore';

export async function renderDrivers(container) {
    container.innerHTML = `
        <div class="d-flex justify-between align-center mb-lg">
            <div>
                <h2>Fleet Pilots Databank</h2>
                <p class="text-muted">Monitor all drivers and explicitly track their performance credits.</p>
            </div>
            <button class="btn-secondary" onclick="fetchDrivers()">Refresh Fleet</button>
        </div>

        <div class="card" style="border-top: 4px solid var(--color-accent-gold);">
            <table style="width:100%; text-align:left; border-collapse:collapse;">
                <thead>
                    <tr style="border-bottom:2px solid var(--color-border);">
                        <th style="padding:12px 8px;">Pilot Name</th>
                        <th style="padding:12px 8px;">Phone Node</th>
                        <th style="padding:12px 8px;">Contact Email</th>
                        <th style="padding:12px 8px; text-align:right;">Performance Score</th>
                    </tr>
                </thead>
                <tbody id="drivers-table">
                    <tr><td colspan="4" style="padding:20px; text-align:center;" class="text-muted">Loading fleet data...</td></tr>
                </tbody>
            </table>
        </div>
    `;

    window.fetchDrivers = async () => {
        try {
            const snap = await getDocs(collection(db, 'drivers'));
            
            const drivers = [];
            snap.forEach(d => drivers.push({ id: d.id, ...d.data() }));

            // Sort by credit score decending explicitly
            drivers.sort((a,b) => (b.credits || 0) - (a.credits || 0));

            const tbody = document.getElementById('drivers-table');
            if(drivers.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4" style="padding:20px; text-align:center;" class="text-muted">No drivers registered in the network.</td></tr>';
                return;
            }

            tbody.innerHTML = drivers.map((d, index) => `
                <tr style="border-bottom:1px solid #eee; background:${index === 0 ? 'var(--color-cream-light)' : 'transparent'};">
                    <td style="padding:15px 8px; font-weight:bold;">${d.name || 'Unknown Pilot'} ${index === 0 ? '<span class="badge bg-gold" style="padding:2px 6px; font-size:0.6rem; margin-left:10px;">TOP RIDER</span>' : ''}</td>
                    <td style="padding:15px 8px;">${d.phone || 'N/A'}</td>
                    <td style="padding:15px 8px; color:var(--color-primary-maroon);">${d.email}</td>
                    <td style="padding:15px 8px; text-align:right; font-size:1.2rem; font-weight:bold; color:var(--color-accent-gold);">${d.credits || 0}</td>
                </tr>
            `).join('');

        } catch(e) {
            document.getElementById('drivers-table').innerHTML = `<tr><td colspan="4" style="color:red; padding:20px;">${e.message}</td></tr>`;
        }
    };

    fetchDrivers();
}
