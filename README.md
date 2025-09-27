# MongoDB Data Collection App

A modern web application for collecting user data with image/video uploads, GPS location capture, and descriptions stored in MongoDB.

## Features

- **User Data Collection**: Name, email, and description fields
- **File Upload**: Support for multiple images and videos (JPEG, PNG, GIF, MP4, AVI, MOV, etc.)
- **GPS Location**: Automatic location capture using browser geolocation API
- **Address Resolution**: Reverse geocoding to get readable addresses from coordinates
- **Data Storage**: All data stored in MongoDB with proper schema
- **Modern UI**: Responsive design with beautiful gradients and animations
- **Data Display**: View all saved data with file previews

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (running locally on port 27017)
- npm or yarn

## Installation

1. **Clone or download the project files**

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start MongoDB**:
   Make sure MongoDB is running on your local machine on port 27017. If you don't have MongoDB installed:
   - Download from [MongoDB Official Website](https://www.mongodb.com/try/download/community)
   - Or use MongoDB Atlas (cloud) and update the connection string in `server.js`

4. **Start the application**:
   ```bash
   npm start
   ```
   
   For development with auto-restart:
   ```bash
   npm run dev
   ```

5. **Open your browser**:
   Navigate to `http://localhost:3000`

## Usage

1. **Fill out the form**:
   - Enter your name and email
   - Add a description
   - Upload images or videos (multiple files supported)
   - Click "Get Current Location" to capture GPS coordinates

2. **Submit the data**:
   - Click "Save Data" to store everything in MongoDB

3. **View saved data**:
   - Click "Load All Data" to see all previously saved entries
   - View file previews and location information

## API Endpoints

- `GET /` - Main application page
- `POST /api/save-data` - Save user data with files
- `GET /api/get-data` - Retrieve all saved data
- `GET /api/get-data/:id` - Retrieve specific data by ID
- `GET /uploads/:filename` - Serve uploaded files

## File Structure

```
db/
├── package.json          # Dependencies and scripts
├── server.js             # Express server with MongoDB connection
├── public/               # Frontend files
│   ├── index.html        # Main HTML page
│   ├── script.js         # JavaScript functionality
│   └── styles.css        # CSS styling
└── uploads/              # Uploaded files (created automatically)
```

## Database Schema

The application uses the following MongoDB schema:

```javascript
{
  name: String (required),
  email: String (required),
  description: String (required),
  location: {
    latitude: Number (required),
    longitude: Number (required),
    address: String (optional)
  },
  files: [{
    filename: String,
    originalName: String,
    mimetype: String,
    size: Number,
    uploadDate: Date
  }],
  createdAt: Date
}
```

## Configuration

- **Port**: Default port is 3000 (configurable via PORT environment variable)
- **File Upload Limit**: 50MB per file
- **MongoDB Connection**: `mongodb://localhost:27017/userDataDB`
- **Supported File Types**: Images (JPEG, PNG, GIF) and Videos (MP4, AVI, MOV, WMV, FLV, WebM)

## Security Notes

- File uploads are validated for type and size
- GPS location requires user permission
- CORS is enabled for development (configure for production)

## Troubleshooting

1. **MongoDB Connection Error**: Ensure MongoDB is running on port 27017
2. **File Upload Issues**: Check file size (max 50MB) and supported formats
3. **Location Not Working**: Ensure browser has location permissions enabled
4. **Port Already in Use**: Change the PORT environment variable or stop other services

## Development

To run in development mode with auto-restart:
```bash
npm run dev
```

This uses nodemon to automatically restart the server when files change.

## License

MIT License - feel free to use and modify as needed.
