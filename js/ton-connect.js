class TonConnectManager {
    constructor() {
        this.tonConnectUI = null;
        this.isConnected = false;
        this.userAddress = null;
        this.userBalance = 0;
        
        // Initialize when DOM is ready
        this.init();
    }

    async init() {
        try {
            // FIXED: Point to your actual Vercel manifest
            this.tonConnectUI = new TON_CONNECT_UI.TonConnectUI({
                manifestUrl: 'https://botz-omega.vercel.app/tonconnect-manifest.json',
                buttonRootId: 'connect-wallet-btn'
            });

            await this.tonConnectUI.connectionRestored;
            
            if (this.tonConnectUI.account) {
                this.handleConnection(this.tonConnectUI.account);
            }

            this.tonConnectUI.onStatusChange((wallet) => {
                if (wallet) {
                    this.handleConnection(wallet.account);
                } else {
                    this.handleDisconnection();
                }
            });

            console.log('✅ TON Connect initialized');
        } catch (error) {
            console.error('❌ TON Connect Init Error:', error);
            alert('Failed to initialize wallet. Please refresh.');
        }
    }

    handleConnection(account) {
        this.isConnected = true;
        this.userAddress = account.address;
        
        document.getElementById('wallet-status').innerHTML = 
            '<span class="status-text connected">● Connected</span>';
        document.getElementById('wallet-address').textContent = 
            this.formatAddress(account.address);
        document.getElementById('connect-section').classList.add('hidden');
        document.getElementById('user-info').classList.remove('hidden');
        document.getElementById('miners-section').classList.remove('hidden');
        document.getElementById('batch-section').classList.remove('hidden');
        
        this.fetchBalance();
    }

    handleDisconnection() {
        this.isConnected = false;
        this.userAddress = null;
        this.userBalance = 0;
        
        document.getElementById('wallet-status').innerHTML = 
            '<span class="status-text">Not Connected</span>';
        document.getElementById('connect-section').classList.remove('hidden');
        document.getElementById('user-info').classList.add('hidden');
        document.getElementById('miners-section').classList.add('hidden');
        document.getElementById('batch-section').classList.add('hidden');
    }

    async fetchBalance() {
        if (!this.userAddress) return;
        
        try {
            // Mock balance for demo - replace with real API later
            this.userBalance = Math.random() * 10 + 1;
            document.getElementById('user-balance').textContent = 
                this.userBalance.toFixed(2);
        } catch (error) {
            console.error('Failed to fetch balance:', error);
        }
    }

    formatAddress(address) {
        return address.slice(0, 6) + '...' + address.slice(-4);
    }

    async sendBatchTransaction(messages) {
        if (!this.isConnected) throw new Error('Wallet not connected');

        const transaction = {
            validUntil: Math.floor(Date.now() / 1000) + 600,
            messages: messages
        };

        try {
            showLoading(true);
            const result = await this.tonConnectUI.sendTransaction(transaction);
            showLoading(false);
            return result;
        } catch (error) {
            showLoading(false);
            throw error;
        }
    }

    getAddress() { return this.userAddress; }
    getBalance() { return this.userBalance; }
    isConnectedStatus() { return this.isConnected; }
}

// Export globally
window.TonConnectManager = TonConnectManager;
