import { db } from '../firebase.js';
import { collection, query, where, getDocs, addDoc, deleteDoc, doc, setDoc } from 'firebase/firestore';

export async function renderMarketing(container) {
    container.innerHTML = `
        <div class="d-flex justify-between align-center mb-lg">
            <div>
                <h2>Community Polls & Advertising Engine</h2>
                <p class="text-muted">Push global interactive polls and image banners to the consumer application feed.</p>
            </div>
        </div>

        <div class="grid-2">
            <!-- Ads Builder -->
            <div class="card" style="border-top: 4px solid var(--color-primary-maroon);">
                <h3 class="mb-sm">Broadcast Ad Banner</h3>
                <form id="form-ad">
                    <div class="input-group">
                        <label>Banner Image (Cloudinary URL)</label>
                        <input type="url" id="ad-url" class="input-control" placeholder="https://res.cloudinary.com/.../banner.jpg" required>
                    </div>
                    <button type="submit" class="btn-primary w-100 mt-xs">Push Live Banner</button>
                    <p class="text-muted mt-sm" style="font-size:0.8rem;">Forces this image into the rotating banner system on the User Home Page.</p>
                </form>
            </div>

            <!-- Polls Builder -->
            <div class="card" style="border-top: 4px solid var(--color-accent-gold);">
                <h3 class="mb-sm">Deploy Community Poll</h3>
                <form id="form-poll">
                    <div class="input-group">
                        <label>Engagement Question</label>
                        <textarea id="p-question" class="input-control" rows="2" placeholder="Should we add a Jain filter to the spiritual directory?" required></textarea>
                    </div>
                    <div class="grid-2">
                        <div class="input-group">
                            <label>Option A (Yield)</label>
                            <input type="text" id="p-opt1" class="input-control" placeholder="Yes, highly desired" required>
                        </div>
                        <div class="input-group">
                            <label>Option B (Yield)</label>
                            <input type="text" id="p-opt2" class="input-control" placeholder="No, keep it simple" required>
                        </div>
                    </div>
                    <button type="submit" class="btn-gold w-100 mt-xs">Deploy Voting Module</button>
                </form>
            </div>
            
            <!-- Global UPI QR Builder -->
            <div class="card" style="border-top: 4px solid var(--color-text-main); grid-column:1/-1;">
                <h3 class="mb-sm">Global Driver Gateway QR (UPI Scanner)</h3>
                <form id="form-qr">
                    <div class="d-flex gap-sm">
                        <input type="url" id="qr-url" class="input-control" placeholder="https://res.cloudinary.com/.../upi_qr.jpg" style="flex:1;" required>
                        <button type="submit" class="btn-primary" style="background:var(--color-text-main); border-color:var(--color-text-main);">Update Global Fleet Scanner</button>
                    </div>
                    <p class="text-muted mt-sm" style="font-size:0.8rem;">Forces this specific QR Code image directly into the Driver App's Finalize/Scanner tab for physical payments.</p>
                </form>
            </div>
        </div>

        <!-- Global Feed Stream -->
        <h3 class="mt-xl mb-sm">Active Network Campaigns</h3>
        <div id="campaign-grid" class="grid-3">Loading active nodes...</div>
    `;

    window.fetchCampaigns = async () => {
        try {
            const snap = await getDocs(collection(db, 'polls_and_ads'));
            const campaigns = [];
            snap.forEach(d => campaigns.push({ id: d.id, ...d.data() }));
            
            const grid = document.getElementById('campaign-grid');
            if(campaigns.length === 0) {
                grid.innerHTML = '<p class="text-muted" style="grid-column:1/-1;">No campaigns currently live.</p>';
                return;
            }

            grid.innerHTML = campaigns.map(c => {
                if(c.type === 'ad') {
                    return `
                    <div class="card" style="position:relative; padding:0; overflow:hidden; display:flex; flex-direction:column;">
                        <button class="btn-secondary" style="position:absolute; right:5px; top:5px; padding:2px 8px; font-size:0.8rem; background:white;" onclick="delCampaign('${c.id}')">Delete</button>
                        <img src="${c.content}" style="width:100%; height:120px; object-fit:cover;">
                        <div style="padding:15px; background:var(--color-primary-maroon); color:white; text-align:center;">
                            <span class="badge" style="background:white; color:var(--color-primary-maroon); margin-bottom:5px; display:inline-block;">AD BANNER</span>
                            <div style="font-size:0.8rem;">Live on Consumer Feed</div>
                        </div>
                    </div>`;
                }

                if(c.type === 'poll') {
                    return `
                    <div class="card" style="border-left:4px solid var(--color-accent-gold); display:flex; flex-direction:column; justify-content:space-between;">
                        <div>
                            <div class="d-flex justify-between align-center mb-xs">
                                <span class="badge bg-gold">COMMUNITY POLL</span>
                                <button class="btn-secondary" style="padding:2px 8px; font-size:0.8rem;" onclick="delCampaign('${c.id}')">Halt</button>
                            </div>
                            <h4 style="margin:0 0 10px; font-size:1rem;">"${c.question}"</h4>
                        </div>
                        <div style="background:var(--color-cream-light); padding:10px; border-radius:4px; font-size:0.85rem;">
                            <div class="d-flex justify-between mb-xs"><span>${c.options[0].text}</span> <b>${c.options[0].votes} votes</b></div>
                            <div class="d-flex justify-between"><span>${c.options[1].text}</span> <b>${c.options[1].votes} votes</b></div>
                        </div>
                    </div>`;
                }
            }).join('');

        } catch(e) { console.error(e); }
    };

    fetchCampaigns();

    document.getElementById('form-ad').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
            await addDoc(collection(db, 'polls_and_ads'), {
                type: 'ad',
                content: document.getElementById('ad-url').value,
                created_at: new Date().toISOString()
            });
            e.target.reset();
            fetchCampaigns();
        } catch(err) { alert(err.message); }
    });

    document.getElementById('form-poll').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
            await addDoc(collection(db, 'polls_and_ads'), {
                type: 'poll',
                question: document.getElementById('p-question').value,
                options: [
                    { id: 0, text: document.getElementById('p-opt1').value, votes: 0 },
                    { id: 1, text: document.getElementById('p-opt2').value, votes: 0 }
                ],
                created_at: new Date().toISOString()
            });
            e.target.reset();
            fetchCampaigns();
        } catch(err) { alert(err.message); }
    });
    
    document.getElementById('form-qr').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
            await setDoc(doc(db, 'system', 'config'), {
                global_qr_url: document.getElementById('qr-url').value,
                updated_at: new Date().toISOString()
            }, { merge: true });
            alert("Global Fleet Scanner Updated Successfully.");
            e.target.reset();
        } catch(err) { alert(err.message); }
    });

    window.delCampaign = async (id) => {
        if(confirm("Permanently halt this active campaign?")) {
            await deleteDoc(doc(db, 'polls_and_ads', id));
            fetchCampaigns();
        }
    };
}
