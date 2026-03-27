import { db } from '../firebase.js';
import { collection, getDocs, updateDoc, doc } from 'firebase/firestore';

export async function renderDrivers(container) {
    let containerHtml = `
        <div class="d-flex justify-between align-center mb-lg">
            <h2>Driver Fleet Analytics</h2>
            <p class="text-muted">Monitor delivery partners and their algorithmic credit scores.</p>
        </div>
        <div id="fleet-grid" class="grid-3">Loading fleet...</div>
    `;
    container.innerHTML = containerHtml;

    fetchDrivers();

    async function fetchDrivers() {
        try {
            const uSnap = await getDocs(collection(db, 'users'));
            const drivers = [];
            uSnap.forEach(d => {
                const data = d.data();
                if (data.role === 'driver') {
                    drivers.push({ id: d.id, ...data });
                }
            });

            const grid = document.getElementById('fleet-grid');
            if (drivers.length === 0) {
                grid.innerHTML = '<p class="text-muted">No riders found. Add them in the Onboarding tab.</p>';
                return;
            }

            // Descending sort by credits
            drivers.sort((a,b) => (b.credits || 0) - (a.credits || 0));

            grid.innerHTML = drivers.map(d => `
                <div class="card" style="border-top: 4px solid var(--color-accent-gold); display:flex; flex-direction:column; align-items:center; text-align:center;">
                    <div style="width:80px; height:80px; background:var(--color-bg-primary); border-radius:50%; display:flex; justify-content:center; align-items:center; border:2px solid var(--color-border); margin-bottom:15px; font-size:2rem;">
                        🛵
                    </div>
                    <h3 style="margin-bottom:5px;">${d.name || 'Unnamed Rider'}</h3>
                    <p class="text-muted" style="margin-bottom:15px;">${d.phone || d.email}</p>
                    
                    <div class="card" style="width:100%; background:var(--color-cream-light); margin-bottom:15px;">
                        <h4 style="color:var(--color-primary-maroon); font-size:2rem; margin:0;">${d.credits || 0}</h4>
                        <span style="font-size:0.8rem; text-transform:uppercase; letter-spacing:1px;">Credit Score</span>
                    </div>

                    <button class="btn-secondary w-100" style="padding:6px;" onclick="alert('Adjusting credit limit feature locked to Super Admin.')">Adjust Credits</button>
                </div>
            `).join('');
        } catch (error) {
            console.error(error);
            document.getElementById('fleet-grid').innerHTML = `<p style="color:red;">Error loading fleet data.</p>`;
        }
    }
}
