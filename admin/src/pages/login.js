import { auth, db } from '../firebase.js';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

export async function renderLogin(container) {
    container.innerHTML = `
        <div class="auth-container">
            <div class="auth-card text-center">
                <h1 style="margin-bottom: var(--spacing-sm);">Satvic Realm</h1>
                <p class="text-muted mb-lg">Super Admin Authentication</p>
                
                <form id="login-form" style="text-align:left;">
                    <div class="input-group">
                        <label>Admin Access Email</label>
                        <input type="email" id="email" class="input-control" value="satvicadmin@gmail.com" required>
                    </div>
                    <div class="input-group">
                        <label>Master Password</label>
                        <input type="password" id="password" class="input-control" value="satvictasteadmin123" required>
                    </div>
                    <p id="error-msg" style="color: red; margin-bottom: var(--spacing-sm); display:none;"></p>
                    <button type="submit" class="btn-primary w-100 mt-sm">Enter God Mode</button>
                </form>
            </div>
        </div>
    `;

    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const errorMsg = document.getElementById('error-msg');
        const btn = e.target.querySelector('button');
        
        btn.innerText = "Authenticating...";
        
        try {
            await signInWithEmailAndPassword(auth, email, password);
            window.location.hash = '#/';
        } catch (error) {
            // Auto-provision if missing (for MVP quick start)
            if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
                try {
                    const cred = await createUserWithEmailAndPassword(auth, email, password);
                    await setDoc(doc(db, 'users', cred.user.uid), {
                        name: 'Supreme Admin',
                        email: email,
                        role: 'admin'
                    });
                    window.location.hash = '#/';
                } catch (signUpErr) {
                    errorMsg.textContent = signUpErr.message;
                    errorMsg.style.display = 'block';
                    btn.innerText = "Enter God Mode";
                }
            } else {
                errorMsg.textContent = error.message;
                errorMsg.style.display = 'block';
                btn.innerText = "Enter God Mode";
            }
        }
    });
}
