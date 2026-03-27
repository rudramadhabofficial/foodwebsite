import { auth } from '../firebase.js';
import { signInWithEmailAndPassword } from 'firebase/auth';

export async function renderLogin(container) {
    container.innerHTML = `
        <div class="auth-container">
            <div class="auth-card" style="border-top: 4px solid var(--color-accent-gold);">
                <div class="text-center mb-lg">
                    <h1 style="color:var(--color-primary-maroon); font-weight:700;">Partner Portal</h1>
                    <p class="text-muted">Enter credentials provided by Satvic HQ</p>
                </div>
                
                <form id="login-form">
                    <div class="input-group">
                        <label>Registered Email Address</label>
                        <input type="email" id="email" class="input-control" placeholder="kitchen@satvictaste.com" required>
                    </div>
                    <div class="input-group">
                        <label>Secure Master Password</label>
                        <input type="password" id="password" class="input-control" placeholder="••••••••" required>
                    </div>
                    <p id="error-msg" style="color: red; font-size:0.85rem; display:none;"></p>
                    <button type="submit" class="btn-primary w-100 mt-sm" style="padding:15px; font-size:1.05rem;">Access Terminal</button>
                    
                    <div class="text-center mt-md text-muted" style="font-size:0.8rem;">
                        Unauthorized access is prohibited. All actions are logged.
                    </div>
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
            errorMsg.textContent = error.message;
            errorMsg.style.display = 'block';
            btn.innerText = "Access Terminal";
        }
    });
}
