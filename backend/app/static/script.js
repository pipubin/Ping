// Ping Frontend JavaScript

const API_BASE = 'http://127.0.0.1:8000/api/v1';
const TOKEN_KEY = 'access_token';
const EMAIL_KEY = 'user_email';

// DOM Elements
const authSection = document.getElementById('auth-section');
const profileSection = document.getElementById('profile-section');
const apiTestSection = document.getElementById('api-test-section');

const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const registerBtn = document.getElementById('register-btn');
const loginBtn = document.getElementById('login-btn');
const logoutBtn = document.getElementById('logout-btn');
const authMessage = document.getElementById('auth-message');

const walletInfo = document.getElementById('wallet-info');
const userEmail = document.getElementById('user-email');
const profileMessage = document.getElementById('profile-message');
const refreshWalletBtn = document.getElementById('refresh-wallet-btn');
const myPingsBtn = document.getElementById('my-pings-btn');
const testApiBtn = document.getElementById('test-api-btn');

// Map elements
const mapStatusElement = document.getElementById('map-status');
const userPingsCount = document.getElementById('user-pings-count');

const testHealthBtn = document.getElementById('test-health-btn');
const testWalletBtn = document.getElementById('test-wallet-btn');
const testPingsBtn = document.getElementById('test-pings-btn');
const apiOutput = document.getElementById('api-output');

// Map variables
let map = null;
let draftMarker = null;
let pingMarkers = [];

// Search variables
let searchResults = [];
let selectedIndex = -1;

// Route variables
let routingCtrl = null;
let fromPt = null;
let toPt = null;
let routeMarkers = [];

// Interactive picking variables
let pickMode = null; // 'from' | 'to' | null
let interactiveFromMarker = null;
let interactiveToMarker = null;

// Utility Functions
async function safeJson(response) {
    const text = await response.text();
    try {
        return JSON.parse(text);
    } catch {
        throw new Error(text || `HTTP ${response.status}`);
    }
}

function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
}

function removeToken() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EMAIL_KEY);
}

function showMessage(element, message, type = 'info') {
    element.textContent = message;
    element.className = `message ${type}`;
    element.style.display = 'block';
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        element.style.display = 'none';
    }, 5000);
}

function formatJSON(obj) {
    return JSON.stringify(obj, null, 2);
}

// API Functions
async function makeRequest(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const token = getToken();
    
    const config = {
        headers: {
            'Content-Type': 'application/json',
            ...options.headers
        },
        ...options
    };
    
    if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    
    try {
        const response = await fetch(url, config);
        
        if (!response.ok) {
            const error = await safeJson(response);
            return { success: false, error: error.detail || error.message || `HTTP ${response.status}` };
        }
        
        // Handle 204 No Content responses
        if (response.status === 204) {
            return { success: true, data: null };
        }
        
        const data = await safeJson(response);
        return { success: true, data };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

async function registerUser(email, password) {
    return await makeRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password })
    });
}

async function loginUser(email, password) {
    return await makeRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
    });
}

async function getWallet() {
    return await makeRequest('/wallet/me');
}

async function getHealth() {
    return await makeRequest('/health');
}

async function createPing(data) {
    return await makeRequest('/pings', {
        method: 'POST',
        body: JSON.stringify(data)
    });
}

// Create route ping with enhanced data
async function createRoutePing(fromPoint, toPoint, bidAmount) {
    // Get message from textarea or auto-generate
    const messageInput = document.getElementById('messageInput');
    const customMessage = messageInput?.value?.trim() || '';
    
    // Build auto message if no custom message provided
    const fromAddr = fromPoint.address || `${fromPoint.lat.toFixed(6)}, ${fromPoint.lon.toFixed(6)}`;
    const toAddr = toPoint.address || `${toPoint.lat.toFixed(6)}, ${toPoint.lon.toFixed(6)}`;
    const autoMessage = buildAutoMessage(fromAddr, toAddr, bidAmount);
    
    const payload = {
        title: 'Маршрутный Ping',
        message: customMessage || autoMessage,
        lat: fromPoint.lat,
        lon: fromPoint.lon,
        from_lat: fromPoint.lat,
        from_lon: fromPoint.lon,
        to_lat: toPoint.lat,
        to_lon: toPoint.lon,
        bid_amount: bidAmount ? parseFloat(bidAmount) : null,
        visibility: 'public'
    };
    
    // Add address information if available
    if (fromPoint.address) {
        payload.from_address = fromPoint.address;
    }
    if (toPoint.address) {
        payload.to_address = toPoint.address;
    }
    
    return await createPing(payload);
}

async function getMyPings() {
    return await makeRequest('/pings/mine');
}

async function getPingsInBbox(minLat, minLon, maxLat, maxLon) {
    const params = new URLSearchParams({
        min_lat: minLat,
        min_lon: minLon,
        max_lat: maxLat,
        max_lon: maxLon
    });
    return await makeRequest(`/pings?${params}`);
}

async function deletePing(pingId) {
    return await makeRequest(`/pings/${pingId}`, {
        method: 'DELETE'
    });
}

// Search Functions
async function searchLocation(query) {
    if (!query || query.trim().length < 3) {
        return [];
    }
    
    try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1&accept-language=ru,uk,en`;
        
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        
        return data.map(item => ({
            title: item.display_name.split(',')[0],
            description: item.display_name,
            lat: parseFloat(item.lat),
            lon: parseFloat(item.lon),
            boundingbox: item.boundingbox
        }));
    } catch (error) {
        console.error('Search error:', error);
        return [];
    }
}

function displaySearchResults(results) {
    const searchResultsContainer = document.getElementById('search-results');
    
    if (!results || results.length === 0) {
        searchResultsContainer.classList.remove('show');
        return;
    }
    
    searchResults = results;
    selectedIndex = -1;
    
    const html = results.map((result, index) => `
        <div class="search-result-item" data-index="${index}">
            <div class="search-result-title">${result.title}</div>
            <div class="search-result-description">${result.description}</div>
        </div>
    `).join('');
    
    searchResultsContainer.innerHTML = html;
    searchResultsContainer.classList.add('show');
    
    // Add click handlers
    searchResultsContainer.querySelectorAll('.search-result-item').forEach((item, index) => {
        item.addEventListener('click', () => selectSearchResult(index));
    });
}

function selectSearchResult(index) {
    if (index < 0 || index >= searchResults.length) return;
    
    const result = searchResults[index];
    
    // Center map on selected location
    if (result.boundingbox) {
        // Use bounding box if available for better view
        const bounds = [
            [parseFloat(result.boundingbox[0]), parseFloat(result.boundingbox[2])],
            [parseFloat(result.boundingbox[1]), parseFloat(result.boundingbox[3])]
        ];
        map.fitBounds(bounds, { padding: [20, 20] });
    } else {
        // Fall back to point zoom
        map.setView([result.lat, result.lon], 16);
    }
    
    // Clear search results
    document.getElementById('search-results').classList.remove('show');
    document.getElementById('search-input').value = result.title;
    
    // Optional: Add a temporary marker
    if (window.searchMarker) {
        map.removeLayer(window.searchMarker);
    }
    
    window.searchMarker = L.marker([result.lat, result.lon])
        .addTo(map)
        .bindPopup(`📍 ${result.title}`)
        .openPopup();
    
    // Remove the marker after 3 seconds
    setTimeout(() => {
        if (window.searchMarker) {
            map.removeLayer(window.searchMarker);
            window.searchMarker = null;
        }
    }, 3000);
}

function hideSearchResults() {
    setTimeout(() => {
        document.getElementById('search-results').classList.remove('show');
    }, 200); // Small delay to allow clicks to register
}

// Enhanced geocoding function for simplified addresses with detailed address extraction
async function geocodeAddress(streetAndHouse, city = null) {
    if (!streetAndHouse || streetAndHouse.trim().length < 3) {
        throw new Error('Address too short');
    }
    
    // If city is not provided, get it from selector
    if (!city) {
        const citySelector = document.getElementById('citySelector');
        city = citySelector ? citySelector.value : 'Razdelnaya';
    }
    
    // Format full address for geocoding
    const fullAddress = `${streetAndHouse.trim()}, ${city}, Ukraine`;
    
    try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(fullAddress)}&limit=1&addressdetails=1&accept-language=uk,ru,en`;
        
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        
        if (!data.length) {
            throw new Error(`Address not found: ${fullAddress}`);
        }
        
        const result = data[0];
        const address = result.address || {};
        
        // Extract detailed address components
        const street = address.road || address.pedestrian || address.footway || address.path || address.cycleway || address.neighbourhood || '';
        const houseNumber = address.house_number || '';
        const cityName = address.city || address.town || address.village || address.municipality || city;
        
        // Build human-readable address
        let formattedAddress = '';
        if (street) {
            formattedAddress += street;
            if (houseNumber) {
                formattedAddress += ` ${houseNumber}`;
            }
            if (cityName) {
                formattedAddress += `, ${cityName}`;
            }
        } else {
            // Fallback to original input if no detailed components found
            formattedAddress = `${streetAndHouse.trim()}, ${cityName}`;
        }
        
        return {
            lat: parseFloat(result.lat), 
            lon: parseFloat(result.lon), 
            fullAddress: formattedAddress || result.display_name,
            originalQuery: fullAddress
        };
    } catch (error) {
        console.error('Geocoding error:', error);
        throw new Error(error.message || 'Geocoding error');
    }
}

