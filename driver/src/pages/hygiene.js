import { Router } from '../router.js';

export async function renderHygiene(container) {
    container.innerHTML = `
        <div class="container" style="max-width: 500px; margin: 40px auto;">
            <div class="card text-center text-white" style="background: var(--color-maroon);">
                <h2 style="color:var(--color-gold-light);">Pre-Shift Hygiene Check</h2>
                <p>Ensure you are wearing a clean shirt and the branded bag.</p>
            </div>
            
            <div class="card mt-md text-center">
                <div id="camera-box" style="width: 100%; height: 300px; background: #ddd; border-radius:10px; display:flex; align-items:center; justify-content:center; margin-bottom:var(--spacing-md);">
                    <p class="text-muted">Camera Feed Offline (Mock)</p>
                </div>
                
                <p class="text-muted mb-md">Take a selfie showing your uniform to unlock the app for today's deliveries.</p>
                
                <button class="btn-primary" style="width:100%; font-size:1.1rem;" onclick="captureSelfie()">Capture & Verify</button>
            </div>
        </div>
    `;

    window.captureSelfie = () => {
        const box = document.getElementById('camera-box');
        box.innerHTML = '<b style="color:green;">Selfie Captured! Analyzing...</b>';
        box.style.background = '#e6ffe6';
        
        setTimeout(() => {
            alert("Hygiene Check Passed! You're ready to deliver.");
            localStorage.setItem('hygiene_checked', 'true');
            Router.navigate('#/');
        }, 1500);
    };
}
