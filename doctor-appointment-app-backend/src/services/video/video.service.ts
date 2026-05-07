import { Server, Socket } from 'socket.io';

type ChatMessage = {
  id: number;
  roomId: string;
  userId: string;
  userName: string;
  text: string;
  timestamp: number;
};

const messages: ChatMessage[] = [];

export const rooms = new Map<string, Set<string>>();
export const socketRoom = new Map<string, string>();
export const socketUser = new Map<string, string>();
const roomStartTime = new Map<string | number, number>();

class VideoService {
  getRoomMessages(roomId: string): ChatMessage[] {
    return messages.filter((m) => m.roomId === roomId);
  }

  saveMessage(message: ChatMessage): ChatMessage {
    messages.push(message);
    return message;
  }

  computeRoomStartTime(booking: any) {
    const bookingStart = new Date(booking.startTime).getTime();
    const now = Date.now();

    console.log(bookingStart, 'Booking Start');
    console.log(now, 'today');

    // If booking already started, align to booking start
    return Math.max(bookingStart, now);
  }

  joinRoom(io: Server, socket: Socket, payload: any) {
    const { roomId, userId, userName, booking } = payload;

    if (!roomId || !userId || !booking) return;

    if (!rooms.has(roomId)) {
      rooms.set(roomId, new Set());
    }

    const room = rooms.get(roomId)!;

    if (room.size >= 2) {
      socket.emit('chat:room-full');
      return;
    }

    if (!roomStartTime.has(roomId)) {
      const startTime = this.computeRoomStartTime(booking);
      console.log(startTime);
      roomStartTime.set(roomId, startTime);
    }

    room.add(socket.id);
    socket.join(roomId);

    socketRoom.set(socket.id, roomId);
    socketUser.set(socket.id, userId);

    socket.emit('chat:history', this.getRoomMessages(roomId));

    socket.emit('chat:room-start', {
      startTime: roomStartTime.get(roomId),
    });

    io.to(roomId).emit('chat:user-joined', { userName });
  }

  sendMessage(io: Server, socket: Socket, payload: any) {
    const { roomId, text, userId, userName } = payload;

    if (!roomId || !text) return;

    const message = {
      id: Date.now(),
      roomId,
      userId,
      userName,
      text,
      timestamp: Date.now(),
    };

    this.saveMessage(message);

    io.to(roomId).emit('chat:message', message);
  }

  typing(socket: Socket, payload: any) {
    const { roomId, userName } = payload;
    if (!roomId) return;

    socket.to(roomId).emit('chat:typing', { userName });
  }

  stopTyping(socket: Socket, payload: any) {
    const { roomId } = payload;
    if (!roomId) return;

    socket.to(roomId).emit('chat:stop-typing');
  }

  disconnect(io: Server, socket: Socket) {
    const roomId = socketRoom.get(socket.id);
    const username = socketUser.get(socket.id);

    if (roomId && rooms.has(roomId)) {
      const room = rooms.get(roomId)!;
      room.delete(socket.id);

      socket.to(roomId).emit('chat:user-left', { username });

      if (room.size === 0) {
        rooms.delete(roomId);
      }
    }

    socketRoom.delete(socket.id);
    socketUser.delete(socket.id);
  }
}

export default new VideoService();
