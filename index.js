// index.js

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server); 

const PORT = process.env.PORT || 3000;

// Serve static files from the 'public' folder
app.use(express.static('public'));

// Root route
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});

// User data map to track name/group by socket ID
const users = {}; 

// ----------------------
// Socket.IO Logic
// ----------------------

io.on('connection', (socket) => {
    
    // Handler for setting user name and group
    socket.on('set_user_info', (data) => {
        const userName = data.name || 'Anonymous';
        const groupName = data.group || 'General';
        
        // Store user info
        users[socket.id] = { name: userName, group: groupName };

        socket.join(groupName); 

        // Announce joining
        io.to(groupName).emit('chat_message', {
            name: 'System',
            message: `${userName} has joined the ${groupName} chat.`,
            isSystem: true
        });
        console.log(`${userName} joined group: ${groupName}`);
    });

    // Handler for receiving a text message
    socket.on('chat_message', (msg) => {
        const userInfo = users[socket.id];
        if (userInfo) {
            io.to(userInfo.group).emit('chat_message', {
                name: userInfo.name,
                message: msg,
                isSystem: false
            });
            console.log(`[${userInfo.group}] ${userInfo.name}: ${msg}`);
        }
    });

    // Handler for receiving a file (binary data)
    socket.on('file_upload', (fileData) => {
        const userInfo = users[socket.id];
        if (userInfo) {
            // Broadcast the file and its details to the group
            io.to(userInfo.group).emit('file_shared', {
                name: userInfo.name,
                fileName: fileData.fileName,
                fileType: fileData.fileType,
                fileBuffer: fileData.fileBuffer, // The actual file data
            });
            console.log(`[${userInfo.group}] ${userInfo.name} shared file: ${fileData.fileName}`);
        }
    });

    // Handler for disconnection
    socket.on('disconnect', () => {
        const userInfo = users[socket.id];
        if (userInfo) {
            delete users[socket.id]; // Remove user from map
            // Announce leaving
            io.to(userInfo.group).emit('chat_message', {
                name: 'System',
                message: `${userInfo.name} has left the ${userInfo.group} chat.`,
                isSystem: true
            });
            console.log(`User disconnected: ${userInfo.name}`);
        }
    });
});

// Start the server
server.listen(PORT, () => {
    console.log(`Chat server running on http://localhost:${PORT}`);
});