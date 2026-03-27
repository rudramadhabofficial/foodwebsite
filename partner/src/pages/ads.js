import { auth, db } from '../firebase.js';
import { updateDoc, doc, onSnapshot } from 'firebase/firestore';

export async function renderAds(container) {
    container.innerHTML = `
        <div class="d-flex justify-between align-center mb-lg">
            <div>
                <h2>Profile Monetization Header</h2>
                <p class="text-muted">Upload an expansive visual asset to dominate the top of your consumer-facing Storefront interface.</p>
            </div>
        </div>

        <div class="card" style="border-top: 4px solid var(--color-primary-maroon); max-width:700px; margin:0 auto;">
            <div id="preview-area" style="width:100%; height:200px; background:#e0e0e0; border-radius:8px; margin-bottom:20px; display:flex; align-items:center; justify-content:center; overflow:hidden;">
                <span class="text-muted">Awaiting Graphic Feed</span>
            </div>

            <form id="ads-form">
                <div class="input-group">
                    <label>Storefront Crown Banner (Cloudinary Direct Link)</label>
                    <input type="url" id="ad-url" class="input-control" placeholder="https://res.cloudinary.com/..." required>
                </div>
                <button type="submit" class="btn-gold w-100" style="padding:15px; font-size:1.1rem;">Broadcast Profile Graphic</button>
                <p class="text-muted text-center mt-sm" style="font-size:0.8rem;">Overrides previous graphic instantiations globally.</p>
            </form>
        </div>
    `;

    const uid = auth.currentUser.uid;
    const pArea = document.getElementById('preview-area');

    onSnapshot(doc(db, 'restaurants', uid), (snap) => {
        if(snap.exists() && snap.data().profile_banner) {
            document.getElementById('ad-url').value = snap.data().profile_banner;
            pArea.innerHTML = `<img src="${snap.data().profile_banner}" style="width:100%; height:100%; object-fit:cover;">`;
        }
    });

    document.getElementById('ads-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const url = document.getElementById('ad-url').value;
        const btn = e.target.querySelector('button');
        btn.innerText = "Transmitting to Global Edge Node...";

        try {
            await updateDoc(doc(db, 'restaurants', uid), {
                profile_banner: url
            });
            alert("Visual Asset Locked to Profile.");
            btn.innerText = "Broadcast Profile Graphic";
        } catch(err) { 
            alert(err.message); 
            btn.innerText = "Broadcast Profile Graphic";
        }
    });

}
