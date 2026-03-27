import { db } from '../firebase.js';
import { collection, getDocs } from 'firebase/firestore';

export async function renderHome(container) {
    container.innerHTML = `
        <div class="mb-md">
            <!-- Interactive Map View -->
            <div id="map-simulator" style="height:250px; background:var(--color-cream-light); border-radius:8px; display:flex; flex-direction:column; align-items:center; justify-content:center; border:1px solid var(--color-border); position:relative; overflow:hidden;">
                <div id="actual-map" style="position:absolute; top:0; left:0; width:100%; height:100%; z-index:1;"></div>
                
                <div id="loc-overlay" style="z-index:400; background:rgba(255,255,255,0.9); padding:10px 15px; border-radius:8px; box-shadow:0 2px 10px rgba(0,0,0,0.1); text-align:center; position:absolute;">
                    <div style="font-size:0.8rem; color:#6E1025; text-align:center;">
                        <b id="loc-status">Location Services Offline</b><br>
                        <span id="loc-details">Awaiting Permission...</span>
                    </div>
                    <button id="btn-gps" class="btn-primary" style="margin-top:5px; padding:4px 10px; font-size:0.75rem;" onclick="requestLocation()">Grant GPS Signal</button>
                </div>
            </div>
        </div>

        <div class="d-flex gap-sm mb-md">
            <input type="text" id="search-bar" class="input-control" placeholder="Search dish, temple, or town..." style="flex:1;">
        </div>

        <div class="d-flex gap-xs mb-md" style="overflow-x:auto; padding-bottom:5px;">
            <button class="btn-secondary filter-btn active" style="padding:6px 12px; white-space:nowrap; border-radius:20px;" onclick="setFilter('all', this)">All Nodes</button>
            <button class="btn-secondary filter-btn" style="padding:6px 12px; white-space:nowrap; border-radius:20px;" onclick="setFilter('restaurant', this)">Kitchens</button>
            <button class="btn-secondary filter-btn" style="padding:6px 12px; white-space:nowrap; border-radius:20px;" onclick="setFilter('temple', this)">Temples</button>
            <button class="btn-secondary filter-btn" style="padding:6px 12px; white-space:nowrap; border-radius:20px;" onclick="setFilter('seller', this)">Individual Sellers</button>
        </div>

        <h3 class="mb-sm" style="font-size:1.1rem;">Nearest Spiritual Offerings</h3>
        <div id="kitchens-feed">Loading network...</div>
    `;

    let allKitchens = [];
    let userLat = null;
    let userLng = null;
    let activeFilter = 'all';
    let map = null;
    let markers = [];

    // Inject Leaflet dynamically
    if (!document.getElementById('leaflet-css')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
    }
    
    if (!document.getElementById('leaflet-js')) {
        const script = document.createElement('script');
        script.id = 'leaflet-js';
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        script.onload = () => setTimeout(initLeaflet, 100);
        document.head.appendChild(script);
    } else {
        setTimeout(initLeaflet, 100);
    }

    function initLeaflet() {
        if (!window.L) return;
        // Default center roughly North India
        map = L.map('actual-map', { zoomControl: false }).setView([28.61, 77.20], 10);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap'
        }).addTo(map);

        // Render initially available markers
        updateMapMarkers();
    }

    function updateMapMarkers() {
        if (!map) return;
        
        // Clear old markers
        markers.forEach(m => map.removeLayer(m));
        markers = [];

        // Plot filtered kitchens
        const queryStr = document.getElementById('search-bar') ? document.getElementById('search-bar').value.toLowerCase() : '';
        const filtered = allKitchens.filter(k => {
            const matchesType = activeFilter === 'all' || k.type === activeFilter;
            const matchesQuery = k.name.toLowerCase().includes(queryStr) || k.place.toLowerCase().includes(queryStr);
            return matchesType && matchesQuery;
        });

        filtered.forEach(k => {
            if(k.lat && k.lng) {
                const marker = L.marker([parseFloat(k.lat), parseFloat(k.lng)])
                    .bindPopup("<b>" + k.name + "</b><br>" + k.place)
                    .addTo(map);
                markers.push(marker);
            }
        });

        if(userLat && userLng) {
            // Add user marker differently
            const userIcon = L.divIcon({
                className: 'custom-div-icon',
                html: "<div style='background-color:#007BFF; width:15px; height:15px; border-radius:50%; border:3px solid white; box-shadow:0 0 5px rgba(0,0,0,0.5);'></div>",
                iconSize: [20, 20],
                iconAnchor: [10, 10]
            });
            const uMarker = L.marker([userLat, userLng], {icon: userIcon})
                .bindPopup("<b>Your Location</b>")
                .addTo(map);
            markers.push(uMarker);
        }
    }

    window.requestLocation = () => {
        if (navigator.geolocation) {
            document.getElementById('loc-status').innerText = 'Triangulating...';
            navigator.geolocation.getCurrentPosition(position => {
                userLat = position.coords.latitude;
                userLng = position.coords.longitude;
                document.getElementById('loc-status').innerText = 'GPS Lock Acquired';
                document.getElementById('loc-details').innerText = 'Calculating exact coordinates...';
                document.getElementById('loc-overlay').style.display = 'none';

                if(map) {
                    map.setView([userLat, userLng], 13);
                    updateMapMarkers();
                }

                renderList();
            }, err => {
                alert("GPS Denied: Falling back to global unsorted list.");
                document.getElementById('loc-overlay').style.display = 'none';
                renderList();
            });
        }
    };

    async function fetchAll() {
        const snap = await getDocs(collection(db, 'restaurants'));
        snap.forEach(d => allKitchens.push({ id: d.id, ...d.data() }));
        renderList();
        updateMapMarkers();
    }

    function calculateDistance(lat1, lon1, lat2, lon2) {
        if(!lat1 || !lat2) return 9999;
        const R = 6371; 
        const dLat = (parseFloat(lat2)-parseFloat(lat1)) * (Math.PI/180);  
        const dLon = (parseFloat(lon2)-parseFloat(lon1)) * (Math.PI/180); 
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(parseFloat(lat1) * (Math.PI/180)) * Math.cos(parseFloat(lat2) * (Math.PI/180)) * Math.sin(dLon/2) * Math.sin(dLon/2); 
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
        return R * c; 
    }

    window.setFilter = (type, btnElem) => {
        activeFilter = type;
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active', 'bg-gold'));
        btnElem.classList.add('active');
        btnElem.style.background = 'var(--color-accent-gold)';
        btnElem.style.color = '#fff';
        renderList();
        updateMapMarkers();
    };

    document.getElementById('search-bar').addEventListener('input', () => {
        renderList();
        updateMapMarkers();
    });

    function renderList() {
        const feed = document.getElementById('kitchens-feed');
        const queryStr = document.getElementById('search-bar').value.toLowerCase();

        let filtered = allKitchens.filter(k => {
            const matchesType = activeFilter === 'all' || k.type === activeFilter;
            const matchesQuery = k.name.toLowerCase().includes(queryStr) || k.place.toLowerCase().includes(queryStr);
            return matchesType && matchesQuery;
        });

        if(userLat && userLng) {
            filtered.forEach(k => k.distance = calculateDistance(userLat, userLng, k.lat, k.lng));
            filtered.sort((a,b) => a.distance - b.distance);
        }

        if(filtered.length === 0) {
            feed.innerHTML = '<div class="text-center text-muted" style="padding:30px;">No specific nodes found. Change parameters.</div>';
            return;
        }

        feed.innerHTML = filtered.map(k => `
            <div class="card mb-sm p-0" style="overflow:hidden; cursor:pointer; position:relative;" onclick="window.location.hash = '#/restaurant?id=${k.id}'">
                <img src="${k.photo_url || 'https://via.placeholder.com/400x200'}" style="width:100%; height:160px; object-fit:cover;">
                <div style="padding:15px;">
                    <div class="d-flex justify-between align-center mb-xs">
                        <h4 style="margin:0; font-size:1.1rem;">${k.name}</h4>
                        <span style="color:var(--color-accent-gold); font-weight:bold;">★ ${parseFloat(k.rating_avg||5).toFixed(1)}</span>
                    </div>
                    <p class="text-muted" style="margin:0; font-size:0.85rem; display:flex; justify-content:space-between;">
                        <span>${k.place}</span>
                        <span>${k.distance ? k.distance.toFixed(1)+' km' : ''}</span>
                    </p>
                </div>
                ${k.type ? `<div class="badge" style="position:absolute; top:10px; left:10px; background:rgba(255,255,255,0.9); text-transform:uppercase;">${k.type}</div>` : ''}
                <img src="/logo.png" style="position:absolute; top:10px; right:10px; width:40px; height:40px; border-radius:50%; background:white; padding:2px; box-shadow:0 2px 5px rgba(0,0,0,0.3);" onerror="this.style.display='none'">
            </div>
        `).join('');
    }

    fetchAll();
}
