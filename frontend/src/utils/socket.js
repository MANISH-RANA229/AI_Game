import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

let socket = null;

export const connectSocket = () => {
    const token = localStorage.getItem('token');

    if (!socket) {
        socket = io(SOCKET_URL, {
            auth: { token },
            transports: ['websocket', 'polling']
        });

        socket.on('connect_error', (err) => {
            console.error('[Socket] Connection Error:', err.message);
        });
    } else {
        // If reconncting with a new token
        socket.auth = { token };
        socket.connect();
    }
    return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
};

export default getSocket;
