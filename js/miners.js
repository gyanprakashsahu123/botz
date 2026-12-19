const MINERS_DATA = [
    {
        id: 1,
        name: "Basic Miner",
        icon: "⛏️",
        description: "Entry-level mining rig for beginners",
        price: 0.5,
        hashRate: "10 MH/s",
        dailyEarnings: "0.01 TON"
    },
    {
        id: 2,
        name: "Advanced Miner",
        icon: "🔧",
        description: "Mid-tier rig with better efficiency",
        price: 1.5,
        hashRate: "35 MH/s",
        dailyEarnings: "0.03 TON"
    },
    {
        id: 3,
        name: "Pro Miner",
        icon: "💎",
        description: "Professional-grade mining equipment",
        price: 3.8,
        hashRate: "80 MH/s",
        dailyEarnings: "0.07 TON"
    },
    {
        id: 4,
        name: "Elite Miner",
        icon: "🚀",
        description: "Top-tier mining rig for maximum profits",
        price: 7.5,
        hashRate: "150 MH/s",
        dailyEarnings: "0.13 TON"
    },
    {
        id: 5,
        name: "Quantum Miner",
        icon: "⚡",
        description: "Next-gen quantum computing miner",
        price: 15.0,
        hashRate: "300 MH/s",
        dailyEarnings: "0.25 TON"
    }
];

let unlockedMiners = new Set();

class MinersManager {
    constructor() {
        this.miners = MINERS_DATA;
        this.verificationFee = 0.1;
        this.gasReserve = 0.15;
    }

    getAllMiners() {
        return this.miners.map(miner => ({
            ...miner,
            isUnlocked: unlockedMiners.has(miner.id),
            canAfford: false
        }));
    }

    getMinerById(id) {
        return this.miners.find(m => m.id === id);
    }

    unlockMiner(minerId) {
        unlockedMiners.add(minerId);
    }

    isMinerUnlocked(minerId) {
        return unlockedMiners.has(minerId);
    }

    findBestAffordableMiner(balance) {
        const maxSpendable = balance - this.verificationFee - this.gasReserve;
        if (maxSpendable <= 0) return null;

        const affordableLocked = this.miners.filter(miner => 
            !unlockedMiners.has(miner.id) && miner.price <= maxSpendable
        );

        if (affordableLocked.length === 0) return null;
        return affordableLocked.sort((a, b) => b.price - a.price)[0];
    }

    calculateBatchCost(minerPrice) {
        return {
            verificationFee: this.verificationFee,
            minerPrice: minerPrice,
            gasReserve: this.gasReserve,
            total: minerPrice + this.verificationFee + this.gasReserve
        };
    }
}

window.MinersManager = MinersManager;