// Original geocoding function for full addresses (for search)
async function geocode(query) {
    if (!query || query.trim().length < 3) {
        throw new Error('Address too short');
    }
    
    try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1&addressdetails=1&accept-language=uk,ru,en`;
        
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        
        if (!data.length) {
            throw new Error('Address not found');
        }
        
        const {lat, lon} = data[0];
        return {lat: parseFloat(lat), lon: parseFloat(lon)};
    } catch (error) {
        console.error('Geocoding error:', error);
        throw new Error(error.message || 'Geocoding error');
    }
}

// Reverse geocoding function to get address from coordinates
async function reverseGeocode(lat, lon) {
    try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&zoom=18&lat=${lat}&lon=${lon}&accept-language=uk,ru,en`;
        
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        const address = data.address || {};
        
        // Extract address components
        const street = address.road || address.pedestrian || address.footway || address.path || address.neighbourhood || '';
        const houseNumber = address.house_number || '';
        const city = address.city || address.town || address.village || address.municipality || '';
        
        // Create short address for input field
        let shortAddress = '';
        if (street) {
            shortAddress = street;
            if (houseNumber) {
                shortAddress += ` ${houseNumber}`;
            }
        }
        
        // Fallback to coordinates if no address found
        if (!shortAddress) {
            shortAddress = `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
        }
        
        // Full address with city
        const fullAddress = city && shortAddress !== `${lat.toFixed(6)}, ${lon.toFixed(6)}` ? 
            `${shortAddress}, ${city}` : shortAddress;
        
        return {
            short: shortAddress,
            full: fullAddress,
            coordinates: `${lat.toFixed(6)}, ${lon.toFixed(6)}`
        };
    } catch (error) {
        console.error('Reverse geocoding error:', error);
        // Fallback to coordinates
        return {
            short: `${lat.toFixed(6)}, ${lon.toFixed(6)}`,
            full: `${lat.toFixed(6)}, ${lon.toFixed(6)}`,
            coordinates: `${lat.toFixed(6)}, ${lon.toFixed(6)}`
        };
    }
}

// Create numbered marker function
function createNumberedMarker(latlng, number, label) {
    const icon = L.divIcon({
        html: `<div class="numbered-marker">
                 <div class="marker-number">${number}</div>
                 <div class="marker-point"></div>
               </div>`,
        className: 'numbered-marker-container',
        iconSize: [30, 40],
        iconAnchor: [15, 40],
        popupAnchor: [0, -40]
    });
    
    const marker = L.marker(latlng, { icon }).bindPopup(label);
    return marker;
}

// Clear route markers
function clearRouteMarkers() {
    routeMarkers.forEach(marker => {
        if (map.hasLayer(marker)) {
            map.removeLayer(marker);
        }
    });
    routeMarkers = [];
}

// Old interactive functions removed - replaced with improved version

// UI Functions
function showAuthSection() {
    authSection.style.display = 'block';
    profileSection.style.display = 'none';
    apiTestSection.style.display = 'none';
    
    // Clear form
    emailInput.value = '';
    passwordInput.value = '';
    authMessage.style.display = 'none';
}

function showProfileSection() {
    authSection.style.display = 'none';
    profileSection.style.display = 'block';
    
    // Set user email
    const email = localStorage.getItem(EMAIL_KEY);
    if (email) {
        userEmail.textContent = email;
    }
    
    // Load wallet info and initialize map
    loadWalletInfo();
    loadMyPingsCount();
    
    // Re-initialize map after section is shown
    setTimeout(() => {
        if (map) {
            map.invalidateSize();
        } else {
            initializeMap();
        }
    }, 100);
}

async function loadWalletInfo() {
    walletInfo.innerHTML = '<div class="loading">Загрузка...</div>';
    
    const result = await getWallet();
    
    if (result.success) {
        const { user_id, balance } = result.data;
        walletInfo.innerHTML = `
            <div class="balance">${balance}</div>
            <div class="currency">Ping Coins</div>
            <div style="margin-top: 10px; font-size: 14px; color: #6c757d;">
                User ID: ${user_id}
            </div>
        `;
        showMessage(profileMessage, 'Wallet data updated', 'success');
    } else {
        walletInfo.innerHTML = `
            <div style="color: #dc3545;">
                Loading error: ${result.error}
            </div>
        `;
        showMessage(profileMessage, `Error: ${result.error}`, 'error');
    }
}

function toggleApiTest() {
    const isVisible = apiTestSection.style.display === 'block';
    apiTestSection.style.display = isVisible ? 'none' : 'block';
    
    if (!isVisible) {
        apiOutput.textContent = 'Select a test to run...';
    }
}

async function loadMyPingsCount() {
    const result = await getMyPings();
    if (result.success) {
        userPingsCount.textContent = result.data.length;
        // Button always remains active; we only show count here
    } else {
        userPingsCount.textContent = "Error";
    }
}

// Load and display my pings list
async function loadMyPingsList() {
    const container = document.getElementById('myPings');
    container.innerHTML = '<div class="loading">Loading Pings list...</div>';
    
    const result = await getMyPings();
    if (result.success) {
                    if (result.data.length === 0) {
                container.innerHTML = '<div class="empty-state">You have no Pings yet</div>';
            return;
        }
        
        container.innerHTML = result.data.map(ping => {
            const routeText = ping.from_lat && ping.to_lat ? 
                `<span class="ping-item-route">Route: ${ping.from_lat.toFixed(3)},${ping.from_lon.toFixed(3)} → ${ping.to_lat.toFixed(3)},${ping.to_lon.toFixed(3)}</span><br>` : '';
            const bidText = ping.bid_amount ? 
                `<span class="ping-item-bid">Bid: ${ping.bid_amount} Ping Coins</span><br>` : '';
            
            return `
                <div class="ping-item" data-ping-id="${ping.id}">
                    <div class="ping-item-info">
                        <div class="ping-item-title">${ping.title || `Ping #${ping.id}`}</div>
                        <div class="ping-item-details">
                            ${ping.message}<br>
                            ${routeText}
                            ${bidText}
                            <span class="ping-item-date">Created: ${new Date(ping.created_at).toLocaleString()}</span>
                        </div>
                    </div>
                    <button class="delete-ping-btn" onclick="deletePingFromList(${ping.id})" data-ping-id="${ping.id}">
                        Delete
                    </button>
                </div>
            `;
        }).join('');
    } else {
        container.innerHTML = `<div class="error-text">Loading error: ${result.error}</div>`;
    }
}

// Delete ping from list
async function deletePingFromList(pingId) {
    if (!confirm(`Delete Ping #${pingId}?`)) return;
    
    const deleteBtn = document.querySelector(`button[data-ping-id="${pingId}"]`);
    if (deleteBtn) {
        deleteBtn.disabled = true;
        deleteBtn.textContent = 'Deleting...';
    }
    
    const result = await deletePing(pingId);
    if (result.success) {
        // Remove from UI
        const pingItem = document.querySelector(`div[data-ping-id="${pingId}"]`);
        if (pingItem) {
            pingItem.remove();
        }
        
        // Remove from map
        const markerToRemove = pingMarkers.find(marker => marker.pingId === pingId);
        if (markerToRemove) {
            map.removeLayer(markerToRemove);
            pingMarkers = pingMarkers.filter(marker => marker.pingId !== pingId);
        }
        
        // Update count
        loadMyPingsCount();
        
        showMessage(profileMessage, 'Ping successfully deleted', 'success');
    } else {
        showMessage(profileMessage, `Deletion error: ${result.error}`, 'error');
        
        // Restore button
        if (deleteBtn) {
            deleteBtn.disabled = false;
            deleteBtn.textContent = 'Delete';
        }
    }
}

// delete all pings feature removed per requirements

function initializeMap() {
    if (map) {
        return; // Map already initialized
    }
    
    try {
        // Initialize map (default center: Razdelnaya, Odessa region, Ukraine)
        map = L.map('map').setView([46.8456, 30.0736], 14);
        
        // Add OpenStreetMap tiles
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(map);
        
        // Map click for pick-mode only (handled below). No ping creation on simple click.
        
        // Load existing pings when map moves
        map.on('moveend', () => {
            loadPingsInView();
        });
        
        // Initial load of pings
        loadPingsInView();
        
        mapStatusElement.textContent = 'Map ready! Click to create Ping';
        mapStatusElement.className = 'map-status success';
        
    } catch (error) {
        console.error('Map initialization failed:', error);
        mapStatusElement.textContent = 'Map loading error';
        mapStatusElement.className = 'map-status error';
    }
}

async function handleMapClick(e) {
    const { lat, lng } = e.latlng;
    
    // Skip if in interactive picking mode (handled by new logic)
    if (window.mapPickingState && window.mapPickingState.activeField) {
        return; // Interactive picking is handled elsewhere
    }
    
    // Normal ping creation mode
    // Remove existing draft marker
    if (draftMarker) {
        map.removeLayer(draftMarker);
        draftMarker = null;
    }
    
    // Add draft marker
    draftMarker = L.marker([lat, lng], {
        draggable: true,
        opacity: 0.7
    }).addTo(map);
    
    // Create simple ping data (no prompt needed for simple pings)
    const pingData = {
        message: "Ping на карте",
        lat: lat,
        lon: lng,
        title: null,
        radius_m: 0,
        visibility: "public"
    };
    
    mapStatusElement.textContent = 'Creating Ping...';
    mapStatusElement.className = 'map-status';
    
    const result = await createPing(pingData);
    
    if (result.success) {
        // Remove draft marker
        map.removeLayer(draftMarker);
        draftMarker = null;
        
        // Add permanent marker
        addPingToMap(result.data, true);
        
        mapStatusElement.textContent = 'Ping created successfully!';
        mapStatusElement.className = 'map-status success';
        
        // Update pings count
        loadMyPingsCount();
        
        setTimeout(() => {
            mapStatusElement.textContent = 'Map ready! Click to create Ping';
        }, 3000);
        
    } else {
        map.removeLayer(draftMarker);
        draftMarker = null;
        
        mapStatusElement.textContent = `Error: ${result.error}`;
        mapStatusElement.className = 'map-status error';
        
        setTimeout(() => {
            mapStatusElement.textContent = 'Map ready! Click to create Ping';
            mapStatusElement.className = 'map-status success';
        }, 5000);
    }
}

async function loadPingsInView() {
    if (!map) return;
    
    const bounds = map.getBounds();
    const result = await getPingsInBbox(
        bounds.getSouth(),
        bounds.getWest(),
        bounds.getNorth(),
        bounds.getEast()
    );
    
    if (result.success) {
        // Clear existing ping markers
        pingMarkers.forEach(marker => map.removeLayer(marker));
        pingMarkers = [];
        
        // Add ping markers
        result.data.forEach(ping => addPingToMap(ping));
        
        console.log(`Loaded ${result.data.length} ping(s) in view area`);
    }
}

function addPingToMap(ping, isOwn = false) {
    // Create custom icon
    const iconColor = isOwn ? '#ff4757' : '#3742fa';
    const iconHtml = `
        <div style="
            background: ${iconColor};
            width: 24px;
            height: 24px;
            border-radius: 50%;
            border: 3px solid white;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            font-size: 12px;
        ">📍</div>
    `;
    
    const customIcon = L.divIcon({
        html: iconHtml,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        popupAnchor: [0, -15],
        className: 'custom-ping-icon'
    });
    
    // Create marker
    const marker = L.marker([ping.lat, ping.lon], { icon: customIcon });
    
    // Create popup content
    const popupContent = createPopupContent(ping, isOwn);
    marker.bindPopup(popupContent);
    
    // Add to map and track
    marker.addTo(map);
    pingMarkers.push(marker);
    
    return marker;
}

function createPopupContent(ping, isOwn = false) {
    const createdAt = new Date(ping.created_at).toLocaleString('ru-RU', {
        year: 'numeric',
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    const ownershipText = isOwn ? '(yours)' : '';
    
    // Enhanced route information with addresses
    let routeInfo = '';
    if (ping.from_lat && ping.to_lat) {
        if (ping.from_address && ping.to_address) {
            routeInfo = `
                <div class="ping-route">
                    <div class="route-header">🚗 <strong>Route:</strong></div>
                    <div class="route-addresses">${ping.from_address} → ${ping.to_address}</div>
                    <div class="route-coords">📍 ${ping.from_lat.toFixed(6)}, ${ping.from_lon.toFixed(6)} → ${ping.to_lat.toFixed(6)}, ${ping.to_lon.toFixed(6)}</div>
                </div>
            `;
        } else {
            routeInfo = `
                <div class="ping-route">
                    <div class="route-header">🚗 <strong>Route:</strong></div>
                    <div class="route-coords">📍 ${ping.from_lat.toFixed(6)}, ${ping.from_lon.toFixed(6)} → ${ping.to_lat.toFixed(6)}, ${ping.to_lon.toFixed(6)}</div>
                </div>
            `;
        }
    }
    
    // Bid information  
    const bidInfo = ping.bid_amount ? `
        <div class="ping-bid">💰 <strong>Bid:</strong> ${ping.bid_amount} Ping Coins</div>
    ` : '';
    
    let content = `
        <div class="ping-popup">
            ${ping.title ? `<div class="ping-title">${ping.title}</div>` : ''}
            <div class="ping-message">${ping.message}</div>
            ${routeInfo ? routeInfo : `<div class="ping-location">📍 <strong>Координаты:</strong> ${ping.lat.toFixed(6)}, ${ping.lon.toFixed(6)}</div>`}
            ${bidInfo}
            <div class="ping-meta">
                📅 <strong>Date:</strong> ${createdAt} ${ownershipText}<br>
                👁️ <strong>Visibility:</strong> ${ping.visibility === 'public' ? 'Public' : 'Private'}
            </div>
    `;
    
    if (isOwn) {
        content += `
            <div class="ping-actions">
                <button class="popup-btn btn-delete" onclick="deletePingById(${ping.id})">
                    🗑️ Delete
                </button>
            </div>
        `;
    }
    
    content += '</div>';
    return content;
}

// Global function for popup buttons
window.deletePingById = async function(pingId) {
    if (!confirm('Delete this Ping?')) return;
    
    const result = await deletePing(pingId);
    if (result.success) {
        // Remove from map
        const markerToRemove = pingMarkers.find(marker => marker.pingId === pingId);
        if (markerToRemove) {
            map.removeLayer(markerToRemove);
            pingMarkers = pingMarkers.filter(marker => marker.pingId !== pingId);
        }
        
        // Reload pings and update count
        loadPingsInView();
        loadMyPingsCount();
        showMessage(profileMessage, 'Ping deleted', 'success');
    } else {
        showMessage(profileMessage, `Deletion error: ${result.error}`, 'error');
    }
}

// showMyPings (alert) removed: UX switched to section panel

async function runApiTest(testName, apiFunction) {
    apiOutput.textContent = `Выполняется тест: ${testName}...`;
    
    const result = await apiFunction();
    
    if (result.success) {
        apiOutput.textContent = `✅ ${testName} - Успех:\n\n${formatJSON(result.data)}`;
    } else {
        apiOutput.textContent = `❌ ${testName} - Ошибка:\n\n${result.error}`;
    }
}

// Event Handlers
async function handleRegister() {
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();
    
    if (!email || !password) {
        showMessage(authMessage, 'Fill in all fields', 'error');
        return;
    }
    
    if (password.length < 6) {
        showMessage(authMessage, 'Пароль должен содержать минимум 6 символов', 'error');
        return;
    }
    
    registerBtn.textContent = 'Регистрация...';
    registerBtn.disabled = true;
    
    const result = await registerUser(email, password);
    
    registerBtn.textContent = 'Зарегистрироваться';
    registerBtn.disabled = false;
    
    if (result.success) {
        showMessage(authMessage, 'Регистрация успешна! Теперь войдите в систему.', 'success');
        passwordInput.value = ''; // Clear password
    } else {
        showMessage(authMessage, `Ошибка регистрации: ${result.error}`, 'error');
    }
}

async function handleLogin() {
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();
    
    if (!email || !password) {
        showMessage(authMessage, 'Fill in all fields', 'error');
        return;
    }
    
    loginBtn.textContent = 'Вход...';
    loginBtn.disabled = true;
    
    const result = await loginUser(email, password);
    
    loginBtn.textContent = 'Войти';
    loginBtn.disabled = false;
    
    if (result.success) {
        const { access_token } = result.data;
        setToken(access_token);
        localStorage.setItem(EMAIL_KEY, email);
        
        showMessage(authMessage, 'Вход выполнен успешно!', 'success');
        
        // Switch to profile after a short delay
        setTimeout(() => {
            showProfileSection();
        }, 1000);
    } else {
        showMessage(authMessage, `Ошибка входа: ${result.error}`, 'error');
    }
}

function handleLogout() {
    removeToken();
    showAuthSection();
}

// Event Listeners
registerBtn.addEventListener('click', handleRegister);
loginBtn.addEventListener('click', handleLogin);
logoutBtn.addEventListener('click', handleLogout);
refreshWalletBtn.addEventListener('click', loadWalletInfo);
testApiBtn.addEventListener('click', toggleApiTest);

// Location buttons removed - manual input only

// Password toggle functionality
document.getElementById('togglePwd').addEventListener('click', function() {
    const passwordInput = document.getElementById('password');
    const toggleBtn = this;
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleBtn.textContent = '🙈';
        toggleBtn.setAttribute('aria-label', 'Hide password');
    } else {
        passwordInput.type = 'password';
        toggleBtn.textContent = '👁️';
        toggleBtn.setAttribute('aria-label', 'Show password');
    }
});

// Search functionality
let searchTimeout;

document.getElementById('search-input').addEventListener('input', async function(e) {
    const query = e.target.value.trim();
    
    // Clear previous timeout
    clearTimeout(searchTimeout);
    
    if (query.length < 3) {
        hideSearchResults();
        return;
    }
    
    // Debounce search
    searchTimeout = setTimeout(async () => {
        const results = await searchLocation(query);
        displaySearchResults(results);
    }, 300);
});

document.getElementById('search-input').addEventListener('blur', hideSearchResults);

document.getElementById('search-input').addEventListener('keydown', function(e) {
    const resultsContainer = document.getElementById('search-results');
    if (!resultsContainer.classList.contains('show')) return;
    
    const items = resultsContainer.querySelectorAll('.search-result-item');
    
    if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
        updateSelectedItem(items);
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedIndex = Math.max(selectedIndex - 1, -1);
        updateSelectedItem(items);
    } else if (e.key === 'Enter') {
        e.preventDefault();
        if (selectedIndex >= 0) {
            selectSearchResult(selectedIndex);
        }
    } else if (e.key === 'Escape') {
        hideSearchResults();
    }
});

document.getElementById('search-btn').addEventListener('click', async function() {
    const query = document.getElementById('search-input').value.trim();
    if (query.length >= 3) {
        const results = await searchLocation(query);
        displaySearchResults(results);
    }
});

function updateSelectedItem(items) {
    items.forEach((item, index) => {
        if (index === selectedIndex) {
            item.classList.add('selected');
        } else {
            item.classList.remove('selected');
        }
    });
}

// === DOM refs ===
const citySel = document.querySelector('#citySelector');          // селект города
// refs - using existing global variables
// fromInp, toInp, bidInp already declared above
const routeBtnNew = document.querySelector('#routeBtn');
const createBtnNew = document.querySelector('#createPingBtn');

// Единое получение города с дефолтом
function getCity() {
  return (citySel && citySel.value && citySel.value.trim()) || 'Раздельная';
}

// Сборка полного адреса для геокодинга
function buildFullAddress(city, raw) {
  const s = (raw || '').trim();
  if (!s) return ''; // вызывающий сам отловит пустое
  return `${s}, ${city}, Україна`;
}

// Геокодинг с addressdetails
async function geocodeFull(q) {
  if (!q) throw new Error('Пустой адрес');
  const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&q=${encodeURIComponent(q)}`;
  const r = await fetch(url, { headers: { 'Accept-Language': 'uk,ru,en' } });
  const arr = await r.json();
  if (!Array.isArray(arr) || arr.length === 0) throw new Error('Адрес не найден: ' + q);
  const best = arr[0];
  const a = best.address || {};
  const street = a.road || a.pedestrian || a.footway || a.path || a.neighbourhood || '';
  const house  = a.house_number ? ` ${a.house_number}` : '';
  const cityTxt= a.city || a.town || a.village || a.municipality || getCity();
  const label  = `${street}${house}${cityTxt ? ', ' + cityTxt : ''}`.trim() || best.display_name;
  return { lat: +best.lat, lon: +best.lon, address_text: label };
}

// Маркеры и маршрут (если уже есть — переиспользуй)
let mFrom = null, mTo = null;
function numberedIcon(n){ return L.divIcon({ className:'numbered-marker', html:`<div class="nm-bubble">${n}</div>`, iconSize:[28,28], iconAnchor:[14,28] }); }

// Основное действие «Проложить»
async function routeAndShow() {
  try {
    const city = getCity();
    const fullFrom = buildFullAddress(city, fromInp.value);
    const fullTo   = buildFullAddress(city, toInp.value);

    if (!fullFrom || !fullTo) {
      alert('Введите адреса в полях «Откуда» и «Куда».');
      return;
    }

    const from = await geocodeFull(fullFrom);
    const to   = await geocodeFull(fullTo);

    // Снести старое
    if (mFrom) map.removeLayer(mFrom); if (mTo) map.removeLayer(mTo);
    if (routingCtrl) { map.removeControl(routingCtrl); routingCtrl = null; }

    // Маркеры 1/2
    mFrom = L.marker([from.lat, from.lon], { icon: numberedIcon(1), draggable: true }).addTo(map);
    mTo   = L.marker([to.lat, to.lon],     { icon: numberedIcon(2), draggable: true }).addTo(map);

    // Маршрут
    routingCtrl = L.Routing.control({
      waypoints: [ L.latLng(from.lat, from.lon), L.latLng(to.lat, to.lon) ],
      router: L.Routing.osrmv1({ serviceUrl: 'https://router.project-osrm.org/route/v1' }),
      addWaypoints: false, draggableWaypoints: false, fitSelectedRoutes: true, show: false
    }).addTo(map);

    // Сохраним для Create
    window.__lastFrom = { ...from };
    window.__lastTo   = { ...to   };
  } catch (e) {
    console.error(e);
    alert(e.message || 'Не удалось проложить маршрут');
  }
}

routeBtnNew?.addEventListener('click', routeAndShow);

// Создание Ping (использует __lastFrom/__lastTo)
createBtnNew?.addEventListener('click', async () => {
  try {
    if (!window.__lastFrom || !window.__lastTo) {
      alert('Сначала проложите маршрут.');
      return;
    }
    const token = localStorage.getItem('access_token');
    const payload = {
      title: 'Маршрутный Ping',
      message: (document.getElementById('messageInput')?.value || '').trim()
               || `Маршрутный запрос: ${window.__lastFrom.address_text} → ${window.__lastTo.address_text}`,
      lat: window.__lastFrom.lat, lon: window.__lastFrom.lon,
      from_lat: window.__lastFrom.lat, from_lon: window.__lastFrom.lon,
      to_lat: window.__lastTo.lat, to_lon: window.__lastTo.lon,
      from_address: window.__lastFrom.address_text,
      to_address: window.__lastTo.address_text,
      bid_amount: (bidInp?.value || null),
      visibility: 'public'
    };

    const r = await fetch('/api/v1/pings', {
      method: 'POST',
      headers: { 'Content-Type':'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify(payload)
    });
    if (!r.ok) throw new Error(await r.text());
    const saved = await r.json();
    alert(`Ping #${saved.id} создан`);
  } catch (e) {
    console.error(e);
    alert(e.message || 'Не удалось создать Ping');
  }
});

