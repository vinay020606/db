require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const axios = require('axios'); // <-- Added for Google API requests

const app = express();
const PORT = process.env.PORT || 3000;

// ====== GOOGLE API KEY ======
// Read from environment variable for security. Example:
//   On Windows PowerShell: $env:GOOGLE_API_KEY="your_key"; npm start
//   On Linux/Mac: GOOGLE_API_KEY="your_key" npm start
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY || '';
if (!GOOGLE_API_KEY) {
    console.warn('Warning: GOOGLE_API_KEY is not set. Google Directions/Places endpoints will not work.');
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// MongoDB connection
mongoose.connect('mongodb://localhost:27017/userDataDB', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(() => console.log('Connected to MongoDB'))
.catch(err => console.error('MongoDB connection error:', err));

// Multer configuration for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    limits: {
        fileSize: 50 * 1024 * 1024 // 50MB limit
    },
    fileFilter: function (req, file, cb) {
        // Allow images and videos
        const allowedTypes = /jpeg|jpg|png|gif|mp4|avi|mov|wmv|flv|webm/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Only images and videos are allowed!'));
        }
    }
});

// User Data Schema
const userDataSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    location: {
        latitude: {
            type: Number,
            required: false
        },
        longitude: {
            type: Number,
            required: false
        },
        address: String
    },
    files: [{
        filename: String,
        originalName: String,
        mimetype: String,
        size: Number,
        uploadDate: {
            type: Date,
            default: Date.now
        }
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const UserData = mongoose.model('UserData', userDataSchema);

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/location-viewer', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'location-viewer.html'));
});

// API route to save user data
app.post('/api/save-data', upload.array('files', 10), async (req, res) => {
    try {
        const { name, email, description, latitude, longitude, address } = req.body;
        
        // Debug logging
        console.log('Received data:', { name, email, description, latitude, longitude, address });
        
        // Process uploaded files
        const files = req.files ? req.files.map(file => ({
            filename: file.filename,
            originalName: file.originalname,
            mimetype: file.mimetype,
            size: file.size
        })) : [];

        // Validate and parse location data
        const lat = parseFloat(latitude);
        const lng = parseFloat(longitude);
        
        // Create location object only if valid coordinates are provided
        let locationData = {};
        if (!isNaN(lat) && !isNaN(lng)) {
            locationData = {
                latitude: lat,
                longitude: lng,
                address: address || ''
            };
            console.log('Valid GPS coordinates found:', locationData);
        } else {
            console.log('No valid GPS coordinates provided');
        }

        const userData = new UserData({
            name,
            email,
            description,
            location: locationData,
            files
        });

        await userData.save();
        res.json({ success: true, message: 'Data saved successfully!', id: userData._id });
    } catch (error) {
        console.error('Error saving data:', error);
        res.status(500).json({ success: false, message: 'Error saving data: ' + error.message });
    }
});

// API route to get all user data
app.get('/api/get-data', async (req, res) => {
    try {
        const data = await UserData.find().sort({ createdAt: -1 });
        res.json({ success: true, data });
    } catch (error) {
        console.error('Error fetching data:', error);
        res.status(500).json({ success: false, message: 'Error fetching data' });
    }
});

// API route to get a specific user data by ID
app.get('/api/get-data/:id', async (req, res) => {
    try {
        const data = await UserData.findById(req.params.id);
        if (!data) {
            return res.status(404).json({ success: false, message: 'Data not found' });
        }
        res.json({ success: true, data });
    } catch (error) {
        console.error('Error fetching data:', error);
        res.status(500).json({ success: false, message: 'Error fetching data' });
    }
});

// ====== GOOGLE MAPS DIRECTIONS API ENDPOINT ======
app.get('/api/directions', async (req, res) => {
    const { origin, destination } = req.query;
    if (!origin || !destination) {
        return res.status(400).json({ success: false, message: 'Origin and destination are required.' });
    }
    try {
        const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&key=${GOOGLE_API_KEY}`;
        const response = await axios.get(url);
        res.json({ success: true, data: response.data });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Error fetching directions', error: error.message });
    }
});

// ====== GOOGLE MAPS PLACES (NEARBY SEARCH) API ENDPOINT ======
app.get('/api/nearby', async (req, res) => {
    const { location, radius = 1500, type = 'restaurant' } = req.query;
    if (!location) {
        return res.status(400).json({ success: false, message: 'Location is required (lat,lng).' });
    }
    try {
        const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${encodeURIComponent(location)}&radius=${radius}&type=${type}&key=${GOOGLE_API_KEY}`;
        const response = await axios.get(url);
        res.json({ success: true, data: response.data });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Error fetching nearby places', error: error.message });
    }
});

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});