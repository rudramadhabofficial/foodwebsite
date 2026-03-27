import { auth } from '../firebase.js';
import { signInWithEmailAndPassword } from 'firebase/auth';

export async function renderLogin(container) {
    container.innerHTML = `
        <div class="auth-container" style="background:#222;">
            <div class="auth-card" style="box-shadow:0 10px 30px rgba(0,0,0,0.5); border:1px solid #444; background:#333; color:white;">
                <div class="text-center mb-lg">
                    <h1 style="color:white; font-weight:700; margin-bottom:5px;">Fleet Auth</h1>
                    <p style="color:#aaa; font-size:0.9rem;">Military-grade dispatch routing</p>
                </div>
                
                <form id="login-form">
                    <div class="input-group">
                        <label style="color:#ccc;">Official Email Address</label>
                        <input type="email" id="email" class="input-control" placeholder="pilot@satvictaste.com" required style="background:#222; color:white; border-color:#555;">
                    </div>
                    <div class="input-group">
                        <label style="color:#ccc;">Secure PIN</label>
                        <input type="password" id="password" class="input-control" placeholder="••••••••" required style="background:#222; color:white; border-color:#555;">
                    </div>
                    <p id="error-msg" style="color:#ff5252; font-size:0.85rem; display:none;"></p>
                    <button type="submit" class="btn-primary w-100 mt-sm" style="padding:15px; font-size:1.05rem; background:var(--color-primary-maroon); border:none;">Connect to Matrix</button>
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
        
        btn.innerText = "Encrypting Stream...";
        
        try {
            await signInWithEmailAndPassword(auth, email, password);
            window.location.hash = '#/';
        } catch (error) {
            errorMsg.textContent = error.message;
            errorMsg.style.display = 'block';
            btn.innerText = "Connect to Matrix";
        }
    });
}
