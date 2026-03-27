import { db, createSecondaryApp } from '../firebase.js';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

export async function renderAddDriver(container) {
    container.innerHTML = `
        <div class="d-flex justify-between align-center mb-lg">
            <div>
                <h2>Register New Delivery Partner</h2>
                <p class="text-muted">Create a secure login for a new fleet member.</p>
            </div>
        </div>

        <div class="card" style="border-top: 4px solid var(--color-accent-gold); max-width:600px;">
            <form id="form-driver">
                <div class="input-group">
                    <label>Rider Full Name</label>
                    <input type="text" id="d-name" class="input-control" placeholder="Arjun Singh" required>
                </div>
                <div class="input-group">
                    <label>Primary Phone Number</label>
                    <input type="tel" id="d-phone" class="input-control" placeholder="+919999999999" required>
                </div>

                <hr style="margin:20px 0; border:0; border-top:1px solid var(--color-border);">
                <h4 class="mb-sm">Login Credentials for Driver App</h4>
                
                <div class="input-group">
                    <label>Official Email Address</label>
                    <input type="email" id="d-email" class="input-control" placeholder="driver@satvictaste.com" required>
                </div>
                <div class="input-group">
                    <label>Account Password</label>
                    <input type="password" id="d-password" class="input-control" placeholder="••••••••" required>
                </div>
                
                <button type="submit" class="btn-primary" style="margin-top:10px;">Register Pilot & Provision Account</button>
            </form>
        </div>
    `;

    document.getElementById('form-driver').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button');
        btn.innerText = "Provisioning Pilot Account...";

        try {
            const email = document.getElementById('d-email').value;
            const password = document.getElementById('d-password').value;
            
            // Generate auth logic avoiding main session overwrite
            const secondaryApp = createSecondaryApp();
            const secondaryAuth = getAuth(secondaryApp);
            const userCred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
            const newUid = userCred.user.uid;

            // Provision firestore record explicitly into "drivers" collection
            await setDoc(doc(db, 'drivers', newUid), {
                name: document.getElementById('d-name').value,
                phone: document.getElementById('d-phone').value,
                email: email,
                role: 'driver',
                credits: 0,
                created_at: new Date().toISOString()
            });

            alert("Delivery Partner Successfully Registered!");
            e.target.reset();
            btn.innerText = "Register Pilot & Provision Account";
        } catch(err) {
            alert(err.message);
            btn.innerText = "Register Pilot & Provision Account";
        }
    });
}