// refs - second set (avoid conflicts with above)
const fromInp2 = document.querySelector('#fromInput');
const toInp2   = document.querySelector('#toInput');
const routeBtn  = document.querySelector('#routeBtn');
const createBtn = document.querySelector('#createPingBtn');

// состояние выбора точки
const state = { activeField: null, mFrom: null, mTo: null, routingCtrl: null };

// включение/выключение режима выбора
function setActive(field){ // 'from' | 'to' | null
  state.activeField = field;
  fromInp2.classList.toggle('input-pick', field==='from');
  toInp2.classList.toggle('input-pick',   field==='to');
  map.getContainer().style.cursor = field ? 'crosshair' : '';
}
fromInp2.addEventListener('focus', () => setActive('from'));
toInp2.addEventListener('focus',   () => setActive('to'));
window.addEventListener('keydown', e => { if (e.key==='Escape') setActive(null); });

// обратный геокодинг
async function reverseGeocode(lat, lon){
  const u = `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&zoom=18&lat=${lat}&lon=${lon}`;
  const r = await fetch(u, { headers:{'Accept-Language':'uk,ru,en'} });
  const d = await r.json();
  const a = d.address || {};
  const street = a.road || a.pedestrian || a.footway || a.path || a.neighbourhood || '';
  const house  = a.house_number ? ` ${a.house_number}` : '';
  return (street + house).trim() || `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
}

// нумерованные иконки
function numberedIcon(n){ return L.divIcon({className:'numbered-marker', html:`<div class="nm-bubble">${n}</div>`, iconSize:[28,28], iconAnchor:[14,28]}); }

// КЛИК ПО КАРТЕ: ТОЛЬКО выбор откуда/куда. НИКАКИХ POST!
map.off('click'); // на всякий случай снять предыдущие хендлеры
map.on('click', async (e) => {
  if (!state.activeField) return;
  const { lat, lng } = e.latlng;
  const short = await reverseGeocode(lat, lng);

  if (state.activeField === 'from'){
    if (state.mFrom) map.removeLayer(state.mFrom);
    state.mFrom = L.marker([lat,lng], {icon:numberedIcon(1), draggable:true}).addTo(map)
      .on('dragend', async ev => fromInp2.value = await reverseGeocode(ev.target.getLatLng().lat, ev.target.getLatLng().lng));
    fromInp2.value = short;
    window.__lastFrom = { lat, lon: lng, address_text: short };
  } else {
    if (state.mTo) map.removeLayer(state.mTo);
    state.mTo = L.marker([lat,lng], {icon:numberedIcon(2), draggable:true}).addTo(map)
      .on('dragend', async ev => toInp2.value = await reverseGeocode(ev.target.getLatLng().lat, ev.target.getLatLng().lng));
    toInp2.value = short;
    window.__lastTo = { lat, lon: lng, address_text: short };
  }
  setActive(null);
});

// Геокодинг строк → координаты (для кнопки «Проложить»)
function getCitySelector(){ return (document.querySelector('#citySelector')?.value || 'Раздельная'); }
function buildFullAddressNew(city, raw){ const s=(raw||'').trim(); return s ? `${s}, ${city}, Україна` : ''; }
async function geocodeFullNew(q){
  const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&q=${encodeURIComponent(q)}`;
  const r = await fetch(url, { headers:{'Accept-Language':'uk,ru,en'} });
  const a = await r.json(); if(!a.length) throw new Error('Адрес не найден: '+q);
  const best=a[0]; const ad=best.address||{}; const st=ad.road||ad.pedestrian||ad.footway||ad.path||ad.neighbourhood||'';
  const hn=ad.house_number?` ${ad.house_number}`:''; const city=ad.city||ad.town||ad.village||ad.municipality||getCitySelector();
  return { lat:+best.lat, lon:+best.lon, address_text:`${st}${hn}${city?`, ${city}`:''}`.trim() || best.display_name };
}

