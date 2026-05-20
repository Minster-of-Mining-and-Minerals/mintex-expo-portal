"use strict";

/** Shared Socket.IO instance and online user map (avoids circular imports with app.js). */
let io = null;
const onlineUsers = new Map();

function setSocketIo(socketIo) {
  io = socketIo;
}

function getSocketIo() {
  return io;
}

module.exports = {
  onlineUsers,
  setSocketIo,
  getSocketIo,
};
