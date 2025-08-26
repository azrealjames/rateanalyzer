class RideAnalyzer {
    constructor() {
        this.minRatePerMile = 1.00;
        this.minRatePerMinute = 1.00;
        this.isMonitoring = false;
        this.monitoringInterval = null;
        this.speechSynthesis = window.speechSynthesis;
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        document.getElementById('captureBtn').addEventListener('click', () => this.captureScreen());
        document.getElementById('imageUpload').addEventListener('change', (e) => this.handleImageUpload(e));
        document.getElementById('calculateBtn').addEventListener('click', () => this.calculateManual());
        document.getElementById('closePopup').addEventListener('click', () => this.closePopup());
        
        // Driver mode controls
        document.getElementById('normalModeBtn').addEventListener('click', () => this.switchMode('normal'));
        document.getElementById('driverModeBtn').addEventListener('click', () => this.switchMode('driver'));
        document.getElementById('startMonitoringBtn').addEventListener('click', () => this.startMonitoring());
        document.getElementById('stopMonitoringBtn').addEventListener('click', () => this.stopMonitoring());
        document.getElementById('quickCaptureBtn').addEventListener('click', () => this.quickCapture());
        document.getElementById('closeFullscreen').addEventListener('click', () => this.closeFullscreen());
        
        // Initialize in normal mode
        this.switchMode('normal');
    }

    async captureScreen() {
        const btn = document.getElementById('captureBtn');
        const originalText = btn.textContent;
        
        this.showLoading(btn, '📱 Capturing...');
        
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
                this.showNotification('Screen capture is not supported in this browser. Please use the image upload option.', 'warning');
                return;
            }

            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: { mediaSource: 'screen' }
            });

            const video = document.createElement('video');
            video.srcObject = stream;
            video.play();

            video.addEventListener('loadedmetadata', () => {
                const canvas = document.createElement('canvas');
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                
                const ctx = canvas.getContext('2d');
                ctx.drawImage(video, 0, 0);
                
                stream.getTracks().forEach(track => track.stop());
                
                canvas.toBlob((blob) => {
                    this.processImage(blob);
                });
            });
        } catch (error) {
            console.error('Error capturing screen:', error);
            this.showNotification('Could not capture screen. Please try uploading a screenshot instead.', 'error');
        } finally {
            this.hideLoading(btn, originalText);
        }
    }

    handleImageUpload(event) {
        const file = event.target.files[0];
        if (file) {
            const label = document.querySelector('.upload-label');
            const originalText = label.textContent;
            this.showLoading(label, '🔄 Processing...');
            
            this.processImage(file).finally(() => {
                this.hideLoading(label, originalText);
                event.target.value = '';
            });
        }
    }

    async processImage(imageBlob, silent = false) {
        try {
            if (!silent) this.showNotification('🔍 Analyzing image...', 'info');
            const text = await this.extractTextFromImage(imageBlob);
            const rideData = this.parseRideData(text);
            
            if (rideData.distance && rideData.time && rideData.payment) {
                if (!silent) this.showNotification('✅ Ride data extracted successfully!', 'success');
                this.analyzeRide(rideData.distance, rideData.time, rideData.payment);
            } else {
                if (!silent) this.showNotification('Could not extract ride data from image. Please use manual input.', 'warning');
            }
        } catch (error) {
            console.error('Error processing image:', error);
            if (!silent) this.showNotification('Error processing image. Please try manual input.', 'error');
        }
    }

    async extractTextFromImage(imageBlob) {
        try {
            if (typeof Tesseract !== 'undefined') {
                const { data: { text } } = await Tesseract.recognize(imageBlob, 'eng');
                return text;
            } else {
                throw new Error('OCR library not loaded');
            }
        } catch (error) {
            console.error('OCR error:', error);
            return '';
        }
    }

    parseRideData(text) {
        const data = { distance: null, time: null, payment: null };
        
        const distanceMatch = text.match(/(\d+\.?\d*)\s*(mi|mile|miles)/i);
        if (distanceMatch) {
            data.distance = parseFloat(distanceMatch[1]);
        }
        
        const timeMatch = text.match(/(\d+)\s*(min|minute|minutes)/i);
        if (timeMatch) {
            data.time = parseInt(timeMatch[1]);
        }
        
        const paymentMatch = text.match(/\$(\d+\.?\d*)/);
        if (paymentMatch) {
            data.payment = parseFloat(paymentMatch[1]);
        }
        
        return data;
    }

    calculateManual() {
        const distance = parseFloat(document.getElementById('distance').value);
        const time = parseInt(document.getElementById('time').value);
        const payment = parseFloat(document.getElementById('payment').value);

        if (!distance || !time || !payment) {
            this.showNotification('Please fill in all fields', 'warning');
            return;
        }

        const btn = document.getElementById('calculateBtn');
        const originalText = btn.textContent;
        this.showLoading(btn, '⚡ Calculating...');
        
        setTimeout(() => {
            this.analyzeRide(distance, time, payment);
            this.hideLoading(btn, originalText);
        }, 800);
    }

    analyzeRide(distance, time, payment) {
        const ratePerMile = payment / distance;
        const ratePerMinute = payment / time;
        
        const isGoodRide = ratePerMile >= this.minRatePerMile || ratePerMinute >= this.minRatePerMinute;
        
        const analysis = {
            distance,
            time,
            payment,
            ratePerMile,
            ratePerMinute,
            isGoodRide,
            recommendation: isGoodRide ? 'TAKE IT!' : 'SKIP IT!'
        };

        this.displayResults(analysis);
        if (document.getElementById('driverModeBtn').classList.contains('active')) {
            this.showFullscreenResult(analysis);
            this.announceResult(analysis);
        } else {
            this.showPopup(analysis);
        }
    }

    displayResults(analysis) {
        const resultDiv = document.getElementById('analysisResult');
        const statusDiv = document.getElementById('resultStatus');
        const detailsDiv = document.getElementById('resultDetails');

        statusDiv.className = `result-status ${analysis.isGoodRide ? 'good' : 'bad'}`;
        statusDiv.textContent = analysis.recommendation;

        detailsDiv.innerHTML = `
            <div class="metric-grid">
                <div class="metric-item">
                    <span class="metric-label">Distance</span>
                    <span class="metric-value">${analysis.distance} mi</span>
                </div>
                <div class="metric-item">
                    <span class="metric-label">Time</span>
                    <span class="metric-value">${analysis.time} min</span>
                </div>
                <div class="metric-item">
                    <span class="metric-label">Payment</span>
                    <span class="metric-value">$${analysis.payment.toFixed(2)}</span>
                </div>
            </div>
            <hr>
            <div class="rate-analysis">
                <div class="rate-item ${analysis.ratePerMile >= this.minRatePerMile ? 'good' : 'bad'}">
                    <span class="rate-label">Per Mile</span>
                    <span class="rate-value">$${analysis.ratePerMile.toFixed(2)}</span>
                </div>
                <div class="rate-item ${analysis.ratePerMinute >= this.minRatePerMinute ? 'good' : 'bad'}">
                    <span class="rate-label">Per Minute</span>
                    <span class="rate-value">$${analysis.ratePerMinute.toFixed(2)}</span>
                </div>
            </div>
            <div class="minimum-threshold">
                <small>Minimum needed: $${this.minRatePerMile.toFixed(2)} per mile/minute</small>
            </div>
        `;

        resultDiv.classList.remove('hidden');
    }

    showPopup(analysis) {
        const popup = document.getElementById('popup');
        const statusDiv = document.getElementById('popupStatus');
        const messageDiv = document.getElementById('popupMessage');

        statusDiv.className = `popup-status ${analysis.isGoodRide ? 'good' : 'bad'}`;
        statusDiv.textContent = analysis.isGoodRide ? '✅ GOOD' : '❌ BAD';

        const rate = Math.max(analysis.ratePerMile, analysis.ratePerMinute);
        messageDiv.innerHTML = `
            <strong>${analysis.recommendation}</strong><br>
            Rate: $${rate.toFixed(2)} per mile/minute<br>
            ${analysis.isGoodRide ? 'Above' : 'Below'} $1.00 minimum
        `;

        popup.classList.remove('hidden');

        setTimeout(() => {
            this.closePopup();
        }, 5000);
    }

    closePopup() {
        const popup = document.getElementById('popup');
        popup.style.animation = 'fadeOut 0.3s ease-out';
        setTimeout(() => {
            popup.classList.add('hidden');
            popup.style.animation = '';
        }, 300);
    }

    showLoading(element, text) {
        element.disabled = true;
        element.classList.add('loading');
        element.textContent = text;
    }

    hideLoading(element, originalText) {
        element.disabled = false;
        element.classList.remove('loading');
        element.textContent = originalText;
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <span class="notification-icon">${this.getNotificationIcon(type)}</span>
                <span class="notification-message">${message}</span>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => notification.classList.add('show'), 100);
        
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 4000);
    }

    getNotificationIcon(type) {
        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };
        return icons[type] || 'ℹ️';
    }

    switchMode(mode) {
        const normalBtn = document.getElementById('normalModeBtn');
        const driverBtn = document.getElementById('driverModeBtn');
        const normalMode = document.getElementById('normalMode');
        const driverMode = document.getElementById('driverMode');
        
        if (mode === 'normal') {
            normalBtn.classList.add('active');
            driverBtn.classList.remove('active');
            normalMode.classList.remove('hidden');
            driverMode.classList.add('hidden');
            this.stopMonitoring();
        } else {
            driverBtn.classList.add('active');
            normalBtn.classList.remove('active');
            driverMode.classList.remove('hidden');
            normalMode.classList.add('hidden');
        }
    }

    async startMonitoring() {
        if (this.isMonitoring) return;
        
        this.isMonitoring = true;
        const indicator = document.getElementById('monitoringIndicator');
        const startBtn = document.getElementById('startMonitoringBtn');
        const stopBtn = document.getElementById('stopMonitoringBtn');
        
        indicator.classList.add('monitoring');
        indicator.querySelector('.status-text').textContent = 'Monitoring Active';
        startBtn.classList.add('hidden');
        stopBtn.classList.remove('hidden');
        
        this.showNotification('🎯 Monitoring started - Ready to detect rides!', 'success');
        this.speak('Monitoring started. Ready to analyze rides.');
        
        // Auto-capture every 3 seconds when monitoring
        this.monitoringInterval = setInterval(() => {
            if (this.isMonitoring) {
                this.autoCapture();
            }
        }, 3000);
    }

    stopMonitoring() {
        if (!this.isMonitoring) return;
        
        this.isMonitoring = false;
        const indicator = document.getElementById('monitoringIndicator');
        const startBtn = document.getElementById('startMonitoringBtn');
        const stopBtn = document.getElementById('stopMonitoringBtn');
        
        indicator.classList.remove('monitoring');
        indicator.querySelector('.status-text').textContent = 'Ready to Monitor';
        stopBtn.classList.add('hidden');
        startBtn.classList.remove('hidden');
        
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
            this.monitoringInterval = null;
        }
        
        this.showNotification('⏹️ Monitoring stopped', 'info');
    }

    async autoCapture() {
        try {
            const indicator = document.getElementById('monitoringIndicator');
            indicator.classList.add('processing');
            
            // Attempt to capture screen automatically
            if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
                const stream = await navigator.mediaDevices.getDisplayMedia({ video: { mediaSource: 'screen' } });
                const video = document.createElement('video');
                video.srcObject = stream;
                video.play();
                
                video.addEventListener('loadedmetadata', () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = video.videoWidth;
                    canvas.height = video.videoHeight;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(video, 0, 0);
                    stream.getTracks().forEach(track => track.stop());
                    
                    canvas.toBlob((blob) => {
                        this.processImage(blob, true); // true for silent processing
                    });
                });
            }
            
            setTimeout(() => {
                indicator.classList.remove('processing');
            }, 1000);
        } catch (error) {
            // Silent fail for auto-capture
            console.log('Auto-capture failed:', error);
        }
    }

    async quickCapture() {
        const btn = document.getElementById('quickCaptureBtn');
        const originalText = btn.textContent;
        
        this.showLoading(btn, '📸 Capturing...');
        this.speak('Quick capturing screen');
        
        try {
            await this.captureScreen();
        } finally {
            this.hideLoading(btn, originalText);
        }
    }

    showFullscreenResult(analysis) {
        const fullscreen = document.getElementById('fullscreenResult');
        const status = document.getElementById('fullscreenStatus');
        const message = document.getElementById('fullscreenMessage');
        const details = document.getElementById('fullscreenDetails');
        
        status.className = `fullscreen-status ${analysis.isGoodRide ? 'good' : 'bad'}`;
        status.textContent = analysis.isGoodRide ? 'TAKE IT!' : 'SKIP IT!';
        
        message.textContent = analysis.isGoodRide ? 'GOOD RIDE' : 'BAD RIDE';
        
        const rate = Math.max(analysis.ratePerMile, analysis.ratePerMinute);
        details.innerHTML = `
            $${rate.toFixed(2)} per mile/minute<br>
            ${analysis.isGoodRide ? 'Above' : 'Below'} $1.00 minimum
        `;
        
        fullscreen.classList.remove('hidden');
        
        // Auto-close after 4 seconds
        setTimeout(() => {
            this.closeFullscreen();
        }, 4000);
    }

    closeFullscreen() {
        const fullscreen = document.getElementById('fullscreenResult');
        fullscreen.style.animation = 'fadeOut 0.3s ease-out';
        setTimeout(() => {
            fullscreen.classList.add('hidden');
            fullscreen.style.animation = '';
        }, 300);
    }

    announceResult(analysis) {
        if (!document.getElementById('audioFeedback').checked) return;
        
        const rate = Math.max(analysis.ratePerMile, analysis.ratePerMinute);
        const message = analysis.isGoodRide 
            ? `Good ride! Take it! Rate is ${rate.toFixed(2)} dollars per mile.` 
            : `Bad ride! Skip it! Rate is only ${rate.toFixed(2)} dollars per mile.`;
        
        this.speak(message);
    }

    speak(text) {
        if (!document.getElementById('audioFeedback').checked) return;
        
        // Cancel any ongoing speech
        this.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.2;
        utterance.pitch = 1;
        utterance.volume = 0.8;
        
        this.speechSynthesis.speak(utterance);
    }
}

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .then(registration => console.log('SW registered'))
            .catch(error => console.log('SW registration failed'));
    });
}

const analyzer = new RideAnalyzer();