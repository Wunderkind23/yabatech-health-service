import { Server } from 'socket.io';

import registerChatSocket from './chat.socket';

export default function registerSockets(io: Server) {
  io.on('connection', (socket) => {
    registerChatSocket(io, socket);
  });
}
