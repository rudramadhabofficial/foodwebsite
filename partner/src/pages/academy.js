import { auth, db } from '../firebase.js';
import { collection, query, where, getDocs } from 'firebase/firestore';

export async function renderAcademy(container) {
    container.innerHTML = `
        <div class="d-flex justify-between align-center mb-lg">
            <div>
                <h2>Deep Learning Academy</h2>
                <p class="text-muted">Interact with training structures deployed by centralized Admin HQ.</p>
            </div>
        </div>

        <div class="card" style="border-top: 4px solid var(--color-primary-maroon);">
            <h3 class="mb-sm">Active Server Modules</h3>
            <p class="text-muted mb-md" style="font-size:0.85rem;">Note: Only Admin HQ can push explicit video algorithms to this terminal.</p>
            
            <div class="grid-2">
                <!-- Video Player Container -->
                <div style="border-radius:8px; overflow:hidden; background:#000; display:flex; justify-content:center; align-items:center;">
                    <div id="youtubePlayer"></div>
                </div>

                <!-- Playlist -->
                <div>
                    <h4 class="mb-sm">Playlist Queue</h4>
                    <div id="playlistItems" style="max-height:315px; overflow-y:auto; border:1px solid var(--color-border); border-radius:4px;">
                        <div class="text-center text-muted p-sm">Retrieving datalinks...</div>
                    </div>
                    <div class="d-flex justify-between mt-sm">
                        <label class="d-flex align-center gap-xs text-muted" style="font-size:0.85rem; cursor:pointer;">
                            <input type="checkbox" id="autoplayNext" checked> Auto-play specific sequence
                        </label>
                    </div>
                </div>
            </div>
        </div>
    `;

    const uid = auth.currentUser.uid;

    window.playlist = [];
    window.currentVideoIndex = 0;
    window.player = null;
    window.isPlayerReady = false;

    function extractVideoId(url) {
        const patterns = [
            /(?:youtube\.com\/watch\?v=|youtu.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
            /youtube\.com\/watch\?.*v=([^&\n?#]+)/
        ];
        for (let pattern of patterns) {
            const match = url.match(pattern);
            if (match && match[1]) return match[1];
        }
        return null;
    }

    async function fetchVideos() {
        const q = query(collection(db, 'academy_videos'), where("restaurant_id", "==", uid));
        const snap = await getDocs(q);
        const videos = [];
        snap.forEach(d => videos.push({ id: d.id, ...d.data() }));

        const playlistContainer = document.getElementById('playlistItems');
        if(videos.length === 0) {
            playlistContainer.innerHTML = '<div class="p-sm text-center text-muted">No external knowledge linked by HQ.</div>';
            return;
        }

        window.playlist = videos.map(v => ({
            id: extractVideoId(v.url) || 'dQw4w9WgXcQ', // fallback if invalid
            title: v.title,
            originalId: v.id
        }));

        updatePlaylistDisplay();
        loadYouTubeAPI();
    }

    function loadYouTubeAPI() {
        if (window.YT && window.YT.Player) {
            initializePlayer();
            return;
        }
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
    }

    window.onYouTubeIframeAPIReady = function() {
        initializePlayer();
    };

    function initializePlayer() {
        if (window.player) {
            window.player.destroy();
        }

        const firstVideo = window.playlist[0] ? window.playlist[0].id : 'dQw4w9WgXcQ';

        window.player = new YT.Player('youtubePlayer', {
            height: '315',
            width: '100%',
            videoId: firstVideo,
            playerVars: {
                autoplay: 0,
                controls: 1,
                rel: 0,
                showinfo: 0,
                modestbranding: 1
            },
            events: {
                'onReady': onPlayerReady,
                'onStateChange': onPlayerStateChange
            }
        });
    }

    function onPlayerReady(event) {
        window.isPlayerReady = true;
    }

    function onPlayerStateChange(event) {
        if (event.data === YT.PlayerState.ENDED) {
            const autoplayCheckbox = document.getElementById('autoplayNext');
            if (autoplayCheckbox && autoplayCheckbox.checked && window.playlist.length > 1) {
                setTimeout(() => window.playNext(), 1000);
            }
        }
    }

    window.updatePlaylistDisplay = function() {
        const container = document.getElementById('playlistItems');
        if (!container) return;
        
        container.innerHTML = window.playlist.map((video, index) => `
            <div style="padding:10px; cursor:pointer; display:flex; align-items:center; gap:10px; border-bottom:1px solid var(--color-border); background:${index === window.currentVideoIndex ? 'var(--color-accent-gold-light)' : 'transparent'};" onclick="playVideo(${index})">
                <img src="https://img.youtube.com/vi/${video.id}/default.jpg" style="width:80px; height:60px; object-fit:cover; border-radius:4px; min-width:80px;">
                <div style="flex:1;">
                    <b style="font-size:0.9rem; color:var(--color-primary-maroon);">${video.title}</b>
                    <div style="font-size:0.75rem; color:var(--color-text-muted);">${index === window.currentVideoIndex ? '▶ Currently Playing' : 'Queued'}</div>
                </div>
            </div>
        `).join('');
    };

    window.playVideo = function(index) {
        if (index < 0 || index >= window.playlist.length || !window.isPlayerReady) return;
        window.currentVideoIndex = index;
        window.player.loadVideoById(window.playlist[index].id);
        window.player.playVideo();
        window.updatePlaylistDisplay();
    };

    window.playNext = function() {
        if (window.playlist.length === 0) return;
        const nextIndex = (window.currentVideoIndex + 1) % window.playlist.length;
        window.playVideo(nextIndex);
    };

    fetchVideos();
}
