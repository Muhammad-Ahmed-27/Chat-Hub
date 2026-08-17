const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const fs = require("fs");
const path = require("path");

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, { cors: { origin: "*" } });

const activeUsers = new Map();

const logMessage = (data) => {
  const time = new Date().toISOString();
  const log = `[${time}] ${data}\n`;
  fs.appendFileSync("chat.log", log);
};

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);
  socket.on("joinRoom", ({ username, room }) => {
    socket.join(room);
    activeUsers.set(socket.id, { username, room });
    logMessage(`${username} joined room ${room}`);
    io.to(room).emit("message", { user: "System", text: `${username} joined ${room}`, time: new Date().toLocaleTimeString() });
  });
  socket.on("chatMessage", ({ room, message }) => {
    const user = activeUsers.get(socket.id);
    if (user) {
      const msgData = { user: user.username, text: message, time: new Date().toLocaleTimeString() };
      io.to(room).emit("message", msgData);
      logMessage(`[${room}] ${user.username}: ${message}`);
    }
  });
  socket.on("disconnect", () => {
    const user = activeUsers.get(socket.id);
    if (user) {
      logMessage(`${user.username} left ${user.room}`);
      activeUsers.delete(socket.id);
    }
    console.log(`User disconnected: ${socket.id}`);
  });
});

httpServer.listen(3000, () => {
  console.log("Chat Hub chal raha hai http://localhost:3000");
});