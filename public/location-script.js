// Google Maps variables for location viewer
let googleMap;
let googleMarkers = [];
let googleInfoWindow;
let directionsService;
let directionsRenderer;

// Initialize Google Maps for location viewer
function initMap() {
    console.log('Initializing Google Maps for location viewer');
    
    // Initialize map centered on a default location
    googleMap = new google.maps.Map(document.getElementById('map'), {
        zoom: 10,
        center: { lat: 40.7128, lng: -74.0060 }, // Default to New York
        mapTypeId: google.maps.MapTypeId.ROADMAP
    });

    // Clear route button
    document.getElementById('clearRouteBtn').addEventListener('click', function() {
        if (directionsRenderer) {
            directionsRenderer.set('directions', null);
        }
        const panel = document.getElementById('directionsPanel');
        if (panel) {
            panel.style.display = 'none';
            panel.innerHTML = '';
        }
        showMessage('Route cleared', 'info');
    });
    
    // Initialize info window
    googleInfoWindow = new google.maps.InfoWindow();
    
    // Initialize directions service and renderer
    directionsService = new google.maps.DirectionsService();
    directionsRenderer = new google.maps.DirectionsRenderer();
    directionsRenderer.setMap(googleMap);
    // Do not set panel yet; only when a route is requested
    
    console.log('Google Maps initialized successfully');
}

// Make initMap available globally
window.initMap = initMap;

