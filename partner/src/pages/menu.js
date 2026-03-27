import { auth, db } from '../firebase.js';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, where } from 'firebase/firestore';

export async function renderMenu(container) {
    container.innerHTML = `
        <div class="d-flex justify-between align-center mb-lg">
            <div>
                <h2>Menu & Offerings Builder</h2>
                <p class="text-muted" style="max-width:600px;">The backend mathematically calculates your margins. You set your desired base cut, we add 10% platform fee and ₹10 hidden delivery base so the consumer sees a unified "Free Delivery" price.</p>
            </div>
            <button class="btn-primary" onclick="document.getElementById('add-modal').classList.remove('d-none')">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle; margin-right:5px;"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg> Create Dish
            </button>
        </div>

        <div id="menu-grid" class="grid-3">Loading menu architecture...</div>

        <!-- Add Modal -->
        <div id="add-modal" class="modal-overlay d-none" style="position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:9999; display:flex; justify-content:center; align-items:center;">
            <div class="card" style="width:550px; max-width:95%; position:relative; border-top: 4px solid var(--color-accent-gold);">
                <button class="btn-secondary" style="position:absolute; right:15px; top:15px; padding:4px 10px;" onclick="closeModal()">Close</button>
                <h3 class="mb-md">Publish New Dish</h3>
                
                <form id="add-form">
                    <div class="input-group">
                        <label>Image Presentation (Cloudinary URL)</label>
                        <input type="url" id="i-img" class="input-control" placeholder="https://res.cloudinary.com/..." required>
                    </div>
                    <div class="grid-2">
                        <div class="input-group">
                            <label>Dish Name</label>
                            <input type="text" id="i-name" class="input-control" placeholder="Satvik Khichdi" required>
                        </div>
                        <div class="input-group">
                            <label>Dietary Category</label>
                            <select id="i-type" class="input-control">
                                <option value="satvik">Satvik (No Onion/Garlic)</option>
                                <option value="jain">Strictly Jain</option>
                                <option value="prasad">Temple Prasad</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="input-group">
                        <label>Culinary Details / Benefits</label>
                        <textarea id="i-desc" class="input-control" rows="2" placeholder="Rich in proteins, easily digestible." required></textarea>
                    </div>
                    
                    <div class="input-group" style="background:var(--color-cream-light); padding:15px; border-radius:4px;">
                        <label>Your Base Profit Cut (₹)</label>
                        <input type="number" id="i-price" class="input-control" placeholder="150" required style="font-size:1.2rem; font-weight:bold; color:var(--color-primary-maroon);">
                        <div class="mt-xs text-muted" style="font-size:0.85rem;">
                            Algorithm logic: Base + 10% = Final Listing Price
                        </div>
                        <div class="mt-sm" style="background:white; padding:10px; border:1px dashed var(--color-border); text-align:center;">
                            Consumer App Listing Price: <b style="color:var(--color-accent-gold); font-size:1.2rem;">₹<span id="calc-preview">0</span></b>
                        </div>
                    </div>
                    
                    <button type="submit" class="btn-primary w-100 mt-md" style="padding:15px;">Publish to Unified Network</button>
                </form>
            </div>
        </div>
    `;

    document.getElementById('i-price').addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if(!isNaN(val)) {
            document.getElementById('calc-preview').innerText = Math.round(val * 1.1);
        } else {
            document.getElementById('calc-preview').innerText = '0';
        }
    });

    fetchMenu();

    document.getElementById('add-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const basePrice = parseFloat(document.getElementById('i-price').value);
        const finalPrice = Math.round(basePrice * 1.1);
        const btn = e.target.querySelector('button');
        btn.innerText = "Publishing to Edge Network...";

        try {
            await addDoc(collection(db, 'food_items'), {
                restaurant_id: auth.currentUser.uid,
                type: document.getElementById('i-type').value,
                name: document.getElementById('i-name').value,
                desc: document.getElementById('i-desc').value,
                base_price: basePrice,
                final_price: finalPrice,
                img_url: document.getElementById('i-img').value,
                is_active: true
            });
            closeModal();
            fetchMenu();
            e.target.reset();
            btn.innerText = "Publish to Unified Network";
        } catch (err) { 
            alert(err.message); 
            btn.innerText = "Publish to Unified Network";
        }
    });

    async function fetchMenu() {
        const uid = auth.currentUser.uid;
        const q = query(collection(db, 'food_items'), where("restaurant_id", "==", uid));
        const snap = await getDocs(q);
        const items = [];
        snap.forEach(d => items.push({ id: d.id, ...d.data() }));

        const grid = document.getElementById('menu-grid');
        if (items.length === 0) {
            grid.innerHTML = '<p class="text-muted text-center card" style="grid-column:1/-1;">No menu items listed in the database. Please create a dish.</p>';
            return;
        }

        grid.innerHTML = items.map(i => `
            <div class="card" style="opacity: ${i.is_active ? '1' : '0.6'}; border-left: 4px solid ${i.is_active ? 'var(--color-accent-gold)' : '#ccc'};">
                <img src="${i.img_url}" style="width:100%; height:160px; object-fit:cover; border-radius:4px; margin-bottom:10px;">
                
                <div class="d-flex justify-between align-center mb-xs">
                    <h4 style="margin:0;">${i.name}</h4>
                    <span class="badge" style="background:${i.is_active ? 'var(--color-accent-gold)' : '#ccc'};">${i.is_active ? 'Active' : 'Offline'}</span>
                </div>
                
                <p class="text-muted mb-sm" style="font-size:0.85rem; height:40px; overflow:hidden;">${i.desc}</p>
                
                <div class="d-flex justify-between mb-sm" style="font-size:0.9rem; padding:10px; background:var(--color-bg-primary); border-radius:4px;">
                    <div>Your Cut: <br><b style="font-size:1.1rem;">₹${i.base_price}</b></div>
                    <div style="text-align:right;">Listing:<br><b style="color:var(--color-primary-maroon); font-size:1.1rem;">₹${i.final_price}</b></div>
                </div>
                
                <div class="d-flex gap-sm mt-md">
                    <button class="btn-secondary w-100" style="padding:8px;" onclick="toggleStatus('${i.id}', ${i.is_active})">${i.is_active ? 'Take Offline' : 'Mark Active'}</button>
                    <button class="btn-secondary w-100" style="padding:8px; color:#F44336; border-color:#F44336;" onclick="deleteItem('${i.id}')">Delete Node</button>
                </div>
            </div>
        `).join('');
    }

    window.closeModal = () => document.getElementById('add-modal').classList.add('d-none');
    
    window.toggleStatus = async (id, currentStatus) => {
        await updateDoc(doc(db, 'food_items', id), { is_active: !currentStatus });
        fetchMenu();
    };

    window.deleteItem = async (id) => {
        if(confirm("Confirm deep deletion of this menu item? It cannot be recovered.")) {
            await deleteDoc(doc(db, 'food_items', id));
            fetchMenu();
        }
    };
}
