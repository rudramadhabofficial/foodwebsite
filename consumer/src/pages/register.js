import { supabase } from '../supabaseClient.js';
import { Router } from '../router.js';

export async function renderRegister(container) {
    container.innerHTML = `
        <div class="auth-container">
            <div class="auth-hero">
                <h1>Begin Your Journey</h1>
                <p>Join the Satvic Taste family for pure, wholesome meals prepared with devotion and care.</p>
            </div>
            <div class="auth-form-wrapper">
                <div class="auth-form">
                    <h2 class="text-center" style="margin-bottom: var(--spacing-xl);">Create Account</h2>
                    <form id="register-form">
                        <div class="input-group">
                            <label for="name">Full Name</label>
                            <input type="text" id="name" class="input-control" required placeholder="Rahul Sharma">
                        </div>
                        <div class="input-group">
                            <label for="phone">Phone Number</label>
                            <input type="tel" id="phone" class="input-control" required placeholder="+91 9876543210">
                        </div>
                        <div class="input-group">
                            <label for="email">Email Address</label>
                            <input type="email" id="email" class="input-control" required placeholder="name@example.com">
                        </div>
                        <div class="input-group">
                            <label for="password">Password</label>
                            <input type="password" id="password" class="input-control" required placeholder="••••••••">
                        </div>
                        <p id="error-msg" style="color: red; margin-bottom: var(--spacing-sm); display:none;"></p>
                        <button type="submit" class="btn-primary" style="width: 100%; margin-top: var(--spacing-md);">Sign Up</button>
                    </form>
                    <p class="text-center" style="margin-top: var(--spacing-lg);">Already have an account? <a href="#/login" style="color: var(--color-maroon); font-weight: bold;">Log in</a></p>
                </div>
            </div>
        </div>
    `;

    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('name').value;
        const phone = document.getElementById('phone').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const errorMsg = document.getElementById('error-msg');
        
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    name,
                    phone,
                    role: 'consumer' // Mark this user as consumer
                }
            }
        });

        if (error) {
            errorMsg.textContent = error.message;
            errorMsg.style.display = 'block';
        } else {
            alert('Account created! You have been logged in.');
            Router.navigate('#/');
        }
    });
}
