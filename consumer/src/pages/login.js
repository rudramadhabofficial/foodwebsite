import { auth, db } from '../firebase.js';
import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

export async function renderLogin(container) {
    container.innerHTML = `
        <div class="auth-container" style="background:#fff;">
            <div class="auth-card" style="box-shadow:none; border:1px solid #eee;">
                <div class="text-center mb-lg">
                    <h1 style="color:var(--color-primary-maroon); font-weight:700;">Welcome to Satvic Taste</h1>
                    <p class="text-muted">Enter mobile number to unlock ecosystem</p>
                </div>
                
                <form id="phone-form">
                    <div class="input-group">
                        <label>Exact Mobile Node (+91...)</label>
                        <input type="tel" id="p-number" class="input-control" placeholder="+919999999999" required value="+91">
                    </div>
                    
                    <!-- Pre-collection of profile data upon OTP trigger per user requirement -->
                    <div class="input-group">
                        <label>Preferred Name</label>
                        <input type="text" id="p-name" class="input-control" placeholder="Ravi Kumar" required>
                    </div>
                    <div class="input-group">
                        <label>Home Drop Address</label>
                        <textarea id="p-address" class="input-control" rows="2" placeholder="Unit 4A, Green Park" required></textarea>
                    </div>
                    <div class="input-group">
                        <label>Town / PIN Filter String</label>
                        <input type="text" id="p-pin" class="input-control" placeholder="South Delhi 110016" required>
                    </div>

                    <div id="recaptcha-container" class="mt-sm mb-sm text-center"></div>
                    
                    <button type="submit" id="send-otp-btn" class="btn-primary w-100" style="padding:15px; font-size:1.05rem;">Request Secure OTP Payload</button>
                </form>

                <form id="otp-form" class="d-none mt-md">
                    <hr style="border:0; border-top:1px dashed var(--color-border); margin:15px 0;">
                    <div class="input-group">
                        <label>6-Digit Auth Token</label>
                        <input type="text" id="p-otp" class="input-control" placeholder="123456" required>
                    </div>
                    <button type="submit" id="verify-otp-btn" class="btn-gold w-100" style="padding:15px; font-size:1.05rem;">Verify & Enter Ecosystem</button>
                </form>
            </div>
        </div>
    `;

    // Recaptcha mechanism
    window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        'size': 'normal',
        'callback': (response) => {
            // ready to send
        }
    });

    let confirmationResult = null;

    document.getElementById('phone-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const phoneNumber = document.getElementById('p-number').value;
        const btn = document.getElementById('send-otp-btn');
        btn.innerText = "Transmitting OTP Payload...";

        try {
            confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, window.recaptchaVerifier);
            document.getElementById('otp-form').classList.remove('d-none');
            document.getElementById('phone-form').querySelector('fieldset')?.setAttribute('disabled', 'disabled'); // or just hide inputs
            btn.innerText = "Payload Sent!";
        } catch (error) {
            alert(error.message);
            window.recaptchaVerifier.render().then(widgetId => grecaptcha.reset(widgetId));
            btn.innerText = "Request Secure OTP Payload";
        }
    });

    document.getElementById('otp-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const code = document.getElementById('p-otp').value;
        const btn = document.getElementById('verify-otp-btn');
        btn.innerText = "Decentralized Verify Triggered...";

        try {
            const result = await confirmationResult.confirm(code);
            const user = result.user;

            // Enforce profile struct logic per prompt
            const docSnap = await getDoc(doc(db, 'users', user.uid));
            if (!docSnap.exists()) {
                await setDoc(doc(db, 'users', user.uid), {
                    phone: document.getElementById('p-number').value,
                    name: document.getElementById('p-name').value,
                    address: document.getElementById('p-address').value,
                    pin: document.getElementById('p-pin').value,
                    role: 'consumer',
                    wallet_balance: 0,
                    created_at: new Date().toISOString()
                });
            } else {
                // Optionally update address if they logged in again with new data, skipping for MVP integrity
            }

            window.location.hash = '#/';
        } catch (error) {
            alert("Token Rejection: " + error.message);
            btn.innerText = "Verify & Enter Ecosystem";
        }
    });
}
