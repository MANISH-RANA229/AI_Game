import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';

const LoginPage = () => {
    const { user, login, register, loginAsGuest } = useUser();
    const navigate = useNavigate();

    const [mode, setMode] = useState('login'); // 'login' | 'register' | 'guest'

    const [email, setEmail] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');

    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    // If already logged in, skip page
    if (user) {
        return <Navigate to="/" replace />;
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        setLoading(true);

        try {
            if (mode === 'login') {
                if (!email || !password) throw new Error("Email and password required");
                await login(email, password);
                navigate('/');
            }
            else if (mode === 'register') {
                if (!username || !email || !password) throw new Error("All fields are required");
                if (password.length < 6) throw new Error("Password must be at least 6 characters");
                await register(username, email, password);
                navigate('/');
            }
            else if (mode === 'guest') {
                if (!username) throw new Error("Username is required");
                await loginAsGuest(username);
                navigate('/');
            }
        } catch (err) {
            setErrorMsg(err.response?.data?.message || err.message || "Authentication failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-4">
            {/* Background Decor */}
            <div className="absolute inset-0 z-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20 pointer-events-none"></div>
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600/20 shadow-[0_0_100px_40px_rgba(79,70,229,0.2)] rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-600/20 shadow-[0_0_100px_40px_rgba(236,72,153,0.2)] rounded-full blur-3xl pointer-events-none"></div>

            <div className="relative z-10 w-full max-w-md">

                <div className="text-center mb-8">
                    <h1 className="text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 tracking-widest uppercase pb-2">
                        Gaming Paradise
                    </h1>
                    <p className="text-gray-400 font-bold uppercase tracking-widest text-sm">Auth Portal</p>
                </div>

                <div className="bg-gray-900 border border-gray-800 rounded-3xl p-8 shadow-2xl backdrop-blur-md">

                    <div className="flex gap-2 mb-8 bg-gray-950 p-1 rounded-xl">
                        <button
                            onClick={() => { setMode('login'); setErrorMsg(''); }}
                            className={`flex-1 py-2 rounded-lg font-bold text-sm tracking-wider uppercase transition-all ${mode === 'login' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-300'}`}
                        >
                            Login
                        </button>
                        <button
                            onClick={() => { setMode('register'); setErrorMsg(''); }}
                            className={`flex-1 py-2 rounded-lg font-bold text-sm tracking-wider uppercase transition-all ${mode === 'register' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-300'}`}
                        >
                            Register
                        </button>
                        <button
                            onClick={() => { setMode('guest'); setErrorMsg(''); }}
                            className={`flex-1 py-2 rounded-lg font-bold text-sm tracking-wider uppercase transition-all ${mode === 'guest' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-300'}`}
                        >
                            Guest
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="flex flex-col gap-5">

                        {errorMsg && (
                            <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded-lg text-sm font-bold text-center">
                                {errorMsg}
                            </div>
                        )}

                        {(mode === 'register' || mode === 'guest') && (
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Username</label>
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="w-full bg-gray-950 border border-gray-800 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-gray-600 transition-all"
                                    placeholder="Enter username..."
                                    required
                                />
                            </div>
                        )}

                        {(mode === 'login' || mode === 'register') && (
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Email Address</label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full bg-gray-950 border border-gray-800 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-gray-600 transition-all"
                                    placeholder="player@gaming.com"
                                    required
                                />
                            </div>
                        )}

                        {(mode === 'login' || mode === 'register') && (
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Password</label>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full bg-gray-950 border border-gray-800 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-gray-600 transition-all"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className={`mt-4 w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 rounded-xl shadow-[0_0_20px_rgba(79,70,229,0.3)] transition-all uppercase tracking-widest ${loading ? 'opacity-50 cursor-not-allowed' : 'hover:-translate-y-1'}`}
                        >
                            {loading ? 'Processing...' : (
                                mode === 'login' ? 'Sign In' :
                                    mode === 'register' ? 'Create Account' :
                                        'Play as Guest'
                            )}
                        </button>
                    </form>

                </div>

                {/* Test Credits Injector */}
                <div className="mt-8 text-center text-gray-500 text-sm">
                    <p className="font-bold underline mb-2">Test Credentials available:</p>
                    <div className="flex justify-center gap-4">
                        <button
                            onClick={() => { setEmail('player1@gaming.com'); setPassword('password123'); setMode('login'); }}
                            className="bg-gray-900 border border-gray-800 px-3 py-1 rounded hover:text-white transition-colors"
                        >
                            Load Player 1
                        </button>
                        <button
                            onClick={() => { setEmail('player2@gaming.com'); setPassword('password123'); setMode('login'); }}
                            className="bg-gray-900 border border-gray-800 px-3 py-1 rounded hover:text-white transition-colors"
                        >
                            Load Player 2
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default LoginPage;
