const TelegramBot = require('node-telegram-bot-api');
const axios = require('axios');
const https = require('https');
const fs = require('fs');

// ============================================================
// 🔥 YOUR BOT CONFIG
// ============================================================
const BOT_TOKEN = '8604504350:AAEEYDta9iHgqaGdgWT8N1h13YpMZb_gbYg';
const ADMIN_ID = '8595999663';

// Venomkey credentials
const VENOMKEY_URL = 'https://venomkey.com';
const VK_USERNAME = 'Hackerloi';
const VK_PASSWORD = 'Hackerloi';

// Data file
const DATA_FILE = 'data.json';

// ============================================================
// DATABASE FUNCTIONS
// ============================================================
function loadData() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        }
    } catch (e) {}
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
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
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

function getStockCount(packageId) {
    const data = loadData();
    if (!data.stock[packageId]) return 0;
    return data.stock[packageId].length;
}

function getTotalStock() {
    const data = loadData();
    let total = 0;
    for (const label in data.stock) {
        total += data.stock[label].length;
    }
    return total;
}

// ============================================================
// LOGIN TO VENOMKEY
// ============================================================
async function loginToVenomkey() {
    console.log('🔐 Logging in to Venomkey...');
    
    try {
        const response = await axios.post(
            `${VENOMKEY_URL}/login`,
            new URLSearchParams({
                username: VK_USERNAME,
                password: VK_PASSWORD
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
// START BOT
// ============================================================
const bot = new TelegramBot(BOT_TOKEN, { polling: true });
console.log('🤖 VenomKey Bot started!');
console.log(`👤 Admin ID: ${ADMIN_ID}`);

// ============================================================
// /start
// ============================================================
bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    const isAdmin = String(chatId) === String(ADMIN_ID);

    let text = '👋 **VENOMKEY BOT**\n─────────────────\n\n';
    text += '🛒 **BUYER:**\n';
    text += '   /buy - View packages & prices\n';
    text += '   /stok - Check key stock\n';
    text += '   /cek [order_id] - Check key status\n\n';
    
    if (isAdmin) {
        text += '🔑 **ADMIN:**\n';
        text += '   /gen [package] [count] - Generate keys\n';
        text += '   /genfree - Generate free key\n';
        text += '   /addkey [package] [key] - Add key manually\n';
        text += '   /keys - List all keys\n';
        text += '   /stats - Statistics\n';
        text += '   /balance - Check balance\n';
    }
    
    text += '\n❓ /help - Help';
    
    bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
});

// ============================================================
// /help
// ============================================================
bot.onText(/\/help/, (msg) => {
    const chatId = msg.chat.id;
    const isAdmin = String(chatId) === String(ADMIN_ID);

    let text = '❓ **HELP**\n─────────────────\n\n';
    text += '🛒 **BUYER:**\n';
    text += '   /buy - View packages & prices\n';
    text += '   /stok - Check key stock\n';
    text += '   /cek [order_id] - Check key status\n\n';
    
    if (isAdmin) {
        text += '🔑 **ADMIN:**\n';
        text += '   /gen [package] [count] - Generate keys\n';
        text += '      Example: /gen 1Day 10\n';
        text += '   /genfree - Generate 1 free key\n';
        text += '   /addkey [package] [key] - Add key manually\n';
        text += '   /keys - List all keys\n';
        text += '   /stats - Statistics\n';
        text += '   /balance - Check balance\n';
    }
    
    bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
});

// ============================================================
// /buy
// ============================================================
bot.onText(/\/buy/, (msg) => {
    const chatId = msg.chat.id;
    
    let text = '🛒 **PACKAGES**\n─────────────────\n\n';
    text += '📌 2 Hours - ₹10\n';
    text += '📌 5 Hours - ₹20\n';
    text += '📌 12 Hours - ₹50\n';
    text += '📌 1 Day - ₹80\n';
    text += '📌 3 Days - ₹150\n';
    text += '📌 7 Days - ₹250\n';
    text += '📌 14 Days - ₹350\n';
    text += '📌 30 Days - ₹500\n\n';
    text += '─────────────────\n';
    text += '📝 Contact admin to purchase: @Hackerloi';
    
    bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
});

// ============================================================
// /stok
// ============================================================
bot.onText(/\/stok/, (msg) => {
    const chatId = msg.chat.id;
    
    const data = loadData();
    let text = '📊 **KEY STOCK**\n─────────────────\n\n';
    
    const packages = ['2Hours', '5Hours', '12Hours', '1Day', '3Days', '7Days', '14Days', '30Days'];
    const names = ['2 Hours', '5 Hours', '12 Hours', '1 Day', '3 Days', '7 Days', '14 Days', '30 Days'];
    
    packages.forEach((pkg, i) => {
        const count = getStockCount(pkg);
        text += `📦 ${names[i]}: ${count > 0 ? `✅ ${count}` : '❌ 0'}\n`;
    });
    
    const total = getTotalStock();
    text += `\n─────────────────\n📦 Total: ${total} keys`;
    
    bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
});

// ============================================================
// /cek - Check key by order ID or key
// ============================================================
bot.onText(/\/cek (.+)/, (msg, match) => {
    const chatId = msg.chat.id;
    const query = match[1].trim();
    
    const data = loadData();
    
    // Check if it's a key
    const foundKey = data.generatedKeys.find(k => k.key === query);
    if (foundKey) {
        let text = `🔍 **KEY DETAILS**\n─────────────────\n\n`;
        text += `🔑 Key: \`${foundKey.key}\`\n`;
        text += `📦 Package: ${foundKey.package}\n`;
        text += `📊 Status: ✅ Active\n`;
        text += `🕐 Generated: ${new Date(foundKey.generatedAt).toLocaleString()}`;
        return bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
    }
    
    bot.sendMessage(chatId, `❌ Key/Order \`${query}\` not found!`, { parse_mode: 'Markdown' });
});

// ============================================================
// 🔴 ADMIN COMMANDS
// ============================================================

// ============================================================
// /gen - Generate keys from Venomkey
// ============================================================
bot.onText(/\/gen (.+)/, async (msg, match) => {
    const chatId = msg.chat.id;
    
    if (String(chatId) !== String(ADMIN_ID)) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }
    
    const args = match[1].split(' ');
    const packageId = args[0]?.toUpperCase() || '2HOURS';
    const count = Math.min(parseInt(args[1]) || 5, 50);
    
    const packageMap = {
        '2HOURS': '2Hours',
        '5HOURS': '5Hours',
        '12HOURS': '12Hours',
        '1DAY': '1Day',
        '3DAYS': '3Days',
        '7DAYS': '7Days',
        '14DAYS': '14Days',
        '30DAYS': '30Days'
    };
    
    const pkg = packageMap[packageId];
    if (!pkg) {
        return bot.sendMessage(chatId,
            `❌ Invalid package!\n📋 Available: 2Hours, 5Hours, 12Hours, 1Day, 3Days, 7Days, 14Days, 30Days`,
            { parse_mode: 'Markdown' }
        );
    }
    
    await bot.sendMessage(chatId, `⏳ Generating ${count} keys for ${pkg}...`);
    
    try {
        const cookie = await loginToVenomkey();
        if (!cookie) {
            return bot.sendMessage(chatId, '❌ Failed to login to Venomkey!');
        }
        
        let success = 0;
        let keys = [];
        
        for (let i = 0; i < count; i++) {
            const result = await generateKeyOnVenomkey(cookie, pkg);
            if (result.success) {
                addGeneratedKey(result.key, pkg);
                success++;
                keys.push(result.key);
            }
            if (i < count - 1) {
                await new Promise(r => setTimeout(r, 1500));
            }
        }
        
        if (success > 0) {
            let text = `✅ **${success} KEYS GENERATED!**\n─────────────────\n\n`;
            text += `📦 Package: ${pkg}\n\n`;
            text += `🔑 Keys:\n`;
            keys.slice(0, 15).forEach((k, i) => {
                text += `   ${i+1}. \`${k}\`\n`;
            });
            if (keys.length > 15) {
                text += `   ... and ${keys.length - 15} more\n`;
            }
            bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
        } else {
            bot.sendMessage(chatId, '❌ Failed to generate keys!');
        }
    } catch (e) {
        bot.sendMessage(chatId, `❌ Error: ${e.message}`);
    }
});

// ============================================================
// /genfree - Generate 1 free key
// ============================================================
bot.onText(/\/genfree/, async (msg) => {
    const chatId = msg.chat.id;
    
    if (String(chatId) !== String(ADMIN_ID)) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }
    
    await bot.sendMessage(chatId, '⏳ Generating free key...');
    
    try {
        const cookie = await loginToVenomkey();
        if (!cookie) {
            return bot.sendMessage(chatId, '❌ Failed to login to Venomkey!');
        }
        
        const result = await generateKeyOnVenomkey(cookie, '1Day');
        if (result.success) {
            addGeneratedKey(result.key, 'Free');
            bot.sendMessage(chatId,
                `🎁 **FREE KEY GENERATED!**\n─────────────────\n\n` +
                `🔑 \`${result.key}\`\n` +
                `📦 FREE 1 DAY`,
                { parse_mode: 'Markdown' }
            );
        } else {
            bot.sendMessage(chatId, '❌ Failed to generate free key!');
        }
    } catch (e) {
        bot.sendMessage(chatId, `❌ Error: ${e.message}`);
    }
});

// ============================================================
// /addkey - Add key manually
// ============================================================
bot.onText(/\/addkey (.+)/, (msg, match) => {
    const chatId = msg.chat.id;
    
    if (String(chatId) !== String(ADMIN_ID)) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }
    
    const args = match[1].split(' ');
    const packageId = args[0]?.toUpperCase() || '1DAY';
    const key = args[1]?.toUpperCase();
    
    const packageMap = {
        '2HOURS': '2Hours',
        '5HOURS': '5Hours',
        '12HOURS': '12Hours',
        '1DAY': '1Day',
        '3DAYS': '3Days',
        '7DAYS': '7Days',
        '14DAYS': '14Days',
        '30DAYS': '30Days'
    };
    
    const pkg = packageMap[packageId];
    if (!pkg) {
        return bot.sendMessage(chatId, '❌ Invalid package!');
    }
    
    if (!key || !key.startsWith('BS-')) {
        return bot.sendMessage(chatId, '❌ Invalid key format! Use: `/addkey 1Day BS-ABC123`', { parse_mode: 'Markdown' });
    }
    
    const data = loadData();
    if (!data.stock[pkg]) data.stock[pkg] = [];
    
    if (data.stock[pkg].includes(key)) {
        return bot.sendMessage(chatId, `⚠️ Key \`${key}\` already exists!`, { parse_mode: 'Markdown' });
    }
    
    addGeneratedKey(key, pkg);
    
    bot.sendMessage(chatId,
        `✅ **KEY ADDED!**\n─────────────────\n\n` +
        `🔑 \`${key}\`\n` +
        `📦 ${pkg}\n` +
        `📊 Total: ${getStockCount(pkg)} keys in ${pkg}`,
        { parse_mode: 'Markdown' }
    );
});