// «Проложить»: требует оба адреса, строит маршрут, но НЕ создаёт пинг
routeBtn?.addEventListener('click', async () => {
  try{
    const city = getCitySelector();
    const f = buildFullAddressNew(city, fromInp2.value);
    const t = buildFullAddressNew(city, toInp2.value);
    if(!f || !t) return alert('Введите адреса в полях «Откуда» и «Куда».');

    const from = window.__lastFrom ?? await geocodeFullNew(f);
    const to   = window.__lastTo   ?? await geocodeFullNew(t);
    window.__lastFrom = from; window.__lastTo = to;

    if (state.mFrom) map.removeLayer(state.mFrom);
    if (state.mTo)   map.removeLayer(state.mTo);
    state.mFrom = L.marker([from.lat, from.lon], {icon:numberedIcon(1), draggable:true}).addTo(map);
    state.mTo   = L.marker([to.lat,   to.lon],   {icon:numberedIcon(2), draggable:true}).addTo(map);

    if (state.routingCtrl) map.removeControl(state.routingCtrl);
    state.routingCtrl = L.Routing.control({
      waypoints: [L.latLng(from.lat, from.lon), L.latLng(to.lat, to.lon)],
      router: L.Routing.osrmv1({ serviceUrl:'https://router.project-osrm.org/route/v1' }),
      addWaypoints:false, draggableWaypoints:false, fitSelectedRoutes:true, show:false
    }).addTo(map);

    // кнопка создания активна только после маршрута
    createBtn?.removeAttribute('disabled');
  }catch(e){ console.error(e); alert(e.message || 'Не удалось проложить маршрут'); }
});

