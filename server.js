// Minimal WebSocket chat relay server for smart list
// Run: node server.js
// Clients connect via: ws://<your-lan-ip>:9000

const WebSocket = require('ws');

const PORT = 9000;
const wss = new WebSocket.Server({ port: PORT, host: '0.0.0.0' });

console.log(`✅ Chat server running on ws://0.0.0.0:${PORT}`);
console.log('   Find your LAN IP (e.g. 192.168.1.5) and use ws://192.168.1.5:9000 in the app.');

// Keep track of connected clients (optional, for logging)
let clientCount = 0;

wss.on('connection', (ws, req) => {
    clientCount++;
    const ip = req.socket.remoteAddress;
    console.log(`➕ Client connected from ${ip} (total: ${clientCount})`);

    ws.on('message', (raw) => {
        let data;
        try {
            data = JSON.parse(raw.toString());
        } catch (e) {
            return; // ignore malformed messages
        }

        if (!data || !data.type) return;

        if (data.type === 'join') {
            console.log(`👤 ${data.name || data.user || 'unknown'} joined from ${ip}`);
            // optional: send back a welcome
            ws.send(JSON.stringify({
                type: 'system',
                text: `Welcome, ${data.name || 'user'}!`
            }));
            return;
        }

        if (data.type === 'chat' && data.msg) {
            const msg = data.msg;
            // Basic validation
            if (typeof msg.text !== 'string' || msg.text.length > 500) return;
            if (!msg.sender || !msg.id) return;

            console.log(`💬 ${msg.senderName || msg.sender}: ${msg.text}`);

            // Broadcast to everyone EXCEPT the sender
            const payload = JSON.stringify({ type: 'chat', msg });
            wss.clients.forEach(client => {
                if (client !== ws && client.readyState === WebSocket.OPEN) {
                    client.send(payload);
                }
            });
            return;
        }
    });

    ws.on('close', () => {
        clientCount--;
        console.log(`➖ Client disconnected (total: ${clientCount})`);
    });

    ws.on('error', (err) => {
        console.error('WebSocket error:', err.message);
    });
});