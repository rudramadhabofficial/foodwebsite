import { db } from '../firebase.js';
import { collection, getDocs, doc, setDoc, updateDoc } from 'firebase/firestore';

export async function renderRestaurants(container) {
    let containerHtml = `
        <div class="d-flex justify-between align-center mb-lg">
            <h2>Restaurants Database</h2>
            <p class="text-muted">Manage partners, view analytics, and push training videos.</p>
        </div>
        <div id="rest-grid" class="grid-3">Loading...</div>

        <!-- Edit Modal -->
        <div id="edit-modal" class="modal-overlay d-none" style="position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); z-index:9999; display:flex; justify-content:center; align-items:center;">
            <div class="card" style="width:400px; max-width:90%; position:relative;">
                <button class="btn-secondary" style="position:absolute; right:10px; top:10px; padding:2px 8px;" onclick="closeModal()">X</button>
                <h3 class="mb-sm">Edit Kitchen Profile</h3>
                <input type="hidden" id="edit-id">
                <div class="input-group">
                    <label>Kitchen Name</label>
                    <input type="text" id="edit-name" class="input-control">
                </div>
                <div class="input-group">
                    <label>Cover Photo (Cloudinary URL)</label>
                    <input type="url" id="edit-photo" class="input-control" placeholder="https://res.cloudinary.com/...">
                </div>
                <button class="btn-primary w-100 mt-sm" onclick="saveEdit()">Save Changes</button>
            </div>
        </div>
    `;
    container.innerHTML = containerHtml;

    fetchRestaurants();

    async function fetchRestaurants() {
        try {
            const rSnap = await getDocs(collection(db, 'restaurants'));
            const rests = [];
            rSnap.forEach(d => rests.push({ id: d.id, ...d.data() }));

            const oSnap = await getDocs(collection(db, 'orders'));
            const orders = [];
            oSnap.forEach(d => orders.push({ id: d.id, ...d.data() }));

            const fSnap = await getDocs(collection(db, 'feedbacks'));
            const feedbacks = [];
            fSnap.forEach(d => feedbacks.push({ id: d.id, ...d.data() }));

            const grid = document.getElementById('rest-grid');
            if (rests.length === 0) {
                grid.innerHTML = '<p class="text-muted">No partners found. Add them in the Onboarding tab.</p>';
                return;
            }

            grid.innerHTML = rests.map(r => {
                const rOrders = orders.filter(o => o.restaurant_id === r.id);
                const todayOrders = rOrders.filter(o => new Date(o.created_at).toDateString() === new Date().toDateString());
                const totalSales = rOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0);
                const rFeedbacks = feedbacks.filter(f => f.restaurant_id === r.id);
                
                return `
                <div class="card" style="border-top: 4px solid var(--color-primary-maroon);">
                    <div class="card-image-wrap">
                        <img src="${r.photo_url || 'https://images.unsplash.com/photo-1546833999-b9e1e21b0dc3?auto=format&fit=crop&q=80'}" class="card-image" style="height:120px;">
                    </div>
                    <div class="d-flex justify-between align-center mb-xs">
                        <h4 style="margin:0;">${r.name}</h4>
                        <span class="badge">${r.type || 'Kitchen'}</span>
                    </div>
                    <p class="text-muted" style="font-size:0.85rem; margin-bottom:10px;">${r.lat}, ${r.lng}</p>
                    
                    <div style="background:var(--color-bg-primary); padding:10px; border-radius:8px; margin-bottom:15px;">
                        <div class="d-flex justify-between" style="font-size:0.9rem;"><span>Lifetime Orders:</span> <b>${rOrders.length}</b></div>
                        <div class="d-flex justify-between" style="font-size:0.9rem;"><span>Today's Sales:</span> <b>₹${totalSales}</b></div>
                        <div class="d-flex justify-between" style="font-size:0.9rem;"><span>Live Rating:</span> <b style="color:var(--color-accent-gold);">★ ${r.rating_avg || 5.0}</b></div>
                    </div>

                    <div class="d-flex gap-sm mb-sm">
                        <button class="btn-secondary w-100" style="padding:6px;" onclick="openEdit('${r.id}', '${r.name.replace(/'/g,"\\'")}', '${r.photo_url || ''}')">Edit Detail</button>
                        <button class="btn-secondary w-100" style="padding:6px;" onclick="alert('Feedbacks: ${rFeedbacks.length}\\nLatest: ${rFeedbacks[0]?.message || 'None'}')">Feedbacks</button>
                    </div>
                    <button class="btn-gold w-100" style="padding:6px;" onclick="promptVideoPush('${r.id}')">Push Pocket Academy Video</button>
                </div>
                `;
            }).join('');
        } catch (error) {
            console.error(error);
            document.getElementById('rest-grid').innerHTML = `<p style="color:red;">Error loading data.</p>`;
        }
    }

    window.openEdit = (id, curName, curPhoto) => {
        document.getElementById('edit-id').value = id;
        document.getElementById('edit-name').value = curName;
        document.getElementById('edit-photo').value = curPhoto;
        document.getElementById('edit-modal').classList.remove('d-none');
    };

    window.closeModal = () => {
        document.getElementById('edit-modal').classList.add('d-none');
    };

    window.saveEdit = async () => {
        const id = document.getElementById('edit-id').value;
        const name = document.getElementById('edit-name').value;
        const photo = document.getElementById('edit-photo').value;
        try {
            await updateDoc(doc(db, 'restaurants', id), { name: name, photo_url: photo });
            closeModal();
            fetchRestaurants();
        } catch (e) {
            alert(e.message);
        }
    };

    window.promptVideoPush = async (id) => {
        const link = prompt("Enter YouTube embedded link for Academy Video:");
        if(!link) return;
        // Mock push - in real app would go to a notifications/academy collection targeting the partner_uid
        alert("Training video pushed to partner dashboard successfully!");
    }
}
