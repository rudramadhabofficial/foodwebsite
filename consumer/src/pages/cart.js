import { auth, db } from '../firebase.js';
import { collection, addDoc, getDoc, doc, deleteDoc } from 'firebase/firestore';

export async function renderCart(container) {
    container.innerHTML = `
        <div class="mb-lg text-center">
            <h2 style="color:var(--color-primary-maroon);">Order Trajectory</h2>
            <p class="text-muted" style="font-size:0.9rem;">Review logic and authorize transaction.</p>
        </div>

        <div id="cart-content">Processing internal cart memory...</div>
    `;

    if(!auth.currentUser) {
        document.getElementById('cart-content').innerHTML = `
            <div class="text-center mt-xl">
                <p>Authentication required for logistics.</p>
                <button class="btn-primary" onclick="window.location.hash='#/login'">Authenticate Sequence</button>
            </div>
        `;
        return;
    }

    let cart = {items:[], restId: null};
    let userData = {address: '', pin: 'Unknown'};

    try {
        try {
            const cartSnap = await getDoc(doc(db, 'carts', auth.currentUser.uid));
            if(cartSnap.exists()) cart = cartSnap.data();
        } catch(fetchError) {
            console.error("Cart retrieval blocked:", fetchError);
        }

        if(!cart || !cart.items || cart.items.length === 0) {
            document.getElementById('cart-content').innerHTML = '<div class="card text-center text-muted">Awaiting allocations. Cart is empty.</div>';
            return;
        }

        // Render cart items
        let total = 0;
        let html = `
            <div class="card p-0 mb-md" style="overflow:hidden; border:1px solid var(--color-border); border-radius:12px;">
        `;

        cart.items.forEach((item, index) => {
            const itemTotal = (parseFloat(item.price) || 0) * (parseInt(item.qty) || 1);
            total += itemTotal;
            html += `
                <div class="d-flex justify-between align-center" style="padding:15px; border-bottom:${index === cart.items.length-1 ? 'none' : '1px solid #eee'};">
                    <div>
                        <b style="font-size:1.1rem; color:var(--color-text-main);">${item.name || 'Unknown Item'}</b>
                        <div class="text-muted" style="font-size:0.85rem;">₹${item.price} per node x ${item.qty}</div>
                    </div>
                    <div style="text-align:right;">
                        <b style="color:var(--color-primary-maroon); font-size:1.1rem;">₹${itemTotal}</b>
                    </div>
                </div>
            `;
        });

        html += `</div>`;

        // Fetch user profile data to attach to checkout screen safely
        try {
            const userSnap = await getDoc(doc(db, 'users', auth.currentUser.uid));
            if(userSnap.exists()) userData = userSnap.data();
        } catch(dbError) {
            console.error("Profile Fetch Warning:", dbError);
        }

        // Platform delivery logic
        const activeDeliveryBypass = 10;
        const superTotal = total + activeDeliveryBypass;

        html += `
            <div class="card mb-md" style="background:var(--color-bg-primary);">
                <div class="d-flex justify-between mb-sm" style="font-size:0.9rem;">
                    <span class="text-muted">Structural Food Value</span>
                    <b>₹${total}</b>
                </div>
                <div class="d-flex justify-between mb-sm" style="font-size:0.9rem;">
                    <span class="text-muted">Delivery Routing Cost</span>
                    <span class="badge" style="background:#4CAF50; color:white;">₹${activeDeliveryBypass} Flat Charge</span>
                </div>
                <hr style="border:0; border-top:1px dashed var(--color-border); margin:15px 0;">
                <div class="d-flex justify-between">
                    <b style="font-size:1.2rem;">Final Protocol Payload</b>
            </div>
            
            <div class="card mb-md" style="border-top: 3px solid var(--color-accent-gold);">
                <h4 class="mb-sm">Delivery Address</h4>
                <textarea id="checkout-address" class="input-control" rows="2" style="font-size:0.9rem;" placeholder="Enter your full physical address..." required>${userData.address || ''}</textarea>
                <p class="text-muted mt-xs" style="font-size:0.75rem;">Modifying this updates the destination for this specific order.</p>
                
                <h4 class="mt-md mb-sm">Payment Gateway Logic</h4>
                <select id="checkout-pay" class="input-control">
                    <option value="cod">Physical Cash Handover (COD)</option>
                    <option value="wallet">Internal Wallet Reserve (Deduct Now)</option>
                    <option value="gateway">UPI Scanner (At Doorstep)</option>
                </select>
                <div class="d-flex gap-sm mt-md">
                    <button class="btn-primary w-100" style="padding:15px; font-size:1.1rem; border-radius:8px;" onclick="processCheckout(${superTotal})">Place Order (₹${superTotal})</button>
                    <button class="btn-secondary" style="padding:15px; color:#F44336; border-color:#F44336; border-radius:8px;" onclick="clearCart()">Clear Cart</button>
                </div>
            </div>
        `;

        document.getElementById('cart-content').innerHTML = html;

    } catch (criticalError) {
        document.getElementById('cart-content').innerHTML = `
            <div class="card" style="border:1px solid red;">
                <h4 style="color:red; margin-top:0;">Cart Memory Integrity Failure</h4>
                <p style="font-size:0.8rem;">${criticalError.message}</p>
                <button class="btn-secondary mt-sm" onclick="clearCart()">Force Override Cart Cache</button>
            </div>
        `;
    }

    window.processCheckout = async (finalAmount) => {
        const address = document.getElementById('checkout-address').value;
        const method = document.getElementById('checkout-pay').value;

        try {
            // Build absolute requirement exactly per prompt "order goes to kitchen". Driver sees it only dynamically.
            await addDoc(collection(db, 'orders'), {
                consumer_id: auth.currentUser.uid,
                restaurant_id: cart.restId,
                items: cart.items,
                total_amount: finalAmount,
                delivery_address: address,
                delivery_address_town: userData.pin || 'Unknown', // Explicitly used in partner dashboard without identifying user
                payment_method: method,
                status: 'pending', // Key trigger for Partner dispatcher
                created_at: new Date().toISOString()
            });

            alert("Order Placed Successfully! Your items are being prepared. Track them in your Profile.");
            try { await deleteDoc(doc(db, 'carts', auth.currentUser.uid)); } catch(e){}
            window.location.hash = '#/profile';
        } catch(e) { alert(e.message); }
    };

    window.clearCart = async () => {
        try { await deleteDoc(doc(db, 'carts', auth.currentUser.uid)); } catch(e){}
        window.location.reload();
    };
}
