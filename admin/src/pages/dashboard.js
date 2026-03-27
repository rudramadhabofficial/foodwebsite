import { db } from '../firebase.js';

export async function renderDashboard(container) {
    container.innerHTML = `
        <div class="mb-lg">
            <h2>HQ Control Variables</h2>
            <p class="text-muted">High-level statistical overview of the Satvic Network ecosystem.</p>
        </div>

        <div class="grid-4 mb-lg">
            <div class="card text-center text-white" style="background:var(--color-primary-maroon);">
                <div style="font-size:0.8rem; text-transform:uppercase;">Network Kitchens</div>
                <h3 style="font-size:2rem; margin:10px 0;">Live</h3>
            </div>
            <div class="card text-center text-white" style="background:var(--color-accent-gold);">
                <div style="font-size:0.8rem; text-transform:uppercase;">Active Fleet Pilots</div>
                <h3 style="font-size:2rem; margin:10px 0;">Live</h3>
            </div>
            <div class="card text-center" style="background:var(--color-cream-light);">
                <div style="font-size:0.8rem; text-transform:uppercase; color:var(--color-text-main);">Daily Ecosystem GMV</div>
                <h3 style="font-size:2rem; margin:10px 0; color:var(--color-text-main);">Live</h3>
            </div>
            <div class="card text-center" style="background:var(--color-bg-primary); border:1px solid var(--color-border);">
                <div style="font-size:0.8rem; text-transform:uppercase; color:var(--color-text-main);">Total Consumers</div>
                <h3 style="font-size:2rem; margin:10px 0; color:var(--color-text-main);">Live</h3>
            </div>
        </div>

        <div class="card" style="border-top: 4px solid var(--color-primary-maroon);">
            <h3 class="mb-sm">System Health</h3>
            <p class="text-muted">All Firebase realtime routing rules are active and enforcing payload logistics. Navigate via the left panel to configure databases and networks.</p>
        </div>
    `;
}
