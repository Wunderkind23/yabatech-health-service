import { Server, Socket } from 'socket.io';
import { chatService } from '../services';

export default function registerChatSocket(io: Server, socket: Socket) {
  socket.on('chat:join', (payload) => {
    chatService.joinRoom(io, socket, payload);
  });

  socket.on('chat:message', (payload) => {
    console.log(payload, 'This got hit');
    chatService.sendMessage(io, socket, payload);
  });

  socket.on('chat:typing', (payload) => chatService.typing(socket, payload));

  socket.on('chat:stop-typing', (payload) =>
    chatService.stopTyping(socket, payload),
  );

  socket.on('disconnect', () => chatService.disconnect(io, socket));
}
