import { io } from 'socket.io-client';

const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

const socket = io(socketUrl, {
    autoConnect: false, // Wait until user is ready to connect, e.g., on joining a room
    withCredentials: true,
});

export default socket;
