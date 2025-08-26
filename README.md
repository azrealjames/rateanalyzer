# Ride Rate Analyzer PWA

A Progressive Web App that helps drivers analyze ride offers in real-time to determine if they're worth accepting based on a $1.00 per mile/minute minimum rate.

## Features

- **Screen Capture**: Capture your screen to analyze ride offers automatically
- **Image Upload**: Upload screenshots of ride offers for analysis
- **OCR Processing**: Automatically extract distance, time, and payment from images
- **Rate Analysis**: Calculate rates per mile and per minute
- **Instant Decision**: Get immediate "GOOD" or "BAD" recommendations
- **Manual Input**: Test scenarios with manual data entry
- **PWA Support**: Works offline and can be installed on mobile devices

## How to Use

1. Open `index.html` in a web browser
2. Either:
   - Click "Capture Screen & Analyze" to capture a ride offer
   - Upload a screenshot using "Or upload a screenshot"
   - Use manual input for testing
3. Get instant feedback on whether to take the ride

## Rate Logic

The app considers a ride "GOOD" if either:
- Rate per mile ≥ $1.00
- Rate per minute ≥ $1.00

## Installation

1. Open the app in a supported browser (Chrome, Edge, Safari)
2. Look for the "Install" prompt or "Add to Home Screen" option
3. The app will work offline once installed

## Technical Details

- Uses Tesseract.js for OCR text extraction
- Screen Capture API for live screen recording
- Service Worker for offline functionality
- Responsive design for mobile and desktop

## Files

- `index.html` - Main app interface
- `styles.css` - App styling and responsive design
- `script.js` - Core functionality and rate analysis logic
- `manifest.json` - PWA configuration
- `sw.js` - Service worker for offline support