// ============================================================
// /keys - List all keys
// ============================================================
bot.onText(/\/keys/, (msg) => {
    const chatId = msg.chat.id;
    
    if (String(chatId) !== String(ADMIN_ID)) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }
    
    const data = loadData();
    let text = `🔑 **ALL KEYS**\n─────────────────\n\n`;
    let hasKeys = false;
    
    for (const pkg in data.stock) {
        if (data.stock[pkg] && data.stock[pkg].length > 0) {
            hasKeys = true;
            text += `📦 ${pkg} (${data.stock[pkg].length}):\n`;
            data.stock[pkg].slice(0, 5).forEach(k => {
                text += `   \`${k}\`\n`;
            });
            if (data.stock[pkg].length > 5) {
                text += `   ... and ${data.stock[pkg].length - 5} more\n`;
            }
            text += `\n`;
        }
    }
    
    if (!hasKeys) {
        text += '📭 No keys in stock yet.';
    }
    
    if (text.length > 4000) {
        fs.writeFileSync('keys_list.txt', text);
        bot.sendDocument(chatId, 'keys_list.txt');
    } else {
        bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
    }
});

// ============================================================
// /stats
// ============================================================
bot.onText(/\/stats/, (msg) => {
    const chatId = msg.chat.id;
    
    if (String(chatId) !== String(ADMIN_ID)) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }
    
    const data = loadData();
    const totalStock = getTotalStock();
    
    let text = '📊 **STATISTICS**\n─────────────────\n\n';
    text += `💰 Balance: $${(data.balance || 0).toLocaleString()}\n`;
    text += `📦 Total Stock: ${totalStock}\n`;
    text += `📋 Total Generated: ${data.totalGenerated || 0}\n`;
    text += `🕐 Last Generated: ${data.lastGenerated ? new Date(data.lastGenerated).toLocaleString() : 'Never'}\n`;
    text += `\n📦 Stock by Package:\n`;
    
    const packages = ['2Hours', '5Hours', '12Hours', '1Day', '3Days', '7Days', '14Days', '30Days'];
    packages.forEach(pkg => {
        const count = getStockCount(pkg);
        text += `   ${pkg}: ${count}\n`;
    });
    
    bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
});

// ============================================================
// /balance
// ============================================================
bot.onText(/\/balance/, (msg) => {
    const chatId = msg.chat.id;
    
    if (String(chatId) !== String(ADMIN_ID)) {
        return bot.sendMessage(chatId, '⛔ Admin only!');
    }
    
    const data = loadData();
    bot.sendMessage(chatId,
        `💰 **VENOMKEY BALANCE**\n─────────────────\n\n` +
        `👤 Account: Hackerloi\n` +
        `💰 Balance: $${(data.balance || 0).toLocaleString()}\n` +
        `💡 Unlimited keys available!`,
        { parse_mode: 'Markdown' }
    );
});

// ============================================================
// KEEP ALIVE
// ============================================================
console.log('\n🤖 VenomKey Bot is running!');
console.log('📌 Commands: /start, /help, /buy, /stok, /cek');
console.log('🔑 Admin: /gen, /genfree, /addkey, /keys, /stats, /balance');

setInterval(() => {
    console.log('🔄 Bot is alive at', new Date().toISOString());
}, 300000);