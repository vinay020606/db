// Google Maps API variables
let map;
let geocoder;
let autocomplete;

// Initialize Google Maps and Places API
function initGoogleMaps() {
    console.log('Google Maps API loaded successfully');
    
    // Initialize geocoder for reverse geocoding
    geocoder = new google.maps.Geocoder();
    
    // Initialize autocomplete for address input
    const addressInput = document.getElementById('addressInput');
    if (addressInput) {
        autocomplete = new google.maps.places.Autocomplete(addressInput, {
            types: ['address'],
            componentRestrictions: { country: [] } // Allow all countries
        });
        
        // Listen for place selection
        autocomplete.addListener('place_changed', function() {
            const place = autocomplete.getPlace();
            if (place.geometry) {
                const lat = place.geometry.location.lat();
                const lng = place.geometry.location.lng();
                const address = place.formatted_address;
                
                updateLocationData(lat, lng, address);
                showMessage(`Location selected: ${address}`, 'success');
            }
        });
    }
}

// Make initGoogleMaps available globally
window.initGoogleMaps = initGoogleMaps;

document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('dataForm');
    const getLocationBtn = document.getElementById('getLocationBtn');
    const locationStatus = document.getElementById('locationStatus');
    const locationInfo = document.getElementById('locationInfo');
    const message = document.getElementById('message');
    const loadDataBtn = document.getElementById('loadDataBtn');
    const dataList = document.getElementById('dataList');

    let currentLocation = null;

    // Update location data in the form
    function updateLocationData(lat, lng, address) {
        currentLocation = { lat, lng, address };
        
        // Update hidden inputs
        document.getElementById('latitude').value = lat;
        document.getElementById('longitude').value = lng;
        document.getElementById('address').value = address;
        
        // Display location info
        document.getElementById('latitudeDisplay').textContent = lat.toFixed(6);
        document.getElementById('longitudeDisplay').textContent = lng.toFixed(6);
        document.getElementById('addressDisplay').textContent = address;
        locationInfo.style.display = 'block';
        locationStatus.textContent = '✅ Location set successfully!';
        locationStatus.className = 'location-status success';
    }

    // Get current location using GPS (fast first, then refine)
    getLocationBtn.addEventListener('click', function() {
        if (!navigator.geolocation) {
            showMessage('Geolocation is not supported by this browser.', 'error');
            return;
        }

        locationStatus.textContent = '🛰️ Accessing GPS...';
        locationStatus.className = 'location-status loading';

        // 1) Fast attempt (lower accuracy, quick response, allow cached up to 60s)
        navigator.geolocation.getCurrentPosition(
            function(position) {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                const accuracy = position.coords.accuracy;
                const altitude = position.coords.altitude;
                const heading = position.coords.heading;
                const speed = position.coords.speed;

                currentLocation = { lat, lng, accuracy, altitude, heading, speed };

                // Immediately set lat/lng so the form can be submitted even if address takes time
                document.getElementById('latitude').value = lat;
                document.getElementById('longitude').value = lng;
                document.getElementById('latitudeDisplay').textContent = lat.toFixed(6);
                document.getElementById('longitudeDisplay').textContent = lng.toFixed(6);
                locationInfo.style.display = 'block';

                // Show GPS accuracy information
                const accuracyText = accuracy ? ` (Accuracy: ±${Math.round(accuracy)}m)` : '';
                locationStatus.textContent = `🛰️ Getting address quickly...${accuracyText}`;
                locationStatus.className = 'location-status loading';

                // Show success message
                showMessage(`GPS coordinates captured: ${lat.toFixed(6)}, ${lng.toFixed(6)}`, 'success');

                // Try to get address quickly using a race between providers
                getAddressFromCoords(lat, lng);

                // 2) High-accuracy refinement (does not block saving)
                navigator.geolocation.getCurrentPosition(
                    function(refinedPos) {
                        try {
                            const rLat = refinedPos.coords.latitude;
                            const rLng = refinedPos.coords.longitude;
                            const rAcc = refinedPos.coords.accuracy || accuracy;
                            // Update only if significantly different or more accurate
                            const moved = Math.hypot((rLat - lat), (rLng - lng)) > 0.0002; // ~20m threshold
                            const better = (rAcc || 9999) < (accuracy || 9999) - 20; // >20m improvement
                            if (moved || better) {
                                document.getElementById('latitude').value = rLat;
                                document.getElementById('longitude').value = rLng;
                                document.getElementById('latitudeDisplay').textContent = rLat.toFixed(6);
                                document.getElementById('longitudeDisplay').textContent = rLng.toFixed(6);
                                locationStatus.textContent = `✅ GPS refined (Accuracy: ±${Math.round(rAcc)}m)`;
                                getAddressFromCoords(rLat, rLng);
                            } else {
                                locationStatus.textContent = `✅ GPS ready (Accuracy: ±${Math.round(accuracy)}m)`;
                            }
                            locationStatus.className = 'location-status success';
                        } catch (e) {
                            console.warn('Refinement failed:', e);
                        }
                    },
                    function() { /* ignore refinement errors */ },
                    { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
                );
            },
            function(error) {
                let errorMessage = 'GPS Error: ';
                switch(error.code) {
                    case error.PERMISSION_DENIED:
                        errorMessage += 'Location access denied. Please allow location access in your browser settings.';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        errorMessage += 'GPS location is unavailable. Please check your device GPS settings.';
                        break;
                    case error.TIMEOUT:
                        errorMessage += 'GPS request timed out. Please try again.';
                        break;
                    default:
                        errorMessage += 'GPS error occurred. Please try again.';
                        break;
                }
                locationStatus.textContent = errorMessage;
                locationStatus.className = 'location-status error';
                showMessage(errorMessage, 'error');
            },
            // Fast options: quick response, allow cached up to 60s
            {
                enableHighAccuracy: false,
                timeout: 5000,
                maximumAge: 60000
            }
        );
    });

    // Reverse geocoding fast-then-accurate: race BigDataCloud and Google; update with first, refine with Google
    function getAddressFromCoords(lat, lng) {
        const latNum = parseFloat(lat);
        const lngNum = parseFloat(lng);

        const bdc = () => fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latNum}&longitude=${lngNum}&localityLanguage=en`)
            .then(r => r.json())
            .then(data => {
                if (data && data.localityInfo && data.localityInfo.administrative) {
                    const parts = data.localityInfo.administrative;
                    const segs = [parts[0]?.name, parts[1]?.name, parts[2]?.name].filter(Boolean);
                    return segs.join(', ');
                }
                if (data && data.city) {
                    return `${data.city}${data.principalSubdivision ? ', ' + data.principalSubdivision : ''}`;
                }
                throw new Error('BDC no address');
            });

        const ggl = () => new Promise((resolve, reject) => {
            if (!geocoder || !window.google) return reject(new Error('Google not ready'));
            geocoder.geocode({ location: { lat: latNum, lng: lngNum } }, (results, status) => {
                if (status === 'OK' && results && results[0]) {
                    resolve(results[0].formatted_address);
                } else {
                    reject(new Error('Google geocode failed: ' + status));
                }
            });
        });

        // Race for the first address
        Promise.race([ggl().catch(() => Promise.reject()), bdc()])
            .then(addr => {
                updateLocationData(latNum, lngNum, addr);
            })
            .catch(() => {
                // If race failed (unlikely), try BDC alone
                bdc()
                    .then(addr => updateLocationData(latNum, lngNum, addr))
                    .catch(() => updateLocationData(latNum, lngNum, 'Address not available'));
            })
            .finally(() => {
                // Also try to refine with Google if not already used
                ggl().then(addr => {
                    if (addr && document.getElementById('address').value !== addr) {
                        updateLocationData(latNum, lngNum, addr);
                    }
                }).catch(() => {});
            });
    }

    // Form submission
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const submitBtn = document.getElementById('submitBtn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Saving...';

        // Basic form validation
        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const description = document.getElementById('description').value.trim();
        const lat = document.getElementById('latitude').value;
        const lng = document.getElementById('longitude').value;
        
        if (!name || !email || !description) {
            showMessage('Please fill in all required fields (Name, Email, Description)', 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Save Data';
            return;
        }
        
        // Check if GPS data is available
        if (!lat || !lng) {
            showMessage('GPS location not captured. Please click "Get GPS Location" first.', 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Save Data';
            return;
        }

        const formData = new FormData(form);
        
        // Debug logging for form data
        console.log('Form data being sent:');
        for (let [key, value] of formData.entries()) {
            console.log(key, ':', value);
        }
        
        try {
            const response = await fetch('/api/save-data', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();
            
            if (result.success) {
                showMessage('Data saved successfully!', 'success');
                form.reset();
                locationInfo.style.display = 'none';
                locationStatus.textContent = '';
                locationStatus.className = 'location-status';
                currentLocation = null;
            } else {
                showMessage('Error saving data: ' + result.message, 'error');
            }
        } catch (error) {
            showMessage('Error saving data: ' + error.message, 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Save Data';
        }
    });

    // Load all data
    loadDataBtn.addEventListener('click', async function() {
        try {
            const response = await fetch('/api/get-data');
            const result = await response.json();
            
            if (result.success) {
                displayData(result.data);
            } else {
                showMessage('Error loading data: ' + result.message, 'error');
            }
        } catch (error) {
            showMessage('Error loading data: ' + error.message, 'error');
        }
    });

    // Display data
    function displayData(data) {
        if (data.length === 0) {
            dataList.innerHTML = '<p>No data found.</p>';
            return;
        }

        dataList.innerHTML = data.map(item => `
            <div class="data-item">
                <h3>${item.name}</h3>
                <p><strong>Email:</strong> ${item.email}</p>
                <p><strong>Description:</strong> ${item.description}</p>
                ${item.location && item.location.latitude && item.location.longitude ? 
                    `<p><strong>Location:</strong> ${item.location.latitude.toFixed(6)}, ${item.location.longitude.toFixed(6)}</p>` : 
                    '<p><strong>Location:</strong> Not provided</p>'
                }
                ${item.location && item.location.address ? `<p><strong>Address:</strong> ${item.location.address}</p>` : ''}
                <p><strong>Created:</strong> ${new Date(item.createdAt).toLocaleString()}</p>
                ${item.files.length > 0 ? `
                    <div class="files">
                        <strong>Files:</strong>
                        ${item.files.map(file => `
                            <div class="file-item">
                                <a href="/uploads/${file.filename}" target="_blank">${file.originalName}</a>
                                <span class="file-size">(${(file.size / 1024 / 1024).toFixed(2)} MB)</span>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
            </div>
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

    // File input preview
    document.getElementById('files').addEventListener('change', function(e) {
        const files = e.target.files;
        if (files.length > 0) {
            let totalSize = 0;
            for (let file of files) {
                totalSize += file.size;
            }
            const sizeInMB = (totalSize / 1024 / 1024).toFixed(2);
            showMessage(`Selected ${files.length} file(s), total size: ${sizeInMB} MB`, 'info');
        }
    });

    // Test GPS data button
    document.getElementById('testGpsBtn').addEventListener('click', function() {
        const lat = document.getElementById('latitude').value;
        const lng = document.getElementById('longitude').value;
        
        if (lat && lng) {
            showMessage(`Current GPS data: Lat: ${lat}, Lng: ${lng}`, 'info');
            console.log('Current GPS data:', { lat, lng });
        } else {
            showMessage('No GPS data captured yet. Click "Get GPS Location" first.', 'error');
        }
    });
});
