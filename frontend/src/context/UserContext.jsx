import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';
import { connectSocket, disconnectSocket } from '../utils/socket';

const UserContext = createContext();

export const UserProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Re-hydrate session on mount
    useEffect(() => {
        const initAuth = async () => {
            const token = localStorage.getItem('token');
            if (token) {
                try {
                    const res = await api.get('/api/auth/me');
                    if (res.data.success) {
                        setUser(res.data.user);
                        connectSocket(); // Auth attached in token via localstorage inside connectSocket()
                    } else {
                        localStorage.removeItem('token');
                    }
                } catch (err) {
                    console.error("Auth check failed:", err.message);
                    localStorage.removeItem('token');
                }
            }
            setLoading(false);
        };
        initAuth();
    }, []);

    const login = async (email, password) => {
        const res = await api.post('/api/auth/login', { email, password });
        if (res.data.success) {
            localStorage.setItem('token', res.data.token);
            setUser(res.data.user);
            connectSocket();
            return res.data.user;
        }
        throw new Error(res.data.message || "Failed to login");
    };

    const register = async (username, email, password) => {
        const res = await api.post('/api/auth/register', { username, email, password });
        if (res.data.success) {
            localStorage.setItem('token', res.data.token);
            setUser(res.data.user);
            connectSocket();
            return res.data.user;
        }
        throw new Error(res.data.message || "Failed to register");
    };

    const loginAsGuest = async (username) => {
        const res = await api.post('/api/auth/guest', { username });
        if (res.data.success) {
            localStorage.setItem('token', res.data.token);
            setUser(res.data.user);
            connectSocket();
            return res.data.user;
        }
        throw new Error(res.data.message || "Failed to login as guest");
    };

    const logout = () => {
        localStorage.removeItem('token');
        setUser(null);
        disconnectSocket();
    };

    return (
        <UserContext.Provider value={{ user, loading, login, register, loginAsGuest, logout }}>
            {children}
        </UserContext.Provider>
    );
};

export const useUser = () => useContext(UserContext);
