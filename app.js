/**
 * AquaLog - App Logic
 */

// --- State Management ---
let state = {
    target: 2000,
    current: 0,
    logs: [], // { id, amount, time }
    isFirstTime: true,
    lastUpdated: new Date().toLocaleDateString(),
    profile: {
        height: 170,
        weight: 60,
        activity: 'med',
        goalType: 'health'
    },
    hasCelebratedToday: false,
    dailyHistory: [] // Array of { date, amount, target }
};

const STORAGE_KEY = 'aqualog_data';

function loadState() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        const parsed = JSON.parse(saved);
        // Merge with current state to ensure new fields (like dailyHistory) exist
        state = { ...state, ...parsed };

        // Reset current if it's a new day
        const today = new Date().toLocaleDateString();
        if (state.lastUpdated !== today) {
            // Save yesterday's data to history before resetting
            if (state.current > 0) {
                state.dailyHistory.push({
                    date: state.lastUpdated,
                    amount: state.current,
                    target: state.target
                });

                // Keep only last 7 days of history
                if (state.dailyHistory.length > 7) {
                    state.dailyHistory.shift();
                }
            }

            state.current = 0;
            state.logs = [];
            state.hasCelebratedToday = false;
            state.lastUpdated = today;
            saveState();
        }
    }
}

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// --- UI Elements ---
const screens = {
    home: document.getElementById('home-screen'),
    log: document.getElementById('log-screen'),
    settings: document.getElementById('settings-screen'),
    setup: document.getElementById('setup-wizard')
};

const elements = {
    displayPercent: document.getElementById('display-percent'),
    displayAmount: document.getElementById('display-amount'),
    waveContainer: document.getElementById('wave-container'),
    logItems: document.getElementById('log-items'),
    weeklyChart: document.getElementById('weekly-chart'),
    targetInput: document.getElementById('target-input'),
    sliderVal: document.getElementById('slider-val'),
    customSlider: document.getElementById('custom-slider'),
    customModal: document.getElementById('custom-modal'),
    celebrationOverlay: document.getElementById('celebration-overlay'),
    confettiContainer: document.getElementById('confetti-container'),
    waterVisual: document.querySelector('.water-visual'),
    bubbleContainer: document.querySelector('.bubble-container')
};

// --- Core Functions ---

function updateUI() {
    const percent = Math.min(Math.round((state.current / state.target) * 100), 100);

    // Update Text
    if (elements.displayPercent) elements.displayPercent.innerText = `${percent}%`;
    if (elements.displayAmount) elements.displayAmount.innerText = `${state.current} / ${state.target} ml`;

    // Update Wave Height
    if (elements.waveContainer) elements.waveContainer.style.height = `${percent}%`;

    // Toggle Achievement Effect
    if (elements.waterVisual) {
        const isAchieved = percent >= 100;
        elements.waterVisual.classList.toggle('achieved', isAchieved);

        if (isAchieved) {
            startBubbles();
        } else {
            stopBubbles();
        }
    }

    try {
        // Update Log List
        renderLogs();
        // Update Chart
        renderChart();
    } catch (e) {
        console.error("Rendering error:", e);
    }

    // Update Settings
    if (elements.targetInput) elements.targetInput.value = state.target;

    // Update Profile Summary in Settings
    const goalLabels = { health: '健康維持', diet: 'ダイエット', habit: '習慣化', beauty: '美容' };
    const profileSummary = document.getElementById('profile-summary');
    if (profileSummary) {
        profileSummary.innerText = `${state.profile.height}cm / ${state.profile.weight}kg / ${goalLabels[state.profile.goalType]}`;
    }

    // Trigger celebration if 100% and not yet celebrated
    if (percent >= 100 && !state.hasCelebratedToday) {
        showCelebration();
    }
}

function showCelebration() {
    state.hasCelebratedToday = true;
    saveState();

    elements.celebrationOverlay.classList.remove('hidden');
    createConfetti();

    // Play sound if possible or other effects
}

let bubbleInterval = null;

function startBubbles() {
    if (bubbleInterval) return;
    bubbleInterval = setInterval(createBubble, 400);
}

function stopBubbles() {
    if (bubbleInterval) {
        clearInterval(bubbleInterval);
        bubbleInterval = null;
    }
}

function createBubble() {
    if (!elements.bubbleContainer) return;

    const bubble = document.createElement('div');
    bubble.className = 'bubble';

    const size = Math.random() * 12 + 6;
    const left = Math.random() * 90 + 5;
    const duration = Math.random() * 3 + 4;
    const wobble = (Math.random() - 0.5) * 40;

    bubble.style.width = `${size}px`;
    bubble.style.height = `${size}px`;
    bubble.style.left = `${left}%`;
    bubble.style.animationDuration = `${duration}s`;
    bubble.style.setProperty('--wobble', `${wobble}px`);

    elements.bubbleContainer.appendChild(bubble);

    // Remove after animation finishes
    setTimeout(() => {
        bubble.remove();
    }, duration * 1000);
}

function createConfetti() {
    const container = elements.confettiContainer;
    container.innerHTML = '';
    const colors = ['#4fc3f7', '#00e676', '#ffeb3b', '#ff4081', '#ffffff'];

    for (let i = 0; i < 100; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        confetti.style.left = Math.random() * 100 + 'vw';
        confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        confetti.style.animationDelay = Math.random() * 3 + 's';
        confetti.style.animationDuration = (Math.random() * 2 + 2) + 's';
        container.appendChild(confetti);
    }
}

