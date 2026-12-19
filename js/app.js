// Main Application Logic

let tonConnect;
let minersManager;

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    if (typeof TonConnectManager === 'undefined') {
        console.error('TonConnectManager not loaded! Check ton-connect.js');
        alert('App initialization failed. Please refresh.');
        return;
    }

    tonConnect = new TonConnectManager();
    minersManager = new MinersManager();
    setupEventListeners();
    
    console.log('TON Miner Demo initialized');
});

function setupEventListeners() {
    document.getElementById('smart-unlock-btn').addEventListener('click', handleSmartUnlock);
}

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
    
    const confirmed = confirm(`Unlock ${miner.name}?\n\nPrice: ${miner.price} TON\nFee: ${cost.verificationFee} TON\nTotal: ${cost.total.toFixed(2)} TON\n\nProceed?`);
    
    if (!confirmed) return;
    
    try {
        showLoading(true);
        const messages = buildBatchMessages(miner);
        await tonConnect.sendBatchTransaction(messages);
        
        minersManager.unlockMiner(minerId);
        showToast(`${miner.name} unlocked successfully!`, 'success');
        renderMiners();
        
    } catch (error) {
        console.error('Unlock failed:', error);
        showToast('Failed to unlock miner', 'error');
    } finally {
        showLoading(false);
    }
}

async function handleSmartUnlock() {
    const balance = tonConnect.getBalance();
    
    if (balance <= 0) {
        showToast('Please connect your wallet first', 'error');
        return;
    }
    
    const bestMiner = minersManager.findBestAffordableMiner(balance);
    
    if (!bestMiner) {
        showToast('No affordable miners available', 'info');
        return;
    }
    
    showRecommendation(bestMiner, balance);
}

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

async function confirmBatchUnlock(minerId) {
    const miner = minersManager.getMinerById(minerId);
    if (!miner) {
        showToast('Miner not found', 'error');
        return;
    }
    
    try {
        showLoading(true);
        
        const messages = buildBatchMessages(miner);
        await tonConnect.sendBatchTransaction(messages);
        
        minersManager.unlockMiner(minerId);
        showToast(`✅ ${miner.name} unlocked in one transaction!`, 'success');
        
        document.getElementById('recommendation').classList.add('hidden');
        renderMiners();
        tonConnect.fetchBalance();
        
    } catch (error) {
        console.error('Batch unlock failed:', error);
        showToast('Transaction failed or was rejected.', 'error');
    } finally {
        showLoading(false);
    }
}

// ✅ FIXED: Removed the empty 'payload' property to prevent wallet crashes
function buildBatchMessages(miner) {
    const messages = [];
    
    messages.push({
        address: 'EQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqB2N', 
        amount: (minersManager.verificationFee * 1e9).toString()
    });
    
    messages.push({
        address: 'EQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqB2N', 
        amount: (miner.price * 1e9).toString()
    });
    
    console.log('📦 Prepared Batch Messages:', messages);
    return messages;
}

function showLoading(show) {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
        if (show) {
            overlay.classList.remove('hidden');
        } else {
            overlay.classList.add('hidden');
        }
    }
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    
    container.appendChild(toast);
    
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
