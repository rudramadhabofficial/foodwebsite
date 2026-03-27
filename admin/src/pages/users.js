import { supabase } from '../supabaseClient.js';

export async function renderUsers(container) {
    container.innerHTML = `
        <div class="container">
            <h2 class="mb-md">Partner & Driver Management</h2>
            
            <div class="grid-3 mb-md">
                <div class="card" style="border-top: 4px solid var(--color-maroon);">
                    <h3 class="mb-sm">Create Partner (Kitchen)</h3>
                    <div class="input-group">
                        <label>Kitchen Name</label>
                        <input type="text" id="partner-name" class="input-control" placeholder="Govinda's Cafe">
                    </div>
                    <div class="input-group">
                        <label>Email (Login ID)</label>
                        <input type="email" id="partner-email" class="input-control" placeholder="govinda@partner.com">
                    </div>
                    <div class="input-group">
                        <label>Password</label>
                        <input type="password" id="partner-pass" class="input-control">
                    </div>
                    <button class="btn-primary w-100" style="width:100%;" onclick="createAccount('partner')">Generate Credentials</button>
                </div>
                
                <div class="card" style="border-top: 4px solid var(--color-gold);">
                    <h3 class="mb-sm">Create Driver (Fleet)</h3>
                    <div class="input-group">
                        <label>Driver Name</label>
                        <input type="text" id="driver-name" class="input-control" placeholder="Ramesh">
                    </div>
                    <div class="input-group">
                        <label>Email (Login ID)</label>
                        <input type="email" id="driver-email" class="input-control" placeholder="ramesh@fleet.com">
                    </div>
                    <div class="input-group">
                        <label>Role</label>
                        <select id="driver-type" class="input-control">
                             <option value="driver_short">Short Distance (Local Fleet)</option>
                             <option value="driver_long">Long Distance (3PL Relay)</option>
                        </select>
                    </div>
                    <div class="input-group">
                        <label>Password</label>
                        <input type="password" id="driver-pass" class="input-control">
                    </div>
                    <button class="btn-primary" style="width:100%;" onclick="createAccount('driver')">Generate Credentials</button>
                </div>

                <div class="card bg-cream" style="border: 2px dashed var(--color-gold-dark);">
                    <h3 class="mb-sm">Content CMS & Academy</h3>
                    <p class="text-muted mb-md">Upload training modules or manage app-wide Test Kitchen Polls.</p>
                    
                    <div class="input-group">
                        <label>Module Title</label>
                        <input type="text" id="academy-title" class="input-control" placeholder="Hygiene Standard 101">
                    </div>
                    <div class="input-group">
                        <label>Video URL (Cloudinary/YouTube)</label>
                        <input type="url" id="academy-url" class="input-control" placeholder="https://...">
                    </div>
                    <button class="btn-secondary mb-md" style="width:100%;" onclick="uploadAcademy()">Publish to Pocket Academy</button>
                    
                    <hr style="margin: 15px 0; border: 0; border-top: 1px solid var(--color-gold);">
                    
                    <div class="input-group">
                        <label>Poll Question</label>
                        <input type="text" id="poll-q" class="input-control" placeholder="Should we introduce vegan sweets?">
                    </div>
                    <button class="btn-secondary" style="width:100%;" onclick="createPoll()">Publish Test Kitchen Poll</button>
                    <p id="cms-msg" class="text-muted mt-sm" style="display:none; color:green;"></p>
                </div>
            </div>

            <h3 class="mt-lg mb-sm">Dispute & Support Desk</h3>
            <div class="card">
                <table style="width:100%; text-align:left; border-collapse:collapse; font-size: 0.9rem;">
                    <thead>
                        <tr style="border-bottom: 2px solid var(--color-gold); background: var(--color-cream-dark);">
                            <th style="padding:10px;">Complaint ID</th>
                            <th style="padding:10px;">User</th>
                            <th style="padding:10px;">Target (Partner/Driver)</th>
                            <th style="padding:10px;">Issue</th>
                            <th style="padding:10px;">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <!-- Mock Disputes -->
                        <tr style="border-bottom: 1px solid var(--color-cream-dark);">
                            <td style="padding:10px;">#CMP-992</td>
                            <td style="padding:10px;">Neha S.</td>
                            <td style="padding:10px; color:var(--color-maroon);">Driver Ramesh</td>
                            <td style="padding:10px;">Food spilled during transit.</td>
                            <td style="padding:10px;">
                                <button class="btn-secondary mb-xs" style="padding:4px;" onclick="alert('Issued ₹50 Refund')">Issue Refund</button><br>
                                <button class="btn-primary" style="background:red; padding:4px;" onclick="alert('Strike Added to Ramesh')">Add Strike to Driver</button>
                            </td>
                        </tr>
                        <tr style="border-bottom: 1px solid var(--color-cream-dark);">
                            <td style="padding:10px;">#CMP-881</td>
                            <td style="padding:10px;">Vikas B.</td>
                            <td style="padding:10px; color:var(--color-maroon);">Jain Bhojnalaya</td>
                            <td style="padding:10px;">Requested no potato, but found potato.</td>
                            <td style="padding:10px;">
                                <button class="btn-secondary mb-xs" style="padding:4px;" onclick="alert('Warning Sent')">Send Warning</button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

    window.createAccount = async (type) => {
        const name = document.getElementById(`${type}-name`).value;
        const email = document.getElementById(`${type}-email`).value;
        const pass = document.getElementById(`${type}-pass`).value;
        const subtype = type === 'driver' ? document.getElementById('driver-type').value : 'partner';

        if (!name || !email || !pass) return alert('All fields required');

        // Due to Supabase Browser limits, we can't create an Auth User securely from the frontend without logging out.
        // Instead, we insert the request into an 'account_invites' table for the backend/admin to process.
        
        const { error } = await supabase.from('account_invites').insert({
            name, email, password_temp: pass, role: subtype
        });
        
        if (error) {
            alert('Error creating account request: ' + error.message);
        } else {
            alert(`Successfully inserted ${type} invite into database!`);
            document.getElementById(`${type}-name`).value = '';
            document.getElementById(`${type}-email`).value = '';
            document.getElementById(`${type}-pass`).value = '';
        }
    };

    window.uploadAcademy = async () => {
        const title = document.getElementById('academy-title').value;
        const url = document.getElementById('academy-url').value;
        if (!title || !url) return alert('Fill title and URL');
        
        const { error } = await supabase.from('academy_modules').insert({ title, video_url: url });
        if (error) return alert(error.message);
        
        document.getElementById('academy-title').value = '';
        document.getElementById('academy-url').value = '';
        document.getElementById('cms-msg').innerText = 'Academy Video Published to Database!';
        document.getElementById('cms-msg').style.display = 'block';
    };

    window.createPoll = async () => {
        const question = document.getElementById('poll-q').value;
        if (!question) return alert('Enter a poll question');
        
        const { error } = await supabase.from('kitchen_polls').insert({ question });
        if (error) return alert(error.message);
        
        document.getElementById('poll-q').value = '';
        document.getElementById('cms-msg').innerText = 'Poll Published to Database!';
        document.getElementById('cms-msg').style.display = 'block';
    };
}
