const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');

function loadData() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            const raw = fs.readFileSync(DATA_FILE, 'utf8');
            return JSON.parse(raw);
        }
    } catch (e) {
        console.error('❌ Error loading data.json:', e.message);
    }
    return {
        stock: {
            "2Hours": [],
            "5Hours": [],
            "12Hours": [],
            "1Day": [],
            "3Days": [],
            "7Days": [],
            "14Days": [],
            "30Days": []
        },
        generatedKeys: [],
        totalGenerated: 0,
        lastGenerated: null,
        balance: 2147447727
    };
}

function saveData(data) {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    } catch (e) {
        console.error('❌ Error saving data.json:', e.message);
    }
}

function addGeneratedKey(key, packageId) {
    const data = loadData();
    const entry = {
        key: key,
        package: packageId,
        status: 'active',
        generatedAt: new Date().toISOString()
    };
    data.generatedKeys.push(entry);
    data.totalGenerated = (data.totalGenerated || 0) + 1;
    data.lastGenerated = new Date().toISOString();
    
    if (!data.stock[packageId]) {
        data.stock[packageId] = [];
    }
    data.stock[packageId].push(key);
    
    saveData(data);
    return entry;
}

function getStats() {
    const data = loadData();
    let totalStock = 0;
    for (const label in data.stock) {
        totalStock += data.stock[label].length;
    }
    return {
        totalGenerated: data.totalGenerated || 0,
        lastGenerated: data.lastGenerated,
        totalStock: totalStock,
        balance: data.balance || 0,
        keysByPackage: Object.keys(data.stock).map(pkg => ({
            package: pkg,
            count: data.stock[pkg].length
        }))
    };
}

function getRecentKeys(limit = 20) {
    const data = loadData();
    return data.generatedKeys.slice(-limit).reverse();
}

module.exports = {
    loadData,
    saveData,
    addGeneratedKey,
    getStats,
    getRecentKeys
};