// State Management
let history = JSON.parse(localStorage.getItem('qr_craft_history')) || [];
let currentActiveTab = 'create';

// DOM Elements
const navItems = document.querySelectorAll('.nav-item');
const tabContents = document.querySelectorAll('.tab-content');
const menuToggle = document.getElementById('menuToggle');
const navMenu = document.querySelector('.nav-menu');

const qrInput = document.getElementById('qrInput');
const qrSize = document.getElementById('qrSize');
const qrColor = document.getElementById('qrColor');
const generateBtn = document.getElementById('generateBtn');
const resultArea = document.getElementById('resultArea');
const qrImage = document.getElementById('qrImage');
const downloadBtn = document.getElementById('downloadBtn');
const copyBtn = document.getElementById('copyBtn');

const historyList = document.getElementById('historyList');
const historyEmptyState = document.getElementById('historyEmptyState');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');

const statTotal = document.getElementById('statTotal');
const statColors = document.getElementById('statColors');
const statStorage = document.getElementById('statStorage');
const statsEmptyState = document.getElementById('statsEmptyState');

const toast = document.getElementById('toast');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    updateHistoryUI();
    updateStats();

    // Setup event listeners
    navItems.forEach(item => {
        item.addEventListener('click', () => switchTab(item.getAttribute('data-tab')));
    });

    menuToggle.addEventListener('click', () => {
        navMenu.classList.toggle('mobile-open');
    });

    generateBtn.addEventListener('click', generateQRCode);
    downloadBtn.addEventListener('click', downloadQRCode);
    copyBtn.addEventListener('click', copyQRCodeURL);
    clearHistoryBtn.addEventListener('click', clearHistory);
});

// --- Tab Navigation ---
function switchTab(tabId) {
    currentActiveTab = tabId;

    // Update Nav
    navItems.forEach(item => {
        item.classList.toggle('active', item.getAttribute('data-tab') === tabId);
    });

    // Update Content
    tabContents.forEach(content => {
        content.classList.toggle('active', content.id === tabId);
    });

    // Close mobile menu if open
    navMenu.classList.remove('mobile-open');

    if (tabId === 'history') updateHistoryUI();
    if (tabId === 'stats') updateStats();
}

// --- QR Code Logic ---
async function generateQRCode() {
    const data = qrInput.value.trim();
    if (!data) {
        showToast('Veuillez entrer une URL ou du texte');
        return;
    }

    const size = qrSize.value;
    const color = qrColor.value.substring(1); // Remove #
    const apiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}&data=${encodeURIComponent(data)}&color=${color}`;

    generateBtn.disabled = true;
    generateBtn.innerText = 'Génération...';

    // We set the src to the API URL.
    // Browsers will fetch it.
    qrImage.src = apiUrl;

    qrImage.onload = () => {
        resultArea.classList.remove('hidden');
        generateBtn.disabled = false;
        generateBtn.innerText = 'Générer le QR Code';

        // Add to history
        addToHistory({
            id: Date.now(),
            data: data,
            size: size,
            color: '#' + color,
            url: apiUrl,
            timestamp: new Date().toLocaleString()
        });

        // Scroll to result on mobile
        if (window.innerWidth < 768) {
            resultArea.scrollIntoView({ behavior: 'smooth' });
        }
    };

    qrImage.onerror = () => {
        generateBtn.disabled = false;
        generateBtn.innerText = 'Générer le QR Code';
        showToast('Erreur lors de la génération');
    };
}

async function downloadQRCode() {
    const url = qrImage.src;
    if (!url) return;

    try {
        const response = await fetch(url);
        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = `qrcraft-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(blobUrl);
        showToast('Téléchargement lancé !');
    } catch (error) {
        console.error(error);
        showToast('Échec du téléchargement. Essayez clic-droit > Enregistrer.');
    }
}

function copyQRCodeURL() {
    const url = qrImage.src;
    if (!url) return;

    navigator.clipboard.writeText(url).then(() => {
        showToast('URL copiée dans le presse-papier !');
    });
}

// --- History Management ---
function addToHistory(item) {
    // Check if duplicate (optional, let's just add)
    history.unshift(item);
    // Keep last 50 items
    if (history.length > 50) history.pop();

    saveHistory();
}

function saveHistory() {
    localStorage.setItem('qr_craft_history', JSON.stringify(history));
}

function updateHistoryUI() {
    historyList.innerHTML = '';

    if (history.length === 0) {
        historyEmptyState.classList.remove('hidden');
        clearHistoryBtn.classList.add('hidden');
        return;
    }

    historyEmptyState.classList.add('hidden');
    clearHistoryBtn.classList.remove('hidden');

    history.forEach(item => {
        const card = document.createElement('div');
        card.className = 'card history-card';
        card.innerHTML = `
            <div class="qr-thumb">
                <img src="${item.url}" alt="QR Mini">
            </div>
            <div class="history-info">
                <span class="url"></span>
                <span class="date">${item.timestamp}</span>
            </div>
            <div class="history-actions">
                <button class="btn-sm load-btn" title="Recharger">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 4v6h6M23 20v-6h-6"></path><path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"></path></svg>
                </button>
                <button class="btn-sm delete-btn" title="Supprimer">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                </button>
            </div>
        `;

        // Securely set user data
        const urlSpan = card.querySelector('.url');
        urlSpan.textContent = item.data;
        urlSpan.title = item.data;

        card.querySelector('.load-btn').addEventListener('click', () => loadFromHistory(item));
        card.querySelector('.delete-btn').addEventListener('click', () => deleteFromHistory(item.id));

        historyList.appendChild(card);
    });
}

function deleteFromHistory(id) {
    history = history.filter(item => item.id !== id);
    saveHistory();
    updateHistoryUI();
    showToast('Élément supprimé');
}

function clearHistory() {
    if (confirm('Voulez-vous vraiment effacer tout l\'historique ?')) {
        history = [];
        saveHistory();
        updateHistoryUI();
        showToast('Historique effacé');
    }
}

function loadFromHistory(item) {
    qrInput.value = item.data;
    qrSize.value = item.size;
    qrColor.value = item.color;
    switchTab('create');
    generateQRCode(); // Automatically regenerate to show it
}

// --- Stats Management ---
function updateStats() {
    const total = history.length;
    const customColors = history.filter(item => item.color.toLowerCase() !== '#000000').length;

    // Real storage size calculation
    const historyString = JSON.stringify(history);
    const sizeInBytes = new Blob([historyString]).size;
    const sizeInKB = (sizeInBytes / 1024).toFixed(2);

    statTotal.innerText = total;
    statColors.innerText = customColors;
    statStorage.innerText = `${sizeInKB} KB`;

    const statsGrid = document.querySelector('.stats-grid');
    if (total === 0) {
        statsEmptyState.classList.remove('hidden');
        statsGrid.classList.add('hidden');
    } else {
        statsEmptyState.classList.add('hidden');
        statsGrid.classList.remove('hidden');
    }
}

// --- UI Helpers ---
function showToast(message) {
    toast.innerText = message;
    toast.classList.remove('hidden');

    // Simple fade-in/out logic
    toast.style.opacity = '1';

    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 300);
    }, 3000);
}
