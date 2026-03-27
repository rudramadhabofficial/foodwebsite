import { auth, db } from '../firebase.js';
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, collection, getDocs } from 'firebase/firestore';

// Secondary app trick to avoid logging Admin out when creating sub-users
let secondaryAuth;
try {
    const secondaryApp = initializeApp(auth.app.options, "Secondary");
    secondaryAuth = getAuth(secondaryApp);
} catch (e) {
    secondaryAuth = getAuth(initializeApp(auth.app.options, "Secondary_" + Date.now()));
}

export async function renderOnboarding(container) {
    // We need to fetch existing drivers for the dropdown
    const snapshot = await getDocs(collection(db, 'users'));
    const allUsers = [];
    snapshot.forEach(d => allUsers.push({ id: d.id, ...d.data() }));
    const drivers = allUsers.filter(u => u.role === 'driver');

    let containerHtml = `
        <div class="d-flex justify-between align-center mb-lg">
            <h2>Platform Onboarding</h2>
            <p class="text-muted">Provision new partners and fleet members</p>
        </div>

        <div class="grid-2">
            <!-- Create Partner -->
            <div class="card" style="border-top: 4px solid var(--color-primary-maroon);">
                <h3 class="card-header">Register New Kitchen / Seller</h3>
                <form id="partner-form">
                    <div class="input-group">
                        <label>Business Type</label>
                        <select id="p-type" class="input-control">
                            <option value="restaurant">Pure Veg Kitchen</option>
                            <option value="temple">Temple Prasad</option>
                            <option value="seller">Satvik Ingredients Seller</option>
                        </select>
                    </div>
                    <div class="input-group">
                        <label>Business Name</label>
                        <input type="text" id="p-name" class="input-control" placeholder="Hari Om Kitchen" required>
                    </div>
                    <div class="grid-2" style="gap:10px;">
                        <div class="input-group">
                            <label>Latitude</label>
                            <input type="number" step="any" id="p-lat" class="input-control" placeholder="28.6" required>
                        </div>
                        <div class="input-group">
                            <label>Longitude</label>
                            <input type="number" step="any" id="p-lng" class="input-control" placeholder="77.2" required>
                        </div>
                    </div>
                    <div class="input-group">
                        <label>Assign Delivery Partner</label>
                        <select id="p-driver" class="input-control">
                            <option value="">-- Let System Auto-assign --</option>
                            ${drivers.map(d => `<option value="${d.id}">${d.name} (${d.phone || d.email})</option>`).join('')}
                        </select>
                    </div>
                    <hr style="margin: 20px 0; border: 0; border-top: 1px solid var(--color-border);">
                    <div class="input-group">
                        <label>Login Email</label>
                        <input type="email" id="p-email" class="input-control" placeholder="partner@satvictaste.com" required>
                    </div>
                    <div class="input-group">
                        <label>Temporary Password</label>
                        <input type="text" id="p-pass" class="input-control" placeholder="partner123" required>
                    </div>
                    <button type="submit" class="btn-primary w-100">Create Partner</button>
                </form>
            </div>

            <!-- Create Driver -->
            <div class="card" style="border-top: 4px solid var(--color-accent-gold);">
                <h3 class="card-header">Register Fleet Rider</h3>
                <form id="driver-form">
                    <div class="input-group">
                        <label>Rider Full Name</label>
                        <input type="text" id="d-name" class="input-control" placeholder="Raju Delivery" required>
                    </div>
                    <div class="input-group">
                        <label>Phone Number</label>
                        <input type="text" id="d-phone" class="input-control" placeholder="+919999999999" required>
                    </div>
                    <hr style="margin: 20px 0; border: 0; border-top: 1px solid var(--color-border);">
                    <div class="input-group">
                        <label>Login Email</label>
                        <input type="email" id="d-email" class="input-control" placeholder="rider@satvictaste.com" required>
                    </div>
                    <div class="input-group">
                        <label>Temporary Password</label>
                        <input type="text" id="d-pass" class="input-control" placeholder="rider123" required>
                    </div>
                    <button type="submit" class="btn-gold w-100">Create Rider</button>
                </form>
            </div>
        </div>
    `;

    container.innerHTML = containerHtml;

    document.getElementById('partner-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button');
        btn.innerText = "Creating...";
        try {
            const email = document.getElementById('p-email').value;
            const pass = document.getElementById('p-pass').value;
            
            // 1. Create Auth User
            const cred = await createUserWithEmailAndPassword(secondaryAuth, email, pass);
            await secondaryAuth.signOut(); // log secondary out
            
            // 2. Insert into Users collection
            await setDoc(doc(db, 'users', cred.user.uid), {
                name: document.getElementById('p-name').value,
                email: email,
                role: 'partner'
            });

            // 3. Insert into Restaurants collection
            await setDoc(doc(db, 'restaurants', cred.user.uid), {
                partner_uid: cred.user.uid,
                type: document.getElementById('p-type').value,
                name: document.getElementById('p-name').value,
                lat: parseFloat(document.getElementById('p-lat').value),
                lng: parseFloat(document.getElementById('p-lng').value),
                default_driver_uid: document.getElementById('p-driver').value || null,
                rating_avg: 5.0,
                sales_count: 0
            });

            alert('Partner successfully onboarded!');
            e.target.reset();
        } catch (err) {
            alert("Error: " + err.message);
        }
        btn.innerText = "Create Partner";
    });

    document.getElementById('driver-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button');
        btn.innerText = "Creating...";
        try {
            const email = document.getElementById('d-email').value;
            const pass = document.getElementById('d-pass').value;
            
            // 1. Create Auth User
            const cred = await createUserWithEmailAndPassword(secondaryAuth, email, pass);
            await secondaryAuth.signOut();
            
            // 2. Insert into Users collection
            await setDoc(doc(db, 'users', cred.user.uid), {
                name: document.getElementById('d-name').value,
                email: email,
                phone: document.getElementById('d-phone').value,
                role: 'driver',
                credits: 0
            });

            alert('Driver successfully provisioned!');
            e.target.reset();
            // Optional: Re-render to update the partner dropdown
            renderOnboarding(container);
        } catch (err) {
            alert("Error: " + err.message);
        }
        btn.innerText = "Create Rider";
    });
}