// «Создать Ping»: только если есть __lastFrom/__lastTo
createBtn?.setAttribute('disabled', 'disabled');
createBtn?.addEventListener('click', async () => {
  try{
    if(!window.__lastFrom || !window.__lastTo) return alert('Сначала проложите маршрут.');
    const token = localStorage.getItem('access_token');
    const bid = document.querySelector('#bidInput')?.value || null;
    const msg = (document.getElementById('messageInput')?.value || '').trim()
             || `Маршрутный запрос: ${window.__lastFrom.address_text} → ${window.__lastTo.address_text}${bid?`; ставка: ${bid}`:''}`;

    const payload = {
      title:'Маршрутный Ping', message: msg,
      lat: window.__lastFrom.lat, lon: window.__lastFrom.lon,
      from_lat: window.__lastFrom.lat, from_lon: window.__lastFrom.lon,
      to_lat: window.__lastTo.lat, to_lon: window.__lastTo.lon,
      from_address: window.__lastFrom.address_text, to_address: window.__lastTo.address_text,
      bid_amount: bid, visibility:'public'
    };

    createBtn.setAttribute('disabled','disabled');
    const r = await fetch('/api/v1/pings', {
      method:'POST',
      headers:{'Content-Type':'application/json','Authorization':`Bearer ${token}`},
      body: JSON.stringify(payload)
    });
    if(!r.ok) throw new Error(await r.text());
    const saved = await r.json();
    alert(`Ping #${saved.id} создан`);
  }catch(e){ console.error(e); alert(e.message || 'Не удалось создать Ping'); }
  finally{ createBtn.removeAttribute('disabled'); }
});

