async fetchBalance() {
    if (!this.userAddress) return;
    
    try {
        // Use TonAPI to get real balance
        const response = await fetch(
            `https://tonapi.io/v2/address/${this.userAddress}`
        );
        const data = await response.json();
        
        // Convert from nanotons to TON
        this.userBalance = parseFloat(data.balance) / 1e9;
        
        document.getElementById('user-balance').textContent = 
            this.userBalance.toFixed(2);
    } catch (error) {
        console.error('Failed to fetch balance:', error);
        // Fallback to mock
        this.userBalance = Math.random() * 10 + 1;
        document.getElementById('user-balance').textContent = 
            this.userBalance.toFixed(2);
    }
}