function addWater(amount) {
    const log = {
        id: Date.now(),
        amount: parseInt(amount),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    state.current += log.amount;
    state.logs.unshift(log);
    saveState();
    updateUI();

    // Haptic feedback simulation
    if ('vibrate' in navigator) {
        navigator.vibrate(50);
    }
}

function deleteLog(id) {
    const logIndex = state.logs.findIndex(l => l.id === id);
    if (logIndex > -1) {
        state.logs.splice(logIndex, 1);
        // Recalculate total current from actual logs to ensure perfect sync
        state.current = state.logs.reduce((sum, log) => sum + log.amount, 0);

        // If everything is deleted, ensure it's exactly 0 and reset celebration if needed
        if (state.logs.length === 0) {
            state.current = 0;
            state.hasCelebratedToday = false;
        }

        saveState();
        updateUI();
    }
}

function renderLogs() {
    elements.logItems.innerHTML = state.logs.map(log => `
        <li class="log-item">
            <div class="log-info">
                <span class="log-time">${log.time}</span>
                <span class="log-amount">${log.amount} ml</span>
            </div>
            <button class="del-btn" onclick="deleteLog(${log.id})">
                <i data-lucide="trash-2"></i>
            </button>
        </li>
    `).join('');
    lucide.createIcons();
}

function renderChart() {
    const days = ['日', '月', '火', '水', '木', '金', '土'];
    const todayIndex = new Date().getDay();

    // Create a 7-day view ending today
    let chartData = [];

    // Fill with past history or empty
    for (let i = 6; i >= 1; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toLocaleDateString();
        const historyEntry = state.dailyHistory.find(h => h.date === dateStr);

        chartData.push({
            label: days[d.getDay()],
            amount: historyEntry ? historyEntry.amount : 0,
            target: historyEntry ? historyEntry.target : state.target,
            isToday: false
        });
    }

    // Add today
    chartData.push({
        label: days[todayIndex],
        amount: state.current,
        target: state.target,
        isToday: true
    });

    elements.weeklyChart.innerHTML = chartData.map(data => {
        const target = data.target || 2000;
        const percentValue = Math.round((data.amount / target) * 100);
        const h = Math.min(percentValue, 100);
        const isAchieved = data.amount >= target;

        return `
            <div class="bar-item">
                <span class="bar-percent">
                    ${isAchieved ? '<span class="achieved-mark">👑</span>' : '<span class="achieved-mark empty"></span>'}
                    <span class="percent-num">${percentValue}%</span>
                </span>
                <div class="bar-wrapper">
                    <div class="bar ${data.isToday ? 'today' : ''} ${isAchieved ? 'achieved' : ''}" 
                         style="height: ${h}%">
                    </div>
                </div>
                <span class="bar-label">${data.label}</span>
            </div>
        `;
    }).join('');
}

// --- Navigation ---
function showScreen(screenId) {
    Object.values(screens).forEach(s => s.classList.add('hidden'));
    document.getElementById(screenId).classList.remove('hidden');

    // Update Tab Bar
    document.querySelectorAll('.tab-item').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.screen === screenId);
    });
}

// --- Event Listeners ---

// Tab clicks
document.querySelectorAll('.tab-item').forEach(btn => {
    btn.addEventListener('click', () => showScreen(btn.dataset.screen));
});

// Quick Add
document.querySelectorAll('.add-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        addWater(btn.dataset.amount);
    });
});

// Custom Add
document.getElementById('custom-add-btn').addEventListener('click', () => {
    elements.customModal.classList.remove('hidden');
});

document.getElementById('cancel-custom').addEventListener('click', () => {
    elements.customModal.classList.add('hidden');
});

document.getElementById('save-custom').addEventListener('click', () => {
    addWater(elements.customSlider.value);
    elements.customModal.classList.add('hidden');
});

elements.customSlider.addEventListener('input', (e) => {
    elements.sliderVal.innerText = e.target.value;
});

// Settings Update
elements.targetInput.addEventListener('change', (e) => {
    state.target = parseInt(e.target.value);
    saveState();
    updateUI();
});

// Celebration close
document.getElementById('close-celebration').addEventListener('click', () => {
    elements.celebrationOverlay.classList.add('hidden');
    elements.confettiContainer.innerHTML = '';
});

// Setup Wizard
document.getElementById('finish-setup').addEventListener('click', () => {
    const height = document.getElementById('setup-height').value;
    const weight = document.getElementById('setup-weight').value;
    const activity = document.getElementById('setup-activity').value;
    const goalType = document.getElementById('setup-goal-type').value;

    state.profile = { height, weight, activity, goalType };

    // Logic: weight * 35ml + activity bonus + goal adjustment
    let base = weight * 35;
    if (activity === 'med') base += 300;
    if (activity === 'high') base += 600;

    // Goal-based adjustment
    if (goalType === 'diet') base += 200; // Extra water for fat burning
    if (goalType === 'beauty') base += 300; // Extra hydration for skin

    state.target = Math.round(base / 100) * 100; // Round to nearest 100
    state.isFirstTime = false;
    saveState();

    screens.setup.classList.add('hidden');
    updateUI();
});

document.getElementById('reset-setup').addEventListener('click', () => {
    screens.setup.classList.remove('hidden');
});

// --- Initialization ---

window.addEventListener('DOMContentLoaded', () => {
    loadState();

    if (state.isFirstTime) {
        screens.setup.classList.remove('hidden');
    } else {
        updateUI();
    }

    // Set Current Date
    const d = new Date();
    document.getElementById('current-date').innerText = d.getFullYear() + '.' + (d.getMonth() + 1).toString().padStart(2, '0') + '.' + d.getDate().toString().padStart(2, '0');

    lucide.createIcons();
});

// Global exposure for deletion from string template
window.deleteLog = deleteLog;