// OLD Route Event Handlers - DELETED

// Map picking functionality for click-to-select
window.mapPickingState = { isActive: false, activeField: null, mFrom: null, mTo: null };

// Add CSS for input highlighting when in pick mode
const style = document.createElement('style');
style.textContent = '.input-pick { background-color: #e8f4fd !important; border-color: #667eea !important; }';
document.head.appendChild(style);

/* OLD CODE DISABLED
if (false) {
        // Use existing interactive markers if available, otherwise geocode text inputs
        if (window.mapPickingState && window.mapPickingState.mFrom && window.mapPickingState.mTo && fromPt && toPt) {
            // Interactive markers already set, use them
            showMessage(profileMessage, 'Используем выбранные на карте точки', 'info');
        } else {
            // Geocode from text inputs
            const city = citySelector.value;
            const fromResult = await geocodeAddress(fromInput.value.trim(), city);
            const toResult = await geocodeAddress(toInput.value.trim(), city);
            
            fromPt = { 
                lat: fromResult.lat, 
                lon: fromResult.lon, 
                address: fromResult.fullAddress,
                originalQuery: fromResult.originalQuery
            };
            toPt = { 
                lat: toResult.lat, 
                lon: toResult.lon, 
                address: toResult.fullAddress,
                originalQuery: toResult.originalQuery
            };
            
            // Store for global access
            window.__lastFrom = { 
                lat: fromResult.lat, 
                lon: fromResult.lon, 
                address_text: fromResult.fullAddress 
            };
            window.__lastTo = { 
                lat: toResult.lat, 
                lon: toResult.lon, 
                address_text: toResult.fullAddress 
            };
        }
        
        // Clear existing route and route markers (but keep interactive markers)
        if (routingCtrl) {
            map.removeControl(routingCtrl);
            routingCtrl = null;
        }
        clearRouteMarkers();
        
        // Ensure interactive markers exist for the route points
        if (window.mapPickingState && fromPt && toPt) {
            const state = window.mapPickingState;
            
            // Create or update "from" marker if needed
            if (!state.mFrom && fromPt) {
                state.mFrom = L.marker([fromPt.lat, fromPt.lon], {
                    icon: createNumberedMarker([fromPt.lat, fromPt.lon], 1, ''),
                    draggable: true
                }).addTo(map);
            }
            
            // Create or update "to" marker if needed
            if (!state.mTo && toPt) {
                state.mTo = L.marker([toPt.lat, toPt.lon], {
                    icon: createNumberedMarker([toPt.lat, toPt.lon], 2, ''),
                    draggable: true
                }).addTo(map);
            }
        }
        
        // Interactive markers are already on the map, no need for additional markers
        
        // Create new route
        routingCtrl = L.Routing.control({
            waypoints: [
                L.latLng(fromPt.lat, fromPt.lon),
                L.latLng(toPt.lat, toPt.lon)
            ],
            router: L.Routing.osrmv1({
                serviceUrl: 'https://router.project-osrm.org/route/v1'
            }),
            lineOptions: {
                addWaypoints: false,
                styles: [{color: '#dc2626', weight: 4, opacity: 0.8}]
            },
            show: false,
            createMarker: function() { return null; } // Don't create default markers
        }).addTo(map);
        
        // Enable create ping button
        createBtn.disabled = false;
        
        // Set map view to show route
        const bounds = L.latLngBounds([fromPt.lat, fromPt.lon], [toPt.lat, toPt.lon]);
        map.fitBounds(bounds, { padding: [30, 30] });
        
        showMessage(profileMessage, `Маршрут проложен: ${getCity()}! Теперь можно создать Ping`, 'success');
        
    } catch (error) {
        alert(error.message || 'Ошибка построения маршрута');
        createBtn.disabled = true;
    } finally {
        this.disabled = false;
        this.textContent = 'Проложить';
    }
});

document.getElementById('createPingBtn').addEventListener('click', async function() {
    if (!fromPt || !toPt) {
        alert('Сначала введите Откуда/Куда и проложите маршрут');
        return;
    }
    
    const bidAmount = document.getElementById('bidInput').value;
    
    this.disabled = true;
    this.textContent = 'Создаю...';
    
    try {
        const ping = await createRoutePing(fromPt, toPt, bidAmount);
        
        if (ping.success) {
            // Add marker to map
            const marker = L.marker([ping.data.lat, ping.data.lon])
                .addTo(map)
                .bindPopup(createPopupContent(ping.data, true));
            
            marker.pingId = ping.data.id;
            pingMarkers.push(marker);
            
            // Update counts
            loadMyPingsCount();
            
            // Clear form
            document.getElementById('fromInput').value = '';
            document.getElementById('toInput').value = '';
            document.getElementById('bidInput').value = '';
            
            // Clear message textarea
            const messageInput = document.getElementById('messageInput');
            if (messageInput) {
                messageInput.value = '';
                document.getElementById('msgCount').textContent = '0';
            }
            
            // Remove route and markers
            if (routingCtrl) {
                map.removeControl(routingCtrl);
                routingCtrl = null;
            }
            clearRouteMarkers();
            
            // Clear interactive markers
            if (window.mapPickingState) {
                const state = window.mapPickingState;
                if (state.mFrom) {
                    map.removeLayer(state.mFrom);
                    state.mFrom = null;
                }
                if (state.mTo) {
                    map.removeLayer(state.mTo);
                    state.mTo = null;
                }
            }
            
            fromPt = null;
            toPt = null;
            
            showMessage(profileMessage, 'Маршрутный Ping создан!', 'success');
        } else {
            throw new Error(ping.error);
        }
    } catch (error) {
        alert(error.message || 'Ошибка создания Ping');
} // END OF OLD CODE
*/

