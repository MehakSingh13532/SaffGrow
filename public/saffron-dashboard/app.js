/**
 * SaffGrow - Smart Saffron Farming Dashboard
 * Integrated Frontend Logic
 */

document.addEventListener('DOMContentLoaded', function () {
    // 1. Initialize Profile Dropdown
    initProfile();

    // 2. Initialize Real-Time Clock
    updateCurrentTime();
    setInterval(updateCurrentTime, 1000);

    // 4. Start Live Data Sync (ML & Sensors)
    // Runs immediately on load, then every 5 seconds
    syncDashboard();
    setInterval(syncDashboard, 5000);
});

/**
 * CORE: Sync Dashboard with Backend API
 * Fetches the simulated readings from the API
 */
async function syncDashboard() {
    try {
        const response = await fetch('/api/chamber-data');
        if (!response.ok) throw new Error('Backend Offline');
        const data = await response.json();

        // Update Environment Metrics
        updateMetricDisplay('Temperature', data.environmental_data.temperature);
        updateMetricDisplay('Humidity', data.environmental_data.humidity);
        updateMetricDisplay('Soil Moisture', data.environmental_data.soil_moisture);
        updateMetricDisplay('CO2 Level', data.environmental_data.co2_level);
        drawHistory(data.history);

        // Update System Logs from API
        const logsList = document.getElementById('logs-list');
        if (logsList && data.system_logs) {
            logsList.innerHTML = data.system_logs.map(log => `
                <div class="log-entry">
                    <span class="log-message info">${escapeHtml(log)}</span>
                </div>
            `).join('');
        }

        // Update Live Alerts
        const alertsContainer = document.getElementById('alerts-container');
        if (alertsContainer && data.alerts_notifications) {
            alertsContainer.innerHTML = data.alerts_notifications.map(alert => `
                <div class="alert-item ${escapeHtml(alert.type)}" style="border-left: 4px solid ${alert.type === 'warning' ? '#e74c3c' : '#2ecc71'};">
                    <strong>${escapeHtml(alert.type.toUpperCase())}:</strong> ${escapeHtml(alert.message)}
                </div>
            `).join('');
        }

    } catch (err) {
        console.warn("Dashboard sync failed. Running on existing UI data.", err);
    }
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/**
 * Update individual environment cards
 */
function updateMetricDisplay(titleText, meta) {
    const cards = document.querySelectorAll('.env-card');
    cards.forEach(card => {
        const title = card.querySelector('h3');
        if (title && title.textContent.includes(titleText)) {
            // Update value and unit
            card.querySelector('.env-value').textContent = `${meta.current}${meta.unit}`;
            card.querySelector('.env-range').textContent = `${meta.min}${meta.unit} - ${meta.max}${meta.unit}`;

            // Update status badge
            const badge = card.querySelector('.status-badge');
            if (badge) {
                badge.textContent = meta.status;
                badge.className = `status-badge ${meta.status.toLowerCase().replace(' ', '-')}`;
            }

            // Update Progress Bar
            const bar = card.querySelector('.progress-fill');
            if (bar) {
                const percentage = (meta.current / meta.max) * 100;
                bar.style.width = `${Math.min(percentage, 100)}%`;
            }
        }
    });
}

/**
 * Profile Dropdown Logic
 */
function initProfile() {
    const profileToggle = document.getElementById('profileToggle');
    const dropdownMenu = document.getElementById('dropdownMenu');

    if (profileToggle && dropdownMenu) {
        profileToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            dropdownMenu.classList.toggle('active');
        });

        document.addEventListener('click', () => {
            dropdownMenu.classList.remove('active');
        });

        const userEmail = localStorage.getItem('currentUserEmail') || '';
        const userName = localStorage.getItem('currentUserName') || 'User';
        const userInitial = document.getElementById('userInitial');

        if (userInitial) {
            userInitial.textContent = (userName !== 'User' ? userName : userEmail).charAt(0).toUpperCase() || 'U';
        }
    }
}

/**
 * Real-time clock for Indian Standard Time
 */
function updateCurrentTime() {
    const timeElement = document.getElementById('current-time');
    if (timeElement) {
        timeElement.textContent = new Date().toLocaleString('en-IN', {
            year: 'numeric', month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit', second: '2-digit'
        });
    }
}

async function handleLogout() {
    await fetch('/api/logout', { method: 'POST' }).catch(() => {});
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem('dashboardLogout', 'true');
    window.location.href = '/';
}

/**
 * Dashboard Action Buttons
 */
// No hardware is connected, so say so instead of claiming a device changed.
function demoControl(name) { alert(`${name}: demo control. No hardware is connected.`); }
function toggleLighting() { demoControl('LED lighting'); }
function triggerWatering() { demoControl('Irrigation'); }
function toggleVentilation() { demoControl('Ventilation'); }
function adjustClimate() { demoControl('Climate control'); }

/**
 * Temperature and humidity history, drawn from the same API response
 */
let historyChart;
function drawHistory(history) {
    const canvas = document.getElementById('performance-chart');
    if (!canvas || typeof Chart === 'undefined') return;
    const labels = history.map((h) => h.time);
    const series = [history.map((h) => h.temperature), history.map((h) => h.humidity)];
    if (historyChart) {
        historyChart.data.labels = labels;
        series.forEach((data, i) => { historyChart.data.datasets[i].data = data; });
        historyChart.update('none');
        return;
    }
    historyChart = new Chart(canvas, {
        type: 'line',
        data: {
            labels,
            datasets: [
                { label: 'Temperature (°C)', data: series[0], borderColor: '#e67e22', tension: 0.3 },
                { label: 'Humidity (%)', data: series[1], borderColor: '#2980b9', tension: 0.3 },
            ],
        },
        options: { responsive: true, maintainAspectRatio: false },
    });
}

// The Refresh button in the logs panel
function refreshLogs() { syncDashboard(); }
