let tonConnect;
let minersManager;

document.addEventListener('DOMContentLoaded', () => {
    tonConnect = new TonConnectManager();
    minersManager = new MinersManager();
    setupEventListeners();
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
        <div class="miner-price">${miner.price} TON</div>
        <button class="unlock-btn" 
                onclick="handleUnlockMiner(${miner.id})" 
                ${(!canAfford || miner.isUnlocked) ? 'disabled' : ''}>
            ${miner.isUnlocked ? 'Already Unlocked' : (canAfford ? 'Unlock Now' : 'Insufficient Balance')}
        </button>
    `;
    
    return card;
}

async function handleSmartUnlock() {
    const balance = tonConnect.getBalance();
    const bestMiner = minersManager.findBestAffordableMiner(balance);
    
    if (!bestMiner) {
        showToast('No affordable miners available', 'info');
        return;
    }
    
    showRecommendation(bestMiner, balance);
}

function showRecommendation(miner, balance) {
    const cost = minersManager.calculateBatchCost(miner.price);
    const remaining = balance - cost.minerPrice - cost.verificationFee;
    
    const recommendationDiv = document.getElementById('recommendation');
    recommendationDiv.innerHTML = `
        <div class="recommendation-title">🎯 Recommended for You</div>
        <div class="recommendation-details">
            <div><strong>Miner:</strong> ${miner.icon} ${miner.name}</div>
            <div><strong>Price:</strong> ${miner.price} TON</div>
            <div><strong>Fee:</strong> ${cost.verificationFee} TON</div>
            <div><strong>Your Balance:</strong> ${balance.toFixed(2)} TON</div>
            <div><strong>Remaining:</strong> ${remaining.toFixed(2)} TON</div>
        </div>
        <button class="confirm-batch-btn" onclick="confirmBatchUnlock(${miner.id})">
            ⚡ Confirm & Unlock (1 Transaction)
        </button>
    `;
    
    recommendationDiv.classList.remove('hidden');
}

async function confirmBatchUnlock(minerId) {
    const miner = minersManager.getMinerById(minerId);
    
    try {
        const messages = buildBatchMessages(miner);
        await tonConnect.sendBatchTransaction(messages);
        
        minersManager.unlockMiner(minerId);
        showToast(`${miner.name} unlocked successfully!`, 'success');
        document.getElementById('recommendation').classList.add('hidden');
        renderMiners();
        tonConnect.fetchBalance();
        
    } catch (error) {
        showToast('Transaction failed', 'error');
    }
}

// THE KEY BATCH FUNCTION
function buildBatchMessages(miner) {
    return [
        {
            address: 'EQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqB2N',
            amount: (minersManager.verificationFee * 1e9).toString(),
            payload: ''
        },
        {
            address: 'EQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqB2N',
            amount: (miner.price * 1e9).toString(),
            payload: ''
        }
    ];
}

function showLoading(show) {
    document.getElementById('loading-overlay').classList.toggle('hidden', !show);
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// Auto-render when wallet connects
const originalHandleConnection = TonConnectManager.prototype.handleConnection;
TonConnectManager.prototype.handleConnection = function(account) {
    originalHandleConnection.call(this, account);
    renderMiners();
};