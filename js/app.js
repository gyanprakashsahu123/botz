// Main Application Logic

let tonConnect;
let minersManager;

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Safety check to ensure ton-connect.js loaded properly
    if (typeof TonConnectManager === 'undefined') {
        console.error('TonConnectManager not loaded! Check ton-connect.js');
        alert('App initialization failed. Please refresh.');
        return;
    }

    // Initialize managers
    tonConnect = new TonConnectManager();
    minersManager = new MinersManager();
    
    // Setup event listeners
    setupEventListeners();
    
    console.log('TON Miner Demo initialized');
});

function setupEventListeners() {
    // Smart unlock button
    document.getElementById('smart-unlock-btn').addEventListener('click', handleSmartUnlock);
}

// Render miners grid
function renderMiners() {
    const minersGrid = document.getElementById('miners-grid');
    const miners = minersManager.getAllMiners();
    const balance = tonConnect.getBalance();
    
    minersGrid.innerHTML = '';
    
    miners.forEach(miner => {
        const canAfford = miner.price <= balance;
        const card = createMinerCard(miner, canAfford);
        minersGrid.appendChild(card);
    });
}

// Create miner card element
function createMinerCard(miner, canAfford) {
    const card = document.createElement('div');
    card.className = `miner-card ${miner.isUnlocked ? 'unlocked' : ''}`;
    
    const badgeClass = miner.isUnlocked ? 'badge-unlocked' : 
                      (canAfford ? 'badge-available' : 'badge-locked');
    const badgeText = miner.isUnlocked ? '✓ Unlocked' : 
                     (canAfford ? 'Available' : 'Locked');
    
    card.innerHTML = `
        <div class="miner-header">
            <div class="miner-icon">${miner.icon}</div>
            <div class="miner-badge ${badgeClass}">${badgeText}</div>
        </div>
        <div class="miner-name">${miner.name}</div>
        <div class="miner-description">${miner.description}</div>
        <div class="miner-stats">
            <div class="stat-item">
                <div class="stat-label">Hash Rate</div>
                <div class="stat-value">${miner.hashRate}</div>
            </div>
            <div class="stat-item">
                <div class="stat-label">Daily Earnings</div>
                <div class="stat-value">${miner.dailyEarnings}</div>
            </div>
        </div>
        <div class="miner-price">${miner.price} TON</div>
        <button class="unlock-btn" 
                onclick="handleUnlockMiner(${miner.id})" 
                ${(!canAfford || miner.isUnlocked) ? 'disabled' : ''}>
            ${miner.isUnlocked ? 'Already Unlocked' : (canAfford ? 'Unlock Now' : 'Insufficient Balance')}
        </button>
    `;
    
    return card;
}

// Handle individual miner unlock
async function handleUnlockMiner(minerId) {
    const miner = minersManager.getMinerById(minerId);
    if (!miner) {
        showToast('Miner not found', 'error');
        return;
    }
    
    if (minersManager.isMinerUnlocked(minerId)) {
        showToast('Miner already unlocked', 'info');
        return;
    }
    
    const balance = tonConnect.getBalance();
    const cost = minersManager.calculateBatchCost(miner.price);
    
    if (balance < cost.total) {
        showToast('Insufficient balance', 'error');
        return;
    }
    
    // Show confirmation
    const confirmed = confirm(`Unlock ${miner.name}?\n\nPrice: ${miner.price} TON\nFee: ${cost.verificationFee} TON\nTotal: ${cost.total.toFixed(2)} TON\n\nProceed?`);
    
    if (!confirmed) return;
    
    try {
        // Build batch transaction
        const messages = buildBatchMessages(miner);
        
        // Send transaction
        await tonConnect.sendBatchTransaction(messages);
        
        // Mark as unlocked
        minersManager.unlockMiner(minerId);
        
        showToast(`${miner.name} unlocked successfully!`, 'success');
        
        // Re-render miners
        renderMiners();
        
    } catch (error) {
        console.error('Unlock failed:', error);
        showToast('Failed to unlock miner', 'error');
    }
}

