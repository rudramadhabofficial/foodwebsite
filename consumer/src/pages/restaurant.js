import { auth, db } from '../firebase.js';
import { collection, query, where, getDocs, addDoc, doc, getDoc, setDoc } from 'firebase/firestore';

export async function renderRestaurant(container) {
    const urlParams = new URLSearchParams(window.location.hash.split('?')[1]);
    const rid = urlParams.get('id');
    
    if(!rid) {
        window.location.hash = '#/';
        return;
    }

    container.innerHTML = `
        <div id="rest-header" class="mb-md">Loading Kitchen Data...</div>
        
        <div class="d-flex mb-md" style="border-bottom:1px solid var(--color-border); padding-bottom:10px; gap:10px; overflow-x:auto;">
            <button class="btn-secondary tab-link active" onclick="switchTab('menu', this)" style="border:none; padding:8px 15px; background:var(--color-primary-maroon); color:white; border-radius:20px;">Daily Menu</button>
            <button class="btn-secondary tab-link" onclick="switchTab('memberships', this)" style="border:none; padding:8px 15px; border-radius:20px;">Monthly Plans</button>
            <button class="btn-secondary tab-link" onclick="switchTab('feedback', this)" style="border:none; padding:8px 15px; border-radius:20px;">Spiritual Reviews</button>
        </div>

        <div id="tab-menu" class="tab-pane">Loading offerings...</div>
        <div id="tab-memberships" class="tab-pane d-none">Loading structures...</div>
        <div id="tab-feedback" class="tab-pane d-none">Loading reflections...</div>
    `;

    // Fetch header
    const rSnap = await getDoc(doc(db, 'restaurants', rid));
    if(rSnap.exists()) {
        const r = rSnap.data();
        document.getElementById('rest-header').innerHTML = `
            <div style="position:relative;">
                <button class="btn-secondary" style="position:absolute; top:10px; left:10px; padding:4px 10px; border-radius:20px; box-shadow:0 2px 5px rgba(0,0,0,0.2);" onclick="window.history.back()">&larr; Back</button>
                <img src="${r.photo_url || 'https://via.placeholder.com/600x200'}" style="width:100%; height:200px; object-fit:cover; border-radius:0 0 15px 15px;">
            </div>
            <div style="padding:15px 5px 0 5px;">
                <h2 style="margin:0 0 5px; font-size:1.5rem; color:var(--color-primary-maroon);">${r.name}</h2>
                <div class="d-flex justify-between align-center mb-xs">
                    <span class="text-muted" style="font-size:0.9rem;">${r.place}</span>
                    <span style="color:var(--color-accent-gold); font-weight:bold;">★ ${parseFloat(r.rating_avg||5).toFixed(1)}</span>
                </div>
            </div>
        `;
    }

    // Load Menu
    async function loadMenu() {
        const q = query(collection(db, 'food_items'), where("restaurant_id", "==", rid));
        const snap = await getDocs(q);
        const pt = document.getElementById('tab-menu');
        
        let html = '';
        snap.forEach(d => {
            const di = d.data();
            if(!di.is_active) return;
            html += `
                <div class="card mb-sm d-flex gap-sm p-0" style="overflow:hidden;">
                    <img src="${di.img_url}" style="width:100px; height:100px; object-fit:cover;">
                    <div style="flex:1; padding:10px 10px 10px 0; display:flex; flex-direction:column; justify-content:space-between;">
                        <div>
                            <div class="d-flex justify-between" style="margin-bottom:2px;">
                                <h4 style="margin:0; font-size:1rem;">${di.name}</h4>
                                <span class="badge" style="font-size:0.65rem; align-self:start;">${di.type}</span>
                            </div>
                            <p class="text-muted" style="margin:0; font-size:0.8rem; height:36px; overflow:hidden;">${di.desc}</p>
                        </div>
                        <div class="d-flex justify-between align-center mt-xs">
                            <div>
                                <b style="color:var(--color-primary-maroon);">₹${di.final_price || 0}</b>
                                <span style="font-size:0.65rem; background:#4CAF50; color:white; padding:2px 4px; border-radius:4px; margin-left:5px;">FREE DELIVERY</span>
                            </div>
                            <button class="btn-gold" style="padding:4px 15px; font-size:0.8rem; border-radius:20px;" onclick="addToCart(this, '${d.id}', '${(di.name||'').replace(/['"\\\\]/g, "")}', ${di.final_price || 0}, '${rid}')">Add to Pack</button>
                        </div>
                    </div>
                </div>
            `;
        });
        pt.innerHTML = html || '<div class="text-muted text-center pt-md">No daily offerings active currently.</div>';
    }

    // Load Memberships
    async function loadMemberships() {
        const q = query(collection(db, 'memberships'), where("restaurant_id", "==", rid));
        const snap = await getDocs(q);
        const pt = document.getElementById('tab-memberships');
        
        let html = '';
        snap.forEach(d => {
            const m = d.data();
            let itemsHtml = '';
            
            // Dynamic Component Checkboxes
            if(Array.isArray(m.items)) {
                itemsHtml = m.items.map((i, idx) => `
                    <div class="d-flex justify-between align-center mb-xs">
                        <label style="font-size:0.9rem; display:flex; gap:10px; align-items:center;">
                            <input type="checkbox" id="chk-${d.id}-${idx}" data-plan="${d.id}" data-name="${i.name}" data-price="${i.price}" checked onchange="recalcMem('${d.id}')"> 
                            <span><b>${i.name}</b> (+₹${i.price}/day)</span>
                        </label>
                    </div>
                `).join('');
            } else { 
                itemsHtml = `<p class="text-muted" style="font-size:0.8rem;">Legacy Plan: ${m.items}</p>`; 
            }

            html += `
                <div class="card mb-sm" style="border-left: 4px solid var(--color-accent-gold);">
                    <h4 style="margin:0 0 10px 0; font-size:1.1rem; color:var(--color-primary-maroon);">${m.plan_name}</h4>
                    ${itemsHtml}
                    <div class="d-flex justify-between align-center mt-sm pt-sm" style="border-top:1px dashed #ccc;">
                        <span class="text-muted" style="font-size:0.9rem;">Subtotal (30 Days Upfront):</span>
                        <b id="mtot-${d.id}" style="color:var(--color-primary-maroon); font-size:1.1rem;">₹0</b>
                    </div>
                    <button class="btn-primary w-100 mt-md" style="padding:10px; font-size:1rem;" onclick="subscribePlan('${d.id}', '${rid}', '${m.plan_name}')">Process Subscription Payment</button>
                </div>
            `;
        });
        pt.innerHTML = html || '<div class="text-muted text-center pt-md">No structural plans available.</div>';
        
        // Init calculators post-render
        setTimeout(() => {
            snap.forEach(d => { recalcMem(d.id); });
        }, 300);
    }
    
    window.recalcMem = (planId) => {
        const checkboxes = document.querySelectorAll(`input[data-plan="${planId}"]`);
        let baseDaily = 0;
        checkboxes.forEach(cb => {
            if(cb.checked) baseDaily += parseFloat(cb.dataset.price || 0);
        });
        const finalDaily = Math.round(baseDaily * 1.20);
        const mtot = document.getElementById(`mtot-${planId}`);
        if(mtot) mtot.innerText = `₹${finalDaily * 30}`;
    };

    // Load Feedbacks
    async function loadFeedbacks() {
        const q = query(collection(db, 'feedbacks'), where("restaurant_id", "==", rid));
        const snap = await getDocs(q);
        const pt = document.getElementById('tab-feedback');
        
        let html = `
            <div class="card mb-md" style="background:var(--color-bg-primary);">
                <h4 class="mb-sm">Post Spiritual Reflection</h4>
                <div class="d-flex gap-xs mb-sm">
                    <input type="number" id="f-rate" min="1" max="5" class="input-control" placeholder="1-5" style="width:80px; text-align:center;">
                    <input type="text" id="f-msg" class="input-control" placeholder="Describe the physical/mental impact..." style="flex:1;">
                </div>
                <button class="btn-primary w-100" onclick="submitFeedback('${rid}')">Ping Reflection to Kitchen</button>
            </div>
            <hr style="border:0; border-top:1px dashed var(--color-border); margin:15px 0;">
        `;

        let fbs = [];
        snap.forEach(d => fbs.push(d.data()));
        fbs.forEach(f => {
            html += `
                <div class="mb-sm pb-sm" style="border-bottom:1px solid #eee;">
                    <div class="d-flex justify-between mb-xs">
                        <b style="color:var(--color-accent-gold);">${'★'.repeat(f.rating)}</b>
                        <span class="text-muted" style="font-size:0.75rem;">${new Date(f.created_at).toLocaleDateString()}</span>
                    </div>
                    <p style="margin:0; font-size:0.9rem; font-style:italic;">"${f.message}"</p>
                </div>
            `;
        });
        pt.innerHTML = html + (fbs.length===0?'<div class="text-muted text-center">No reflections recorded yet.</div>':'');
    }

    window.switchTab = (tabId, btn) => {
        document.querySelectorAll('.tab-pane').forEach(el => el.classList.add('d-none'));
        document.getElementById('tab-' + tabId).classList.remove('d-none');
        
        document.querySelectorAll('.tab-link').forEach(el => {
            el.style.background = 'transparent';
            el.style.color = 'var(--color-text-main)';
            el.style.border = '1px solid var(--color-border)';
        });
        
        btn.style.background = 'var(--color-primary-maroon)';
        btn.style.color = 'white';
        btn.style.border = 'none';
    };

    window.addToCart = async (btnNode, itemId, name, price, restId) => {
        if(!auth.currentUser) return window.location.hash = '#/login';
        
        let cart = { items: [], restId: null };
        try {
            const cartRef = doc(db, 'carts', auth.currentUser.uid);
            const cartSnap = await getDoc(cartRef);
            if(cartSnap.exists()) {
                cart = cartSnap.data();
            }
        } catch(e) { console.error("Extricating Cloud Cart failed:", e); }

        if(cart.restId && cart.restId !== restId) {
            if(!confirm("Active Database Cart contains items from another node. Wipe and proceed?")) return;
            cart = { items:[], restId: restId };
        }
        
        if(!cart.items) cart.items = [];
        cart.restId = restId;
        const exists = cart.items.find(i => i.id === itemId);
        if(exists) exists.qty++;
        else cart.items.push({ id: itemId, name: name, price: price || 0, qty: 1 });
        
        try {
            await setDoc(doc(db, 'carts', auth.currentUser.uid), cart);
            localStorage.removeItem('satvic_cart'); // Purge legacy system
        } catch(e) { alert("Database push halted: " + e.message); return; }
        
        // Ensure green notification dots become active physically
        const dot1 = document.getElementById('cart-green-dot');
        const dot2 = document.getElementById('header-green-dot');
        if(dot1) dot1.style.display = 'block';
        if(dot2) dot2.style.display = 'block';
        
        // Give direct visual feedback locally on the exact button pressed safely
        if(btnNode && btnNode.tagName === 'BUTTON') {
            const originalText = btnNode.innerText;
            btnNode.innerText = "Added ✔";
            btnNode.style.background = "#4CAF50";
            btnNode.style.color = "white";
            setTimeout(() => {
                btnNode.innerText = originalText;
                btnNode.style.background = "var(--color-accent-gold)";
            }, 1000);
        } else {
            alert(`${name} allocated to cart structure.`);
        }
    };

    window.subscribePlan = async (planId, restId, planName) => {
        if(!auth.currentUser) return window.location.hash = '#/login';
        
        const checkboxes = document.querySelectorAll(`input[data-plan="${planId}"]`);
        let selectedItems = [];
        let baseDaily = 0;
        checkboxes.forEach(cb => {
            if(cb.checked) {
                const pr = parseFloat(cb.dataset.price);
                baseDaily += pr;
                selectedItems.push({ name: cb.dataset.name, base_price: pr });
            }
        });
        
        if(selectedItems.length === 0) return alert("Requires at least one physical component selection.");
        const finalDailySum = Math.round(baseDaily * 1.20);
        const totalUpfront = finalDailySum * 30;
        
        if(!confirm(`Total Upfront Deduction: ₹${totalUpfront} credits for 30 daily drops.\nProceed with secure transfer?`)) return;
        
        try {
            await addDoc(collection(db, 'purchased_memberships'), {
                consumer_id: auth.currentUser.uid,
                restaurant_id: restId,
                plan_id: planId,
                plan_name: planName,
                daily_items: selectedItems,
                daily_base_cost: baseDaily,
                daily_credit_deduction: finalDailySum,
                status: 'active',
                created_at: new Date().toISOString()
            });
            alert("Subscription Activated & Payment Logged! Modifiable within Profile Network.");
        } catch(e) { alert("Framework Handshake failed: " + e.message); }
    }

    window.submitFeedback = async (restId) => {
        if(!auth.currentUser) return window.location.hash = '#/login';
        const rating = parseInt(document.getElementById('f-rate').value);
        const msg = document.getElementById('f-msg').value;
        if(!rating || rating < 1 || rating > 5) return alert("Valid rating parameters required (1-5).");
        if(!msg) return alert("Text trace required.");

        await addDoc(collection(db, 'feedbacks'), {
            restaurant_id: restId,
            consumer_id: auth.currentUser.uid,
            rating: rating,
            message: msg,
            created_at: new Date().toISOString()
        });
        
        alert("Reflection beamed securely to kitchen.");
        loadFeedbacks();
    };

    // Init
    loadMenu();
    loadMemberships();
    loadFeedbacks();
}
