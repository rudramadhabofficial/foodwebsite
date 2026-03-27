import { supabase } from '../supabaseClient.js';

export async function renderSearch(container) {
    container.innerHTML = `
        <div class="container">
            <h2 class="text-center" style="margin-bottom: var(--spacing-lg);">Global Food Item Search</h2>
            
            <div class="input-group" style="max-width: 600px; margin: 0 auto;">
                <input type="text" id="search-input" class="input-control" placeholder="Search for pure-veg thalis, prasad, etc...">
            </div>

            <div class="d-flex justify-between mb-md" style="max-width: 600px; margin: 0 auto; gap: 10px; overflow-x: auto;">
                <button class="btn-secondary filter-btn" data-type="all" style="background: var(--color-maroon); color: white;">All</button>
                <button class="btn-secondary filter-btn" data-type="thali">Thalis</button>
                <button class="btn-secondary filter-btn" data-type="prasad">Prasad</button>
                <button class="btn-secondary filter-btn" data-type="grocery">Grocery & Items</button>
            </div>

            <div id="items-grid" class="grid-3 mt-md"></div>
            
            <!-- Floating Cart Icon -->
            <button class="btn-primary" style="position: fixed; bottom: 20px; right: 20px; border-radius: 50%; width: 60px; height: 60px; box-shadow: var(--shadow-lg);" onclick="window.location.hash='#/cart'">
                🛒
            </button>
        </div>
    `;

    const searchInput = document.getElementById('search-input');
    const filterBtns = document.querySelectorAll('.filter-btn');
    let currentFilter = 'all';

    filterBtns.forEach(btn => btn.addEventListener('click', (e) => {
        filterBtns.forEach(b => {
             b.style.background = 'transparent';
             b.style.color = 'var(--color-maroon)';
        });
        e.target.style.background = 'var(--color-maroon)';
        e.target.style.color = 'white';
        currentFilter = e.target.dataset.type;
        fetchItems(searchInput.value, currentFilter);
    }));

    searchInput.addEventListener('input', (e) => {
        fetchItems(e.target.value, currentFilter);
    });

    fetchItems();

    async function fetchItems(query = '', type = 'all') {
        let supabaseQuery = supabase.from('food_items').select('*, restaurants(name)');
        
        if (query) {
            supabaseQuery = supabaseQuery.ilike('name', `%${query}%`);
        }
        if (type !== 'all') {
            supabaseQuery = supabaseQuery.eq('item_type', type);
        }

        const { data, error } = await supabaseQuery.limit(20);
        const grid = document.getElementById('items-grid');
        
        if (error || !data || data.length === 0) {
            grid.innerHTML = `<p class="text-center" style="grid-column:1/-1;">No items found in database.</p>`;
            return;
        }
        grid.innerHTML = data.map(item => renderItemCard(item)).join('');
    }

    function renderItemCard(item) {
        return `
            <div class="card">
                <div class="d-flex justify-between align-center mb-sm">
                    <span class="badge">${item.item_type.toUpperCase()}</span>
                    <span style="font-size: 0.8rem; color: var(--color-text-muted);">${item.restaurants?.name || ''}</span>
                </div>
                <h4 style="margin:0;">${item.name}</h4>
                <p class="card-subtitle mt-sm mb-md">${item.description || 'Pure satvik preparation'}</p>
                <div class="d-flex justify-between align-center">
                    <strong style="color: var(--color-maroon);">₹${item.price}</strong>
                    <button class="btn-gold" onclick="addToCart('${item.id}', '${item.name.replace(/'/g, "\\'")}', ${item.price}, '${item.restaurant_id}')">Add to Cart</button>
                </div>
            </div>
        `;
    }

    window.addToCart = (id, name, price, restaurant_id) => {
        let cart = JSON.parse(localStorage.getItem('satvic_cart') || '[]');
        const existing = cart.find(i => i.id === id);
        if (existing) {
            existing.qty += 1;
        } else {
            cart.push({ id, name, price, qty: 1, restaurant_id });
        }
        localStorage.setItem('satvic_cart', JSON.stringify(cart));
        alert(`${name} added to cart!`);
    };
}