// Handle smart unlock (find best affordable miner)
async function handleSmartUnlock() {
    const balance = tonConnect.getBalance();
    
    if (balance <= 0) {
        showToast('Please connect your wallet first', 'error');
        return;
    }
    
    // Find best affordable miner
    const bestMiner = minersManager.findBestAffordableMiner(balance);
    
    if (!bestMiner) {
        showToast('No affordable miners available', 'info');
        return;
    }
    
    // Show recommendation
    showRecommendation(bestMiner, balance);
}

// Show recommendation UI
function showRecommendation(miner, balance) {
    const recommendationDiv = document.getElementById('recommendation');
    const cost = minersManager.calculateBatchCost(miner.price);
    const remaining = balance - cost.minerPrice - cost.verificationFee;
    
    recommendationDiv.innerHTML = `
        <div class="recommendation-title">🎯 Recommended for You</div>
        <div class="recommendation-details">
            <div class="detail-row">
                <span class="detail-label">Miner:</span>
                <span class="detail-value">${miner.icon} ${miner.name}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Miner Price:</span>
                <span class="detail-value">${miner.price} TON</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Verification Fee:</span>
                <span class="detail-value">${cost.verificationFee} TON</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Your Balance:</span>
                <span class="detail-value">${balance.toFixed(2)} TON</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Remaining After:</span>
                <span class="detail-value">${remaining.toFixed(2)} TON</span>
            </div>
        </div>
        <button class="confirm-batch-btn" onclick="confirmBatchUnlock(${miner.id})">
            ⚡ Confirm & Unlock (1 Transaction)
        </button>
    `;
    
    recommendationDiv.classList.remove('hidden');
}

// Confirm and execute batch unlock
async function confirmBatchUnlock(minerId) {
    const miner = minersManager.getMinerById(minerId);
    if (!miner) {
        showToast('Miner not found', 'error');
        return;
    }
    
    try {
        // Build batch transaction with multiple messages
        const messages = buildBatchMessages(miner);
        
        // Send the batch transaction
        await tonConnect.sendBatchTransaction(messages);
        
        // Mark as unlocked
        minersManager.unlockMiner(minerId);
        
        showToast(`✅ ${miner.name} unlocked in one transaction!`, 'success');
        
        // Hide recommendation
        document.getElementById('recommendation').classList.add('hidden');
        
        // Re-render miners
        renderMiners();
        
        // Refresh balance
        tonConnect.fetchBalance();
        
    } catch (error) {
        console.error('Batch unlock failed:', error);
        showToast('Transaction failed. Please try again.', 'error');
    }
}

// Build batch transaction messages
function buildBatchMessages(miner) {
    const messages = [];
    
    // Message 1: Verification fee payment
    messages.push({
        address: 'EQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqB2N', 
        amount: (minersManager.verificationFee * 1e9).toString()
        // ✅ REMOVED payload: '' to prevent wallet crash
    });
    
    // Message 2: Unlock miner
    messages.push({
        address: 'EQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqB2N', 
        amount: (miner.price * 1e9).toString()
        // ✅ REMOVED payload: '' to prevent wallet crash
    });
    
    console.log('📦 Prepared Batch Messages:', messages);
    return messages;
}
    // Message 1: Verification fee payment
    messages.push({
        address: 'EQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqB2N', 
        amount: (minersManager.verificationFee * 1e9).toString(), 
        payload: '' 
    });
    
    // Message 2: Unlock miner
    messages.push({
        address: 'EQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqB2N', 
        amount: (miner.price * 1e9).toString(), 
        payload: '' 
    });
    
    return messages;
}

// Utility functions
function showLoading(show) {
    const overlay = document.getElementById('loading-overlay');
    if (show) {
        overlay.classList.remove('hidden');
    } else {
        overlay.classList.add('hidden');
    }
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    
    container.appendChild(toast);
    
    // Auto-remove after 3 seconds
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Watch for wallet connection to render miners automatically
const originalHandleConnection = TonConnectManager.prototype.handleConnection;
TonConnectManager.prototype.handleConnection = function(account) {
    originalHandleConnection.call(this, account);
    renderMiners();
};
