const express = require('express');
const cors = require('cors');
const path = require('path');
const axios = require('axios');
const https = require('https');

const { loadData, saveData, addGeneratedKey, getStats, getRecentKeys } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ============================================================
// 🔥 VENOMKEY CREDENTIALS
// ============================================================
const VENOMKEY_URL = 'https://venomkey.com';
const USERNAME = 'Hackerloi';
const PASSWORD = 'Hackerloi';

// ============================================================
// LOGIN TO VENOMKEY
// ============================================================
async function loginToVenomkey() {
    console.log('🔐 Logging in to Venomkey...');
    
    try {
        const response = await axios.post(
            `${VENOMKEY_URL}/login`,
            new URLSearchParams({
                username: USERNAME,
                password: PASSWORD
            }),
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                },
                httpsAgent: new https.Agent({ rejectUnauthorized: false }),
                maxRedirects: 5,
                timeout: 30000
            }
        );
        
        const cookies = response.headers['set-cookie'] || [];
        const cookieString = cookies.map(c => c.split(';')[0]).join('; ');
        
        if (cookieString) {
            console.log('✅ Login successful!');
            return cookieString;
        }
        console.log('❌ Login failed');
        return null;
    } catch (error) {
        console.error('❌ Login error:', error.message);
        return null;
    }
}

// ============================================================
// GENERATE KEY ON VENOMKEY
// ============================================================
async function generateKeyOnVenomkey(cookie, packageId = '2Hours', customKey = null) {
    const key = customKey || 'BS-' + Date.now().toString(36).toUpperCase() + 
                Math.random().toString(36).substr(2, 6).toUpperCase();
    
    const durationMap = {
        '2Hours': '2 Hours',
        '5Hours': '5 Hours',
        '12Hours': '12 Hours',
        '1Day': '1 Day',
        '3Days': '3 Days',
        '7Days': '7 Days',
        '14Days': '14 Days',
        '30Days': '30 Days'
    };
    
    try {
        const response = await axios.post(
            `${VENOMKEY_URL}/keys/generate`,
            new URLSearchParams({
                game: 'PUBG Mobile',
                max_devices: '1',
                duration: durationMap[packageId] || '2 Hours',
                custom_key: key,
                bulk: '1'
            }),
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Cookie': cookie,
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                },
                httpsAgent: new https.Agent({ rejectUnauthorized: false }),
                timeout: 15000
            }
        );
        
        const data = response.data;
        if (typeof data === 'string' && !data.toLowerCase().includes('error')) {
            return { success: true, key: key };
        }
        return { success: false, error: 'Generation failed' };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// ============================================================
// 🔥 API ROUTES
// ============================================================

// Get stats
app.get('/api/stats', (req, res) => {
    try {
        const stats = getStats();
        res.json({ success: true, stats });
    } catch (e) {
        res.status(500).json({ success: false, error: e.message });
    }
});

// Get recent keys
app.get('/api/keys/recent', (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 20;
        const keys = getRecentKeys(limit);
        res.json({ success: true, keys });
    } catch (e) {
        res.status(500).json({ success: false, error: e.message });
    }
});

// Generate key
app.post('/api/generate', async (req, res) => {
    const { packageId, count } = req.body;
    const pkg = packageId || '2Hours';
    const quantity = Math.min(count || 1, 10);
    
    try {
        const cookie = await loginToVenomkey();
        if (!cookie) {
            return res.status(401).json({ 
                success: false, 
                error: 'Failed to login to Venomkey' 
            });
        }
        
        const keys = [];
        for (let i = 0; i < quantity; i++) {
            const result = await generateKeyOnVenomkey(cookie, pkg);
            
            if (result.success) {
                addGeneratedKey(result.key, pkg);
                keys.push(result.key);
            }
            
            if (i < quantity - 1) {
                await new Promise(r => setTimeout(r, 1500));
            }
        }
        
        res.json({
            success: true,
            generated: keys.length,
            keys: keys,
            package: pkg
        });
        
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// Serve index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
    const stats = getStats();
    console.log(`\n${'='.repeat(50)}`);
    console.log(`🚀 VENOMKEY WEB PANEL`);
    console.log(`${'='.repeat(50)}`);
    console.log(`🌐 Web: http://localhost:${PORT}`);
    console.log(`💰 Balance: $${stats.balance.toLocaleString()}`);
    console.log(`📦 Total stock: ${stats.totalStock} keys`);
    console.log(`📋 Total generated: ${stats.totalGenerated}`);
    console.log(`${'='.repeat(50)}\n`);
});