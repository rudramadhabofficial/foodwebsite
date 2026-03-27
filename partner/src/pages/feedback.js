import { auth, db } from '../firebase.js';
import { collection, query, where, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';

export async function renderFeedback(container) {
    container.innerHTML = `
        <div class="d-flex justify-between align-center mb-lg">
            <div>
                <h2>Customer Feedback Inbox</h2>
                <p class="text-muted">Monitor spiritual reflections and reply directly to consumer devices.</p>
            </div>
        </div>

        <div class="card" style="border-top: 4px solid var(--color-primary-maroon); max-width:800px; margin:0 auto;">
            <div id="feedback-list">Checking secure streams...</div>
        </div>
    `;

    async function fetchFeedbacks() {
        const uid = auth.currentUser.uid;
        const qF = query(collection(db, 'feedbacks'), where("restaurant_id", "==", uid));
        const snap = await getDocs(qF);
        const feedbacks = [];
        snap.forEach(d => feedbacks.push({ id: d.id, ...d.data() }));

        const list = document.getElementById('feedback-list');
        if(feedbacks.length === 0) {
            list.innerHTML = '<div class="text-center text-muted" style="padding:40px;">No reviews pending reply.</div>';
            return;
        }

        // Descending sort
        feedbacks.sort((a,b) => new Date(b.created_at) - new Date(a.created_at));

        list.innerHTML = feedbacks.map(f => `
            <div class="mb-md pb-md" style="border-bottom:1px solid var(--color-border);">
                <div class="d-flex justify-between mb-sm align-center">
                    <span style="color:var(--color-accent-gold); font-size:1.2rem; font-weight:bold;">${'★'.repeat(f.rating)}${'☆'.repeat(5 - f.rating)} (${f.rating}/5)</span>
                    <span class="text-muted" style="font-size:0.8rem;">${new Date(f.created_at).toLocaleString()}</span>
                </div>
                
                <p style="font-size:1.05rem; margin-bottom:15px; background:var(--color-bg-primary); padding:15px; border-radius:8px; font-style:italic;">"${f.message || f.text || 'No reflection details provided.'}"</p>
                
                ${f.reply ? `
                    <div style="background:var(--color-cream-light); padding:10px 15px; border-radius:8px; margin-bottom:15px; border-left:3px solid var(--color-accent-gold);">
                        <b style="font-size:0.8rem; color:var(--color-accent-gold); display:block; margin-bottom:5px;">Your Official Reply:</b>
                        <p style="margin:0; font-size:0.95rem;">${f.reply}</p>
                    </div>
                ` : `
                    <div class="d-flex gap-sm">
                        <input type="text" id="reply-${f.id}" class="input-control" placeholder="Type a professional public response..." style="padding:10px;">
                        <button class="btn-primary" style="padding:10px 20px;" onclick="sendReply('${f.id}', '${f.consumer_id}')">Push Reply & Save Thread</button>
                        <button class="btn-secondary" style="padding:10px 15px;" onclick="dismissFeedback('${f.id}')">Dismiss</button>
                    </div>
                `}
            </div>
        `).join('');
    }

    fetchFeedbacks();

    window.sendReply = async (feedbackId, consumerId) => {
        const replyText = document.getElementById('reply-'+feedbackId).value;
        if(!replyText) return alert("Response cannot be empty.");

        try {
            await addDoc(collection(db, 'notifications'), {
                target_uid: consumerId,
                type: 'feedback_reply',
                message: "partner response to your reflection: " + replyText,
                is_read: false,
                created_at: new Date().toISOString()
            });

            const { updateDoc } = await import('firebase/firestore');
            await updateDoc(doc(db, 'feedbacks', feedbackId), {
                reply: replyText,
                status: 'replied',
                updated_at: new Date().toISOString()
            });
            
            alert("Secure Ping Sent to Consumer! Original feedback preserved.");
            fetchFeedbacks();
        } catch(e) { alert(e.message); }
    }

    window.dismissFeedback = async (feedbackId) => {
        if(confirm("Archive this review?")) {
            await deleteDoc(doc(db, 'feedbacks', feedbackId));
            fetchFeedbacks();
        }
    }
}
