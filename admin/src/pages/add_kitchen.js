import { db, createSecondaryApp } from '../firebase.js';
import { collection, addDoc, getDocs, doc, setDoc } from 'firebase/firestore';

export async function renderAddKitchen(container) {
    container.innerHTML = `
        <div class="d-flex justify-between align-center mb-lg">
            <div>
                <h2>Register New Kitchen / Temple / Seller</h2>
                <p class="text-muted">Fill out the explicit details requested to onboard a new entity.</p>
            </div>
        </div>

        <div class="card" style="border-top: 4px solid var(--color-primary-maroon);">
            <form id="form-kitchen">
                <div class="grid-2">
                    <div class="input-group">
                        <label>Entity Type</label>
                        <select id="k-type" class="input-control" required>
                            <option value="restaurant">Restaurant</option>
                            <option value="temple">Temple</option>
                            <option value="seller">Individual Seller</option>
                        </select>
                    </div>
                    <div class="input-group">
                        <label>Business Name</label>
                        <input type="text" id="k-name" class="input-control" placeholder="Satvik Bhojanalaya" required>
                    </div>
                    <div class="input-group">
                        <label>Place / Address</label>
                        <textarea id="k-place" class="input-control" rows="2" placeholder="Full literal address" required></textarea>
                    </div>
                    <div class="input-group">
                        <label>Cover Photo URL (Cloudinary)</label>
                        <input type="url" id="k-photo" class="input-control" placeholder="https://res.cloudinary.com/..." required>
                    </div>
                    <div class="input-group">
                        <label>Latitude Coordinate</label>
                        <input type="number" step="any" id="k-lat" class="input-control" placeholder="28.6139" required>
                    </div>
                    <div class="input-group">
                        <label>Longitude Coordinate</label>
                        <input type="number" step="any" id="k-lng" class="input-control" placeholder="77.2090" required>
                    </div>
                    <div class="input-group">
                        <label>Assign Delivery Partner</label>
                        <select id="k-driver" class="input-control" required>
                            <option value="">Loading partners...</option>
                        </select>
                    </div>
                </div>

                <hr style="margin:20px 0; border:0; border-top:1px solid var(--color-border);">
                <h4 class="mb-sm">Login Credentials for Partner App</h4>
                <div class="grid-2">
                    <div class="input-group">
                        <label>Email Address</label>
                        <input type="email" id="k-email" class="input-control" placeholder="kitchen@satvictaste.com" required>
                    </div>
                    <div class="input-group">
                        <label>Account Password</label>
                        <input type="password" id="k-password" class="input-control" placeholder="••••••••" required>
                    </div>
                </div>
                
                <button type="submit" class="btn-primary" style="margin-top:10px;">Register Entity & Provision Account</button>
            </form>
        </div>
    `;

    // Populate drivers dropdown
    const snap = await getDocs(collection(db, 'users'));
    const driverSelect = document.getElementById('k-driver');
    driverSelect.innerHTML = '<option value="">Select a registered partner...</option>';
    snap.forEach(d => {
        if(d.data().role === 'driver') {
            driverSelect.innerHTML += `<option value="${d.id}">${d.data().name} (${d.data().phone})</option>`;
        }
    });

    document.getElementById('form-kitchen').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button');
        btn.innerText = "Provisioning Secure Account...";

        try {
            const email = document.getElementById('k-email').value;
            const password = document.getElementById('k-password').value;
            
            // Secondary app workaround
            const secondaryAuth = await createSecondaryApp(email, password);
            const newUid = secondaryAuth.uid;

            await setDoc(doc(db, 'users', newUid), {
                email: email,
                role: 'partner',
                created_at: new Date().toISOString()
            });

            await setDoc(doc(db, 'restaurants', newUid), {
                type: document.getElementById('k-type').value,
                name: document.getElementById('k-name').value,
                place: document.getElementById('k-place').value,
                photo_url: document.getElementById('k-photo').value,
                lat: parseFloat(document.getElementById('k-lat').value),
                lng: parseFloat(document.getElementById('k-lng').value),
                assigned_driver_id: document.getElementById('k-driver').value,
                rating_avg: 5.0,
                total_sales: 0,
                total_orders: 0,
                created_at: new Date().toISOString()
            });

            alert("Kitchen Business Successfully Registered!");
            e.target.reset();
            btn.innerText = "Register Entity & Provision Account";
        } catch(err) {
            alert(err.message);
            btn.innerText = "Register Entity & Provision Account";
        }
    });
}