document.addEventListener('DOMContentLoaded', function() {
    const loadLocationDataBtn = document.getElementById('loadLocationDataBtn');
    const showMapBtn = document.getElementById('showMapBtn');
    const showTableBtn = document.getElementById('showTableBtn');
    const showListBtn = document.getElementById('showListBtn');
    
    const mapContainer = document.getElementById('mapContainer');
    const locationTable = document.getElementById('locationTable');
    const locationList = document.getElementById('locationList');
    const message = document.getElementById('message');
    
    let allLocationData = [];

    // Load location data
    loadLocationDataBtn.addEventListener('click', async function() {
        try {
            const response = await fetch('/api/get-data');
            const result = await response.json();
            
            if (result.success) {
                allLocationData = result.data;
                
                // Debug logging
                console.log('Loaded location data:', allLocationData);
                const locationDataWithCoords = allLocationData.filter(item => 
                    item.location && item.location.latitude && item.location.longitude
                );
                console.log('Records with GPS coordinates:', locationDataWithCoords.length);
                
                displayLocationStats();
                displayLocationList();
                showMessage(`Loaded ${allLocationData.length} total records`, 'success');
            } else {
                showMessage('Error loading data: ' + result.message, 'error');
            }
        } catch (error) {
            showMessage('Error loading data: ' + error.message, 'error');
        }
    });

    // Show map view
    showMapBtn.addEventListener('click', function() {
        if (allLocationData.length === 0) {
            showMessage('Please load location data first', 'error');
            return;
        }
        
        setActiveButton(showMapBtn);
        hideAllContainers();
        mapContainer.style.display = 'block';
        
        initializeMap();
    });

    // Show table view
    showTableBtn.addEventListener('click', function() {
        if (allLocationData.length === 0) {
            showMessage('Please load location data first', 'error');
            return;
        }
        
        setActiveButton(showTableBtn);
        hideAllContainers();
        locationTable.style.display = 'block';
        
        displayLocationTable();
    });

    // Show list view
    showListBtn.addEventListener('click', function() {
        if (allLocationData.length === 0) {
            showMessage('Please load location data first', 'error');
            return;
        }
        
        setActiveButton(showListBtn);
        hideAllContainers();
        locationList.style.display = 'block';
        
        displayLocationList();
    });

    // Map control buttons
    document.getElementById('centerMapBtn').addEventListener('click', function() {
        if (googleMap && allLocationData.length > 0) {
            const firstLocation = allLocationData.find(item => 
                item.location && item.location.latitude && item.location.longitude
            );
            if (firstLocation) {
                googleMap.setCenter({ lat: firstLocation.location.latitude, lng: firstLocation.location.longitude });
                googleMap.setZoom(15);
            }
        }
    });

    document.getElementById('fitBoundsBtn').addEventListener('click', function() {
        if (googleMap && allLocationData.length > 0) {
            const locationDataWithCoords = allLocationData.filter(item => 
                item.location && item.location.latitude && item.location.longitude
            );
            
            if (locationDataWithCoords.length > 0) {
                const bounds = new google.maps.LatLngBounds();
                locationDataWithCoords.forEach(item => {
                    bounds.extend({ lat: item.location.latitude, lng: item.location.longitude });
                });
                googleMap.fitBounds(bounds);
            }
        }
    });

    // Helper functions
    function setActiveButton(activeBtn) {
        [showMapBtn, showTableBtn, showListBtn].forEach(btn => {
            btn.classList.remove('active');
        });
        activeBtn.classList.add('active');
    }

    function hideAllContainers() {
        [mapContainer, locationTable, locationList].forEach(container => {
            container.style.display = 'none';
        });
    }

    // Initialize Google Map
    function initializeMap() {
        // Clear existing markers from previous renders
        if (googleMarkers && googleMarkers.length > 0) {
            googleMarkers.forEach(m => m.setMap(null));
            googleMarkers = [];
        }

        const locationDataWithCoords = allLocationData.filter(item => 
            item.location && item.location.latitude && item.location.longitude
        );
        
        if (locationDataWithCoords.length === 0) {
            showMessage('No location data available for map display', 'error');
            return;
        }
        
        // Prepare bounds to include all markers
        const bounds = new google.maps.LatLngBounds();

        // Add markers for each location
        locationDataWithCoords.forEach((item, index) => {
            const position = { lat: item.location.latitude, lng: item.location.longitude };
            bounds.extend(position);

            const marker = new google.maps.Marker({
                position,
                map: googleMap,
                title: item.name || 'Location'
            });
            googleMarkers.push(marker);

            const infoHtml = `
                <div style="min-width: 220px;">
                    <h4 style="margin: 0 0 10px 0; color: #4facfe;">${item.name || ''}</h4>
                    ${item.email ? `<p style="margin: 5px 0;"><strong>Email:</strong> ${item.email}</p>` : ''}
                    ${item.description ? `<p style="margin: 5px 0;"><strong>Description:</strong> ${item.description}</p>` : ''}
                    <p style="margin: 5px 0;"><strong>Coordinates:</strong><br>
                        Lat: ${item.location.latitude.toFixed(6)}<br>
                        Lng: ${item.location.longitude.toFixed(6)}
                    </p>
                    ${item.location.address ? `<p style=\"margin: 5px 0;\"><strong>Address:</strong> ${item.location.address}</p>` : ''}
                    <p style="margin: 5px 0;"><strong>Created:</strong> ${new Date(item.createdAt).toLocaleDateString()}</p>
                    ${item.files && item.files.length > 0 ? `<p style="margin: 5px 0;"><strong>Files:</strong> ${item.files.length}</p>` : ''}
                    <div style="margin-top:8px;">
                        <button id="dir-btn-${index}" class="control-btn" style="padding:6px 10px;">🧭 Get Directions</button>
                    </div>
                </div>
            `;

            marker.addListener('click', () => {
                googleInfoWindow.setContent(infoHtml);
                googleInfoWindow.open(googleMap, marker);

                // Attach click handler to the directions button after the infowindow opens
                google.maps.event.addListenerOnce(googleInfoWindow, 'domready', () => {
                    const btn = document.getElementById(`dir-btn-${index}`);
                    if (btn) {
                        btn.addEventListener('click', async () => {
                            try {
                                const origin = await getUserCurrentLatLng();
                                const destination = position;
                                await drawRoute(origin, destination);
                            } catch (e) {
                                showMessage(e.message || 'Unable to get directions', 'error');
                            }
                        });
                    }
                });
            });
        });

        // Fit map to show all markers
        googleMap.fitBounds(bounds);
    }

    // Get user's current location as a LatLng literal
    function getUserCurrentLatLng() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                return reject(new Error('Geolocation is not supported by this browser.'));
            }
            navigator.geolocation.getCurrentPosition(
                pos => {
                    resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
                },
                err => {
                    reject(new Error('Location access denied or unavailable. Please allow location access.'));
                },
                { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
            );
        });
    }

    // Draw route on the map and show textual directions
    async function drawRoute(origin, destination) {
        const panel = document.getElementById('directionsPanel');
        if (!directionsService || !directionsRenderer) {
            throw new Error('Directions service not initialized');
        }
        const request = {
            origin,
            destination,
            travelMode: google.maps.TravelMode.DRIVING
        };
        return new Promise((resolve, reject) => {
            directionsService.route(request, (result, status) => {
                if (status === 'OK') {
                    directionsRenderer.setDirections(result);
                    if (panel) {
                        directionsRenderer.setPanel(panel);
                        panel.style.display = 'block';
                    }
                    showMessage('Route ready', 'success');
                    resolve();
                } else {
                    reject(new Error('Directions request failed: ' + status));
                }
            });
        });
    }

    // Display location statistics
    function displayLocationStats() {
        const totalRecords = allLocationData.length;
        const recordsWithLocation = allLocationData.filter(item => 
            item.location && item.location.latitude && item.location.longitude
        ).length;
        const recordsWithoutLocation = totalRecords - recordsWithLocation;
        
        document.getElementById('totalLocations').textContent = totalRecords;
        document.getElementById('locationsWithAddress').textContent = recordsWithLocation;
        document.getElementById('locationsWithoutAddress').textContent = recordsWithoutLocation;
        
        document.getElementById('locationStats').style.display = 'flex';
    }

    // Display location list
    function displayLocationList() {
        if (allLocationData.length === 0) {
            locationList.innerHTML = `
                <div class="no-location-data">
                    <div class="icon">📍</div>
                    <p>No location data found. Please collect some data first.</p>
                </div>
            `;
            return;
        }

        locationList.innerHTML = allLocationData.map(item => `
            <div class="location-item">
                <h3>${item.name}</h3>
                <p><strong>Email:</strong> ${item.email}</p>
                <p><strong>Description:</strong> ${item.description}</p>
                
                ${item.location && item.location.latitude && item.location.longitude ? `
                    <div class="location-coords">
                        <div class="coord-item">
                            <span class="coord-label">Latitude:</span>
                            <span class="coord-value">${item.location.latitude.toFixed(6)}</span>
                        </div>
                        <div class="coord-item">
                            <span class="coord-label">Longitude:</span>
                            <span class="coord-value">${item.location.longitude.toFixed(6)}</span>
                        </div>
                    </div>
                    
                    <div class="location-address ${item.location.address ? '' : 'no-address'}">
                        <strong>Address:</strong> ${item.location.address || 'Address not available'}
                    </div>
                ` : `
                    <div class="location-coords" style="background: #fff3e0; border-left: 3px solid #ff9800;">
                        <div class="coord-item">
                            <span class="coord-label">Location:</span>
                            <span class="coord-value" style="color: #e65100;">Not provided</span>
                        </div>
                    </div>
                `}
                
                <p><strong>Created:</strong> ${new Date(item.createdAt).toLocaleString()}</p>
                
                ${item.files.length > 0 ? `
                    <div class="location-files">
                        <span class="file-count">${item.files.length} file(s)</span>
                        <div style="margin-top: 10px;">
                            ${item.files.map(file => `
                                <div style="margin-bottom: 5px;">
                                    <a href="/uploads/${file.filename}" target="_blank" style="color: #4facfe; text-decoration: none;">
                                        ${file.originalName}
                                    </a>
                                    <span style="color: #666; font-size: 0.9rem; margin-left: 10px;">
                                        (${(file.size / 1024 / 1024).toFixed(2)} MB)
                                    </span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        `).join('');
    }

    // Display location table
    function displayLocationTable() {
        const tableBody = document.getElementById('locationTableBody');
        
        tableBody.innerHTML = allLocationData.map(item => `
            <tr>
                <td>${item.name}</td>
                <td>${item.email}</td>
                <td>${item.location && item.location.latitude ? item.location.latitude.toFixed(6) : 'N/A'}</td>
                <td>${item.location && item.location.longitude ? item.location.longitude.toFixed(6) : 'N/A'}</td>
                <td>${item.location && item.location.address ? item.location.address : 'Not available'}</td>
                <td>${new Date(item.createdAt).toLocaleDateString()}</td>
                <td>
                    ${item.files.length > 0 ? 
                        `<span class="file-count">${item.files.length}</span>` : 
                        'None'
                    }
                </td>
            </tr>
        `).join('');
    }

    // Show messages
    function showMessage(text, type) {
        message.textContent = text;
        message.className = `message ${type}`;
        message.style.display = 'block';
        
        setTimeout(() => {
            message.style.display = 'none';
        }, 5000);
    }

    // Auto-load data on page load
    loadLocationDataBtn.click();
});