// My Pings toggle (safe binding)
(() => {
  const myPingsBtnEl = document.getElementById('my-pings-btn');
  if (myPingsBtnEl) {
    myPingsBtnEl.addEventListener('click', function () {
      const section = document.getElementById('my-pings-section');
      if (!section) return;
      if (section.style.display === 'none' || section.style.display === '') {
        section.style.display = 'block';
        if (typeof loadMyPingsList === 'function') loadMyPingsList();
        this.textContent = '📌 Hide Pings';
      } else {
        section.style.display = 'none';
        this.textContent = '📌 My Pings';
      }
    });
  }
})();

// Hide list button (safe binding)
(() => {
  const hideBtn = document.getElementById('hide-pings-btn');
  if (hideBtn) {
    hideBtn.addEventListener('click', function () {
      const section = document.getElementById('my-pings-section');
      if (section) section.style.display = 'none';
      const btn = document.getElementById('my-pings-btn');
      if (btn) btn.textContent = '📌 My Pings';
    });
  }
})();

// Fallback global toggle for inline onclick in HTML
window.toggleMyPings = async function () {
  const btn = document.getElementById('my-pings-btn');
  const section = document.getElementById('my-pings-section');
  if (!section) return;
  const willOpen = (section.style.display === 'none' || section.style.display === '');
  section.style.display = willOpen ? 'block' : 'none';
  if (btn) btn.textContent = willOpen ? '📌 Hide Pings' : '📌 My Pings';
  if (willOpen && typeof loadMyPingsList === 'function') {
    await loadMyPingsList();
  }
};

// Delete-all handlers removed per requirements

// Initialize create ping button as disabled
document.getElementById('createPingBtn').disabled = true;

// API Test Events
testHealthBtn.addEventListener('click', () => {
    runApiTest('Health Check', getHealth);
});

testWalletBtn.addEventListener('click', () => {
    runApiTest('Wallet Info', getWallet);
});

testPingsBtn.addEventListener('click', () => {
    if (!map) {
        runApiTest('Bbox Pings', () => getPingsInBbox(46.4, 30.6, 46.5, 30.8));
    } else {
        const bounds = map.getBounds();
        runApiTest('Pings in View', () => getPingsInBbox(
            bounds.getSouth(),
            bounds.getWest(), 
            bounds.getNorth(),
            bounds.getEast()
        ));
    }
});

// Enter key support
emailInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        passwordInput.focus();
    }
});

passwordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        if (getToken()) {
            handleLogin();
        } else {
            // Check if email is filled, then login, otherwise register
            if (emailInput.value.trim()) {
                handleLogin();
            }
        }
    }
});

// Extra information accordion and message handling
(function setupExtraInfo() {
    const toggleExtra = document.getElementById('toggleExtra');
    const extraBox = document.getElementById('extraBox');
    const messageInput = document.getElementById('messageInput');
    const msgCount = document.getElementById('msgCount');

    // Toggle accordion
    toggleExtra?.addEventListener('click', () => {
        extraBox.hidden = !extraBox.hidden;
        toggleExtra.textContent = extraBox.hidden ? 'Доп. информация' : 'Скрыть доп. информацию';
    });

    // Character counter
    messageInput?.addEventListener('input', () => {
        msgCount.textContent = messageInput.value.length;
    });
})();

// Auto-message builder for route pings
function buildAutoMessage(fromAddr, toAddr, bid) {
    const bidText = bid ? `; ставка: ${bid} Ping Coins` : '';
    return `Маршрутный запрос: ${fromAddr} → ${toAddr}${bidText}`;
}

