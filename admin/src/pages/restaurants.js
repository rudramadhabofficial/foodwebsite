import { db } from '../firebase.js';
import { collection, query, where, getDocs, doc, updateDoc, addDoc, deleteDoc } from 'firebase/firestore';

export async function renderRestaurants(container) {
    container.innerHTML = `
        <div class="d-flex justify-between align-center mb-lg">
            <div>
                <h2>Kitchens Database</h2>
                <p class="text-muted">Manage all registered entities, financials, and learning academy links.</p>
            </div>
            <button class="btn-secondary" onclick="fetchRestaurants()">Refresh Database</button>
        </div>

        <div id="rest-grid" class="grid-3">Loading database...</div>

        <!-- Detailed Inspector Modal -->
        <div id="inspect-modal" class="modal-overlay d-none" style="position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:9999; display:flex; justify-content:center; align-items:center;">
            <div class="card" style="width:900px; max-width:95%; height:90vh; overflow-y:auto; position:relative; padding:0;">
                <button class="btn-secondary" style="position:sticky; top:10px; left:90%; z-index:10;" onclick="closeInspector()">Close X</button>
                <div id="inspect-content" style="padding:20px;"></div>
            </div>
        </div>
    `;

    window.fetchRestaurants = async () => {
        const snap = await getDocs(collection(db, 'restaurants'));
        const grid = document.getElementById('rest-grid');
        
        let html = '';
        snap.forEach(d => {
            const data = d.data();
            html += `
                <div class="card" style="border-top: 4px solid var(--color-primary-maroon); cursor:pointer;" onclick="openInspector('${d.id}')">
                    <img src="${data.photo_url || 'https://via.placeholder.com/300'}" style="width:100%; height:140px; object-fit:cover; border-radius:4px; margin-bottom:10px;">
                    <div class="d-flex justify-between">
                        <h4 style="margin:0; text-overflow:ellipsis; overflow:hidden; white-space:nowrap;">${data.name}</h4>
                        <span class="badge" style="text-transform:capitalize;">${data.type || 'Kitchen'}</span>
                    </div>
                    <p class="text-muted" style="font-size:0.85rem; margin-top:5px;">${data.place}</p>
                    <button class="btn-secondary w-100 mt-sm" style="font-size:0.85rem;">Inspect Financials & Details &rarr;</button>
                </div>
            `;
        });
        grid.innerHTML = html || '<p class="text-muted">No entities registered.</p>';
    };

    fetchRestaurants();

    window.openInspector = async (restId) => {
        document.getElementById('inspect-modal').classList.remove('d-none');
        const cont = document.getElementById('inspect-content');
        cont.innerHTML = '<h3 class="text-center mt-xl">Compiling Financial Data...</h3>';

        try {
            // 1. Fetch Rest Doc
            const rSnap = await getDocs(query(collection(db, 'restaurants')));
            let restData = null;
            rSnap.forEach(d => { if(d.id === restId) restData = d.data(); });

            // 2. Fetch Orders for stats
            const oSnap = await getDocs(query(collection(db, 'orders'), where("restaurant_id", "==", restId)));
            let totalOrders = 0;
            let totalSales = 0;
            let todaySales = 0;
            const todayStr = new Date().toISOString().split('T')[0];

            oSnap.forEach(d => {
                totalOrders++;
                totalSales += (d.data().total_amount || 0);
                if(d.data().created_at && d.data().created_at.startsWith(todayStr)) {
                    todaySales += (d.data().total_amount || 0);
                }
            });

            // 3. Mock Active Members (subscriptions collection to be added)
            // 4. Fetch Feedbacks
            const fSnap = await getDocs(query(collection(db, 'feedbacks'), where("restaurant_id", "==", restId)));
            const feedbacks = [];
            fSnap.forEach(d => feedbacks.push(d.data()));

            // 5. Fetch Academy Videos
            const vSnap = await getDocs(query(collection(db, 'academy_videos'), where("restaurant_id", "==", restId)));
            const videos = [];
            vSnap.forEach(d => videos.push({ id: d.id, ...d.data() }));

            // 6. Fetch Drivers for Dropdown
            const drSnap = await getDocs(query(collection(db, 'drivers')));
            const allDrivers = [];
            drSnap.forEach(d => allDrivers.push({ id: d.id, ...d.data() }));

            cont.innerHTML = `
                <h2 style="color:var(--color-primary-maroon); margin-bottom:5px;">${restData.name} Overview</h2>
                <div class="badge bg-gold mb-lg">UID: ${restId}</div>

                <!-- Financial Stats -->
                <div class="grid-4 mb-lg">
                    <div class="card text-center" style="background:var(--color-cream-light);">
                        <div class="text-muted" style="font-size:0.8rem;">Total Lifetime Sales</div>
                        <h3 style="color:var(--color-primary-maroon);">₹${totalSales}</h3>
                    </div>
                    <div class="card text-center" style="background:var(--color-cream-light);">
                        <div class="text-muted" style="font-size:0.8rem;">Today's Revenue</div>
                        <h3 style="color:var(--color-accent-gold);">₹${todaySales}</h3>
                    </div>
                    <div class="card text-center" style="background:var(--color-cream-light);">
                        <div class="text-muted" style="font-size:0.8rem;">Completed Orders</div>
                        <h3 style="color:var(--color-text-main);">${totalOrders}</h3>
                    </div>
                    <div class="card text-center" style="background:var(--color-bg-primary);">
                        <div class="text-muted" style="font-size:0.8rem;">Active Plan Takers</div>
                        <h3 style="color:var(--color-text-main);">0</h3>
                    </div>
                </div>

                <div class="grid-2">
                    <!-- Core Details Editor -->
                    <div class="card" style="border-top:3px solid var(--color-primary-maroon);">
                        <h4 class="mb-sm">Core Profile (Admin Editable Only)</h4>
                        <div class="input-group">
                            <label>Business Name</label>
                            <input type="text" id="e-name" class="input-control" value="${restData.name}">
                        </div>
                        <div class="input-group">
                            <label>Exact Location Name / Physical Place</label>
                            <input type="text" id="e-place" class="input-control" value="${restData.place}">
                            <p class="text-muted mt-xs" style="font-size:0.75rem;">Coordinate algorithms do not translate to human terms. Explicitly map the string identifier here.</p>
                        </div>
                        <div class="input-group">
                            <label>Cover Photo URL</label>
                            <input type="text" id="e-photo" class="input-control" value="${restData.photo_url || ''}">
                        </div>
                        <!-- Driver Assign Select logic -->
                        <div class="input-group">
                            <label>Bind Delivery Pilot</label>
                            <select id="e-driver" class="input-control">
                                <option value="">-- No Driver Assigned --</option>
                                ${allDrivers.map(drv => `
                                    <option value="${drv.id}" ${restData.assigned_driver_id === drv.id ? 'selected' : ''}>
                                        ${drv.name} (${drv.phone||'No Phone'})
                                    </option>
                                `).join('')}
                            </select>
                            <p class="text-muted mt-xs" style="font-size:0.75rem;">Select from registered Network Pilots to route out-for-delivery assignments.</p>
                        </div>
                        
                        <button class="btn-primary w-100" onclick="updateCore('${restId}')">Force Update Profile</button>
                    </div>

                    <!-- Academy Video Linker -->
                    <div class="card" style="border-top:3px solid var(--color-accent-gold);">
                        <h4 class="mb-sm">Pocket Academy Engine</h4>
                        <p class="text-muted mb-sm" style="font-size:0.8rem;">Push training videos exclusively to this partner's dashboard.</p>
                        
                        <div class="d-flex gap-sm mb-sm">
                            <input type="text" id="v-title" class="input-control" placeholder="Video Title" style="flex:1;">
                            <input type="url" id="v-url" class="input-control" placeholder="YouTube URL" style="flex:1;">
                            <button class="btn-gold" onclick="addVideo('${restId}')">Push Video</button>
                        </div>

                        <div style="max-height:150px; overflow-y:auto; border:1px solid var(--color-border); padding:10px; border-radius:4px;">
                            ${videos.length === 0 ? '<p class="text-muted" style="font-size:0.85rem;">No academy videos assigned.</p>' : 
                              videos.map(v => `
                                <div class="d-flex justify-between align-center mb-xs" style="font-size:0.85rem; border-bottom:1px solid #eee; padding-bottom:5px;">
                                    <b>${v.title}</b>
                                    <button class="btn-secondary" style="padding:2px 6px; font-size:0.7rem; color:red; border-color:red;" onclick="deleteVideo('${v.id}', '${restId}')">Del</button>
                                </div>
                              `).join('')}
                        </div>
                    </div>
                </div>

                <!-- Feedbacks Stream -->
                <div class="card mt-md">
                    <h4 class="mb-sm">Raw Feedback Stream</h4>
                    <div style="max-height:200px; overflow-y:auto;">
                        ${feedbacks.length === 0 ? '<p class="text-muted">No feedbacks recorded.</p>' : 
                          feedbacks.map(f => `
                            <div style="border-bottom:1px solid var(--color-border); padding:10px 0;">
                                <div class="d-flex justify-between mb-xs">
                                    <b style="color:var(--color-accent-gold);">Rating: ${f.rating}/5</b>
                                    <span class="text-muted" style="font-size:0.8rem;">${new Date(f.created_at).toLocaleDateString()}</span>
                                </div>
                                <p style="font-size:0.9rem; margin:0;">"${f.message}"</p>
                            </div>
                          `).join('')}
                    </div>
                </div>
            `;

        } catch(e) { cont.innerHTML = `<p style="color:red;">Error: ${e.message}</p>`; }
    };

    window.closeInspector = () => document.getElementById('inspect-modal').classList.add('d-none');

    window.updateCore = async (restId) => {
        try {
            await updateDoc(doc(db, 'restaurants', restId), {
                name: document.getElementById('e-name').value,
                place: document.getElementById('e-place').value,
                photo_url: document.getElementById('e-photo').value,
                assigned_driver_id: document.getElementById('e-driver').value
            });
            alert("Database updated natively.");
            fetchRestaurants(); // Refresh background
        } catch(e) { alert(e.message); }
    };

    window.addVideo = async (restId) => {
        try {
            await addDoc(collection(db, 'academy_videos'), {
                restaurant_id: restId,
                title: document.getElementById('v-title').value,
                url: document.getElementById('v-url').value,
                created_at: new Date().toISOString()
            });
            openInspector(restId); // Reload modal
        } catch(e) { alert(e.message); }
    };

    window.deleteVideo = async (vId, restId) => {
        await deleteDoc(doc(db, 'academy_videos', vId));
        openInspector(restId);
    };
}
