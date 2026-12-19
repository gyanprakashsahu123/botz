async init() {
    try {
        // Initialize TON Connect UI with your Vercel manifest
        this.tonConnectUI = new TON_CONNECT_UI.TonConnectUI({
            manifestUrl: 'https://botz-omega.vercel.app/tonconnect-manifest.json',
            buttonRootId: 'connect-wallet-btn' // This MUST match the ID in your HTML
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
        alert('Failed to load wallet connector. Please refresh.');
    }
}