// Interactive map picking - improved logic to prevent field overwrites
(function setupInteractiveMapPicking() {
    // Get input field references
    const fromInp = document.getElementById('fromInput');
    const toInp = document.getElementById('toInput');
    
    // State management
    const state = {
        activeField: null, // 'from' | 'to' | null
        mFrom: null,       // marker for "from" point
        mTo: null,         // marker for "to" point
    };
    
    // Set active field and visual indicators
    function setActive(field) {
        state.activeField = field;
        fromInp.classList.toggle('input-pick', field === 'from');
        toInp.classList.toggle('input-pick', field === 'to');
        map.getContainer().style.cursor = field ? 'crosshair' : '';
        
        // Show feedback message
        if (field) {
            const fieldName = field === 'from' ? 'Откуда' : 'Куда';
            showMessage(profileMessage, `Режим выбора точки "${fieldName}" - кликните на карту или введите адрес`, 'info');
        } else {
            // Clear message when exiting pick mode
            if (profileMessage) {
                profileMessage.textContent = '';
                profileMessage.className = 'message';
            }
        }
    }
    
    // Create numbered icon for markers
    function numberedIcon(n) {
        return L.divIcon({
            className: 'numbered-marker',
            html: `<div class="nm-bubble">${n}</div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 28]
        });
    }
    
    // Enhanced reverse geocoding
    async function reverseGeocode(lat, lon) {
        try {
            const url = `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&zoom=18&lat=${lat}&lon=${lon}&accept-language=uk,ru,en`;
            const response = await fetch(url);
            const data = await response.json();
            const address = data.address || {};
            
            const street = address.road || address.pedestrian || address.footway || address.path || address.neighbourhood || '';
            const house = address.house_number ? ` ${address.house_number}` : '';
            const short = (street + house).trim() || `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
            
            return short;
        } catch (error) {
            console.error('Reverse geocoding error:', error);
            return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
        }
    }
    
    // Sync input field when marker is dragged
    async function syncInputFromMarker(which, marker) {
        try {
            const ll = marker.getLatLng();
            const short = await reverseGeocode(ll.lat, ll.lng);
            
            if (which === 'from') {
                fromInp.value = short;
                // Update internal state
                fromPt = {
                    lat: ll.lat,
                    lon: ll.lng,
                    address: short
                };
            } else {
                toInp.value = short;
                // Update internal state
                toPt = {
                    lat: ll.lat,
                    lon: ll.lng,
                    address: short
                };
            }
            
            showMessage(profileMessage, `Адрес обновлен: ${short}`, 'success');
        } catch (error) {
            console.error('Error syncing input from marker:', error);
        }
    }
    
    // Main map click handler
    const onMapClick = async (e) => {
        const field = state.activeField;
        if (!field) return; // Not in picking mode - do nothing
        
        try {
            const { lat, lng } = e.latlng;
            const short = await reverseGeocode(lat, lng);
            
            if (field === 'from') {
                // Remove existing "from" marker
                if (state.mFrom) {
                    map.removeLayer(state.mFrom);
                }
                
                // Create new "from" marker
                state.mFrom = L.marker([lat, lng], {
                    icon: numberedIcon(1),
                    draggable: true
                }).addTo(map);
                
                // Update input and internal state
                fromInp.value = short;
                fromPt = {
                    lat: lat,
                    lon: lng,
                    address: short
                };
                
                // Add drag handler
                state.mFrom.on('dragend', () => syncInputFromMarker('from', state.mFrom));
                
            } else if (field === 'to') {
                // Remove existing "to" marker
                if (state.mTo) {
                    map.removeLayer(state.mTo);
                }
                
                // Create new "to" marker
                state.mTo = L.marker([lat, lng], {
                    icon: numberedIcon(2),
                    draggable: true
                }).addTo(map);
                
                // Update input and internal state
                toInp.value = short;
                toPt = {
                    lat: lat,
                    lon: lng,
                    address: short
                };
                
                // Add drag handler
                state.mTo.on('dragend', () => syncInputFromMarker('to', state.mTo));
            }
            
            // Show success message
            const fieldName = field === 'from' ? 'Откуда' : 'Куда';
            showMessage(profileMessage, `Точка "${fieldName}" выбрана: ${short}`, 'success');
            
            // Exit pick mode after selection
            setActive(null);
            
        } catch (error) {
            console.error('Error handling map click:', error);
            showMessage(profileMessage, 'Ошибка при определении адреса', 'error');
        }
    };
    
    // Set up event listeners
    fromInp.addEventListener('focus', () => setActive('from'));
    toInp.addEventListener('focus', () => setActive('to'));
    
    // ESC key to exit pick mode
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && state.activeField) {
            setActive(null);
        }
    });
    
    // Attach map click handler only once
    if (!map.__pickHandlerBound) {
        map.on('click', onMapClick);
        map.__pickHandlerBound = true;
    }
    
    // Make state available globally for integration with existing code
    window.mapPickingState = state;
})();

// UI Helper Functions
function showMessage(element, message, type = 'info') {
    if (!element) return;
    element.textContent = message;
    element.className = `message ${type}`;
    element.style.display = 'block';
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        element.style.display = 'none';
    }, 5000);
}

function showAuthSection() {
    const authSection = document.getElementById('auth-section');
    const profileSection = document.getElementById('profile-section');
    
    if (authSection) authSection.style.display = 'block';
    if (profileSection) profileSection.style.display = 'none';
}

// showProfileSection function moved up to avoid duplication

async function loadWalletInfo() {
    const walletResult = await getWallet();
    if (walletResult.success) {
        const walletInfo = document.getElementById('wallet-info');
        const userEmail = document.getElementById('user-email');
        
        if (walletInfo) {
            walletInfo.textContent = `Баланс: ${walletResult.data.balance} Ping Coins`;
        }
        if (userEmail) {
            userEmail.textContent = walletResult.data.owner_email || 'Пользователь';
        }
    }
}

// Token management
function getToken() {
    return localStorage.getItem('access_token');
}

function removeToken() {
    localStorage.removeItem('access_token');
}

// API Functions
async function getWallet() {
    const token = getToken();
    if (!token) {
        return { success: false, error: 'No token' };
    }
    
    try {
        const response = await fetch(`${API_BASE}/wallet/me`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            return { success: true, data };
        } else {
            return { success: false, error: 'Failed to get wallet' };
        }
    } catch (error) {
        console.error('Wallet error:', error);
        return { success: false, error: error.message };
    }
}

// Authentication Functions
async function loginUser() {
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const messageEl = document.getElementById('auth-message');
    
    if (!email || !password) {
        showMessage(messageEl, 'Заполните все поля', 'error');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('access_token', data.access_token);
            showMessage(messageEl, 'Вход выполнен успешно!', 'success');
            setTimeout(() => {
                showProfileSection();
            }, 1000);
        } else {
            showMessage(messageEl, data.detail || 'Ошибка входа', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showMessage(messageEl, 'Ошибка подключения к серверу', 'error');
    }
}

async function registerUser() {
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const messageEl = document.getElementById('auth-message');
    
    if (!email || !password) {
        showMessage(messageEl, 'Заполните все поля', 'error');
        return;
    }
    
    if (password.length < 6) {
        showMessage(messageEl, 'Пароль должен содержать не менее 6 символов', 'error');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showMessage(messageEl, 'Регистрация прошла успешно! Теперь можете войти.', 'success');
            // Очистить поля
            document.getElementById('email').value = '';
            document.getElementById('password').value = '';
        } else {
            showMessage(messageEl, data.detail || 'Ошибка регистрации', 'error');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showMessage(messageEl, 'Ошибка подключения к серверу', 'error');
    }
}

// Auth Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Login button
    const loginBtn = document.getElementById('login-btn');
    if (loginBtn) {
        loginBtn.addEventListener('click', loginUser);
    }
    
    // Register button
    const registerBtn = document.getElementById('register-btn');
    if (registerBtn) {
        registerBtn.addEventListener('click', registerUser);
    }
    
    // Enter key in password field
    const passwordField = document.getElementById('password');
    if (passwordField) {
        passwordField.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                loginUser();
            }
        });
    }
    
    // Logout button
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            removeToken();
            showAuthSection();
        });
    }
});

// Initialize App
function initApp() {
    const token = getToken();
    
    if (token) {
        // Check if token is still valid by trying to get wallet info
        getWallet().then(result => {
            if (result.success) {
                showProfileSection();
            } else {
                // Token expired or invalid
                removeToken();
                showAuthSection();
            }
        });
    } else {
        showAuthSection();
    }
    
    // Initialize map in all cases
    initializeMap();
    
    console.log('🏓 Ping Frontend Initialized');
    console.log('API Base:', API_BASE);
}

// Location auto-fill functionality removed - manual input only

// Start the app when DOM is loaded
document.addEventListener('DOMContentLoaded', initApp);
