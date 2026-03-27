import { db } from '../firebase.js';
import { collection, getDocs, doc, updateDoc, increment } from 'firebase/firestore';

export async function renderPolls(container) {
    container.innerHTML = `
        <div class="mb-lg">
            <h2 style="color:var(--color-primary-maroon);">Community Engine</h2>
            <p class="text-muted">Engage with polls and network-wide banners pushed by Admin HQ.</p>
        </div>

        <!-- Dynamic Ads Slider Mock -->
        <h4 class="mb-sm text-center">Network Promotions</h4>
        <div id="ads-slider" style="background:#000; height:200px; border-radius:12px; margin-bottom:25px; display:flex; overflow-x:auto; scroll-snap-type: x mandatory; gap:10px; padding:10px; box-shadow:inset 0 0 10px rgba(0,0,0,0.5);">
            <div class="text-muted w-100 text-center" style="align-self:center;">Loading remote graphics...</div>
        </div>

        <h4 class="mb-sm text-center">Interactive Debates</h4>
        <div id="polls-list">Loading community flags...</div>
    `;

    async function loadCampaigns() {
        const snap = await getDocs(collection(db, 'polls_and_ads'));
        const ads = [];
        const polls = [];
        
        snap.forEach(d => {
            if(d.data().type === 'ad') ads.push(d.data());
            if(d.data().type === 'poll') polls.push({id: d.id, ...d.data()});
        });

        // Render Ads slider
        const slider = document.getElementById('ads-slider');
        if(ads.length > 0) {
            slider.innerHTML = ads.map(a => `<img src="${a.content}" style="height:100%; border-radius:8px; scroll-snap-align: center; flex: 0 0 auto;">`).join('');
        } else {
            slider.innerHTML = `<div class="w-100 text-center" style="color:white; align-self:center; font-family:'Lora',serif; opacity:0.5;">No network banners active.</div>`;
        }

        // Render Polls
        const pList = document.getElementById('polls-list');
        if(polls.length === 0) {
            pList.innerHTML = '<div class="card text-center text-muted">No civil debates currently ongoing.</div>';
            return;
        }

        pList.innerHTML = polls.map(p => {
            const totalVotes = p.options[0].votes + p.options[1].votes;
            const p1 = totalVotes === 0 ? 0 : Math.round((p.options[0].votes/totalVotes)*100);
            const p2 = totalVotes === 0 ? 0 : Math.round((p.options[1].votes/totalVotes)*100);
            
            return `
                <div class="card mb-md" style="border-top: 4px solid var(--color-accent-gold);">
                    <h3 style="font-size:1.1rem; line-height:1.4; text-align:center; margin-bottom:15px; font-weight:700;">"${p.question}"</h3>
                    
                    <div class="d-flex justify-between align-center mb-xs">
                        <span style="font-size:0.9rem; font-weight:bold;">${p.options[0].text}</span>
                        <b style="color:var(--color-primary-maroon);">${p1}%</b>
                    </div>
                    <div style="width:100%; height:8px; background:#eee; border-radius:4px; margin-bottom:15px; overflow:hidden;">
                        <div style="height:100%; width:${p1}%; background:var(--color-primary-maroon);"></div>
                    </div>

                    <div class="d-flex justify-between align-center mb-xs">
                        <span style="font-size:0.9rem; font-weight:bold;">${p.options[1].text}</span>
                        <b style="color:var(--color-accent-gold);">${p2}%</b>
                    </div>
                    <div style="width:100%; height:8px; background:#eee; border-radius:4px; margin-bottom:20px; overflow:hidden;">
                        <div style="height:100%; width:${p2}%; background:var(--color-accent-gold);"></div>
                    </div>

                    <div class="d-flex gap-sm">
                        <button class="btn-primary w-100" style="padding:10px; font-size:0.8rem;" onclick="castVote('${p.id}', 0)">Vote Yield A</button>
                        <button class="btn-gold w-100" style="padding:10px; font-size:0.8rem;" onclick="castVote('${p.id}', 1)">Vote Yield B</button>
                    </div>
                    <div class="text-muted text-center mt-sm" style="font-size:0.75rem;">Total Engine Votes: ${totalVotes}</div>
                </div>
            `;
        }).join('');
    }

    loadCampaigns();

    window.castVote = async (pollId, optionIndex) => {
        try {
            // Very naive voting push (overwrites directly for MVP, proper uses transactions)
            const ref = doc(db, 'polls_and_ads', pollId);
            const snap = await getDoc(ref);
            const currentOpts = snap.data().options;
            currentOpts[optionIndex].votes += 1;
            
            await updateDoc(ref, { options: currentOpts });
            alert("Signal Registered Successfully!");
            loadCampaigns();
        } catch(e) { alert(e.message); }
    }
}
