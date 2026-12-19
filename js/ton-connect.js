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
            // Initialize TON Connect UI with your Vercel manifest
            this.tonConnectUI = new TON_CONNECT_UI.TonConnectUI({
                manifestUrl: 'https://botz-omega.vercel.app/tonconnect-manifest.json',
                buttonRootId: 'connect-wallet-btn'
            });

            // Wait for connection restoration
            await this.tonConnectUI.connectionRestored;
            
            // Check if already connected
            if (this.tonConnectUI.account) {
                this.handleConnection(this.tonConnectUI.account);
            }

            // Listen for status changes
            this.tonConnectUI.onStatusChange((wallet) => {
                if (wallet) {
                    this.handleConnection(wallet.account);
                } else {
                    this.handleDisconnection();
                }
            });

            console.log('✅ TON Connect initialized successfully');
        } catch (error) {
            console.error('❌ TON Connect Init Error:', error);
            alert('Failed to initialize wallet connector. Please refresh.');
        }
    }

    handleConnection(account) {
        this.isConnected = true;
        this.userAddress = account.address;
        
        // Update UI
        document.getElementById('wallet-status').innerHTML = 
            '<span class="status-text connected">● Connected</span>';
        document.getElementById('wallet-address').textContent = 
            this.formatAddress(account.address);
        
        // Show main sections
        document.getElementById('connect-section').classList.add('hidden');
        document.getElementById('user-info').classList.remove('hidden');
        document.getElementById('miners-section').classList.remove('hidden');
        document.getElementById('batch-section').classList.remove('hidden');
        
        // Fetch the REAL on-chain balance
        this.fetchBalance();
    }

    handleDisconnection() {
        this.isConnected = false;
        this.userAddress = null;
        this.userBalance = 0;
        
        // Update UI
        document.getElementById('wallet-status').innerHTML = 
            '<span class="status-text">Not Connected</span>';
        document.getElementById('wallet-address').textContent = '-';
        document.getElementById('user-balance').textContent = '0.00';
        
        // Hide main sections
        document.getElementById('connect-section').classList.remove('hidden');
        document.getElementById('user-info').classList.add('hidden');
        document.getElementById('miners-section').classList.add('hidden');
        document.getElementById('batch-section').classList.add('hidden');
    }

    // ✅ UPDATED: Fetches REAL on-chain balance using TonAPI
    async fetchBalance() {
        if (!this.userAddress) return;

        try {
            // Fetch real balance from TonAPI (Free, no API key needed for basic use)
            const response = await fetch(`https://tonapi.io/v2/accounts/${this.userAddress}`);
            const data = await response.json();

            if (data.balance) {
                // The API returns balance in nanotons. Divide by 1,000,000,000 to get TON.
                this.userBalance = parseInt(data.balance) / 1e9;
            } else {
                this.userBalance = 0;
            }

            // Update the UI with the REAL balance
            document.getElementById('user-balance').textContent = this.userBalance.toFixed(2);
            console.log('✅ Real balance fetched:', this.userBalance, 'TON');

        } catch (error) {
            console.error('❌ Failed to fetch real balance:', error);
            // Fallback to 0 if API fails
            this.userBalance = 0;
            document.getElementById('user-balance').textContent = '0.00';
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

        console.log('🚀 Sending Transaction to Wallet:', transaction);

        try {
            // The wallet UI will open here
            const result = await this.tonConnectUI.sendTransaction(transaction);
            console.log('✅ Transaction Sent Successfully:', result);
            return result;
        } catch (error) {
            console.error('❌ Transaction Failed or Rejected:', error);
            throw error;
        }
    }

    getAddress() { return this.userAddress; }
    getBalance() { return this.userBalance; }
    isConnectedStatus() { return this.isConnected; }
}

// Export globally so app.js can use it
window.TonConnectManager = TonConnectManager;
