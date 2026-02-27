import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import api from '../utils/api';

const HomePage = () => {
    const { user, login } = useUser();
    const [topPlayers, setTopPlayers] = useState([]);
    const [loadingTopPlayers, setLoadingTopPlayers] = useState(true);

    // Simple username/email prompt if not logged in
    const [usernameInput, setUsernameInput] = useState('');
    const [emailInput, setEmailInput] = useState('');

    useEffect(() => {
        // Fetch top 5 players
        api.get('/api/leaderboard?limit=5')
            .then(res => {
                if (res.data.success) {
                    setTopPlayers(res.data.leaderboard);
                }
            })
            .catch(err => console.error("Failed to fetch leaderboard:", err))
            .finally(() => setLoadingTopPlayers(false));
    }, []);

    const handleLogin = async (e) => {
        e.preventDefault();
        if (!usernameInput || !emailInput) return;
        try {
            await login(usernameInput, emailInput);
        } catch (err) {
            console.error("Login failed", err);
            alert("Failed to login");
        }
    };

    return (
        <div className="min-h-screen bg-gray-950 text-white font-sans flex flex-col pt-16">

            {/* Hero Section */}
            <section className="text-center py-20 px-4 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-gray-900 border-b border-indigo-900/50 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-transparent to-gray-950"></div>

                <div className="relative z-10 max-w-4xl mx-auto">
                    <h1 className="text-6xl md:text-8xl font-black mb-6 bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-500 to-pink-500 drop-shadow-[0_2px_10px_rgba(255,255,255,0.1)] uppercase tracking-wider">
                        Gaming Paradise
                    </h1>
                    <p className="text-2xl md:text-4xl font-bold text-gray-300 mb-4 animate-fade-in-up">
                        Draw, Act, Guess & Win!
                    </p>
                    <p className="text-lg text-indigo-400 font-medium tracking-widest uppercase">
                        Real-time multiplayer games
                    </p>
                </div>
            </section>

            {/* Account / Login Prompt */}
            {!user && (
                <section className="max-w-md mx-auto my-12 p-8 bg-gray-900 rounded-2xl border border-gray-800 shadow-2xl">
                    <h2 className="text-2xl font-bold mb-6 text-center text-white">Choose Your Player</h2>
                    <form onSubmit={handleLogin} className="flex flex-col gap-4">
                        <input
                            type="text"
                            placeholder="Username"
                            value={usernameInput}
                            onChange={e => setUsernameInput(e.target.value)}
                            className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                            required
                        />
                        <input
                            type="email"
                            placeholder="Email address"
                            value={emailInput}
                            onChange={e => setEmailInput(e.target.value)}
                            className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                            required
                        />
                        <button
                            type="submit"
                            className="mt-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 font-bold py-3 rounded-lg shadow-lg hover:shadow-indigo-500/30 transition-all uppercase tracking-wider"
                        >
                            Start Playing
                        </button>
                    </form>
                </section>
            )}

            {/* Game Selection */}
            <section className={`py-16 px-4 max-w-6xl mx-auto w-full transition-opacity duration-500 ${!user ? 'opacity-50 pointer-events-none filter grayscale' : 'opacity-100'}`}>
                <h2 className="text-3xl font-bold text-center mb-12 uppercase tracking-widest text-gray-400">Choose a Game</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                    {/* Scribble Card */}
                    <div className="group relative bg-gray-900 rounded-3xl overflow-hidden border border-gray-800 hover:border-blue-500 transition-all duration-300 hover:shadow-[0_0_40px_rgba(59,130,246,0.2)] hover:-translate-y-2">
                        <div className="h-48 bg-gradient-to-br from-blue-900 to-indigo-900 flex items-center justify-center relative overflow-hidden">
                            <span className="text-8xl drop-shadow-2xl group-hover:scale-110 transition-transform duration-500">🎨</span>
                            {/* Decorative overlay */}
                            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSIjZmZmIiBmaWxsLW9wYWNpdHk9IjAuMDUiLz4KPC9zdmc+')] mix-blend-overlay"></div>
                        </div>
                        <div className="p-8 text-center flex flex-col items-center">
                            <h3 className="text-3xl font-black text-white mb-3 uppercase tracking-wider group-hover:text-blue-400 transition-colors">Scribble</h3>
                            <p className="text-gray-400 mb-8 font-medium">Draw masterpieces while others guess your words.</p>

                            <Link
                                to="/scribble/lobby"
                                className="w-full inline-block bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl shadow-lg hover:shadow-blue-500/50 transition-all uppercase tracking-widest"
                            >
                                Play Now
                            </Link>
                        </div>
                    </div>

                    {/* Charades Card */}
                    <div className="group relative bg-gray-900 rounded-3xl overflow-hidden border border-gray-800 hover:border-pink-500 transition-all duration-300 hover:shadow-[0_0_40px_rgba(236,72,153,0.2)] hover:-translate-y-2">
                        <div className="h-48 bg-gradient-to-br from-pink-900 to-purple-900 flex items-center justify-center relative overflow-hidden">
                            <span className="text-8xl drop-shadow-2xl group-hover:scale-110 transition-transform duration-500">🎭</span>
                            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSIjZmZmIiBmaWxsLW9wYWNpdHk9IjAuMDUiLz4KPC9zdmc+')] mix-blend-overlay"></div>
                        </div>
                        <div className="p-8 text-center flex flex-col items-center">
                            <h3 className="text-3xl font-black text-white mb-3 uppercase tracking-wider group-hover:text-pink-400 transition-colors">Dumb Charades</h3>
                            <p className="text-gray-400 mb-8 font-medium">Act out your favorite movies on camera for points.</p>

                            <Link
                                to="/charades/lobby"
                                className="w-full inline-block bg-pink-600 hover:bg-pink-500 text-white font-bold py-4 rounded-xl shadow-lg hover:shadow-pink-500/50 transition-all uppercase tracking-widest"
                            >
                                Play Now
                            </Link>
                        </div>
                    </div>

                </div>
            </section>

            {/* Featured / Leaderboard Section */}
            <section className="bg-gray-900 py-20 px-4 border-y border-gray-800">
                <div className="max-w-4xl mx-auto">
                    <div className="flex justify-between items-end mb-8">
                        <h2 className="text-3xl font-black text-white uppercase tracking-widest flex items-center gap-3">
                            <span className="text-4xl">👑</span> Top Players
                        </h2>
                        <Link to="/leaderboard" className="text-indigo-400 hover:text-indigo-300 font-bold uppercase text-sm tracking-wider">
                            View Full Leaderboard &rarr;
                        </Link>
                    </div>

                    <div className="bg-gray-950 rounded-2xl border border-gray-800 shadow-xl overflow-hidden">
                        {loadingTopPlayers ? (
                            <div className="py-12 text-center text-gray-500 font-bold animate-pulse">Loading Leaderboard...</div>
                        ) : topPlayers.length === 0 ? (
                            <div className="py-12 text-center text-gray-500 font-bold">No players yet. Be the first!</div>
                        ) : (
                            <div className="divide-y divide-gray-800">
                                {topPlayers.map((player, index) => (
                                    <div key={player.userId} className={`flex items-center justify-between p-6 transition-colors hover:bg-gray-900 ${index === 0 ? 'bg-indigo-900/10' : ''}`}>
                                        <div className="flex items-center gap-6">
                                            <span className={`text-2xl font-black w-8 text-center ${index === 0 ? 'text-yellow-400 drop-shadow-[0_0_10px_rgba(250,204,21,0.5)]' :
                                                    index === 1 ? 'text-gray-300' :
                                                        index === 2 ? 'text-orange-400' : 'text-gray-600'
                                                }`}>
                                                #{index + 1}
                                            </span>
                                            <div>
                                                <p className="text-lg font-bold text-white">{player.username}</p>
                                                <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">{player.totalGamesPlayed} games played</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <span className="block text-xl font-black text-indigo-400">{player.totalPoints}</span>
                                            <span className="text-xs text-gray-500 uppercase tracking-widest">Points</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* Features Outline */}
            <section className="py-24 px-4 max-w-6xl mx-auto w-full">
                <h2 className="text-3xl font-black text-center mb-16 uppercase tracking-widest text-gray-300">Why Play Here?</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">

                    <div className="bg-gray-900 p-8 rounded-2xl border border-gray-800 text-center hover:-translate-y-2 transition-transform">
                        <span className="text-5xl mb-4 block">⚡</span>
                        <h4 className="text-xl font-bold text-white mb-2 uppercase tracking-wide">Real-time</h4>
                        <p className="text-gray-400 text-sm">Powered by WebSockets for instant drawing & guessing.</p>
                    </div>

                    <div className="bg-gray-900 p-8 rounded-2xl border border-gray-800 text-center hover:-translate-y-2 transition-transform">
                        <span className="text-5xl mb-4 block">💯</span>
                        <h4 className="text-xl font-bold text-white mb-2 uppercase tracking-wide">Instant Scoring</h4>
                        <p className="text-gray-400 text-sm">Automated logic calculates points dynamically based on time and rank.</p>
                    </div>

                    <div className="bg-gray-900 p-8 rounded-2xl border border-gray-800 text-center hover:-translate-y-2 transition-transform">
                        <span className="text-5xl mb-4 block">🌍</span>
                        <h4 className="text-xl font-bold text-white mb-2 uppercase tracking-wide">Global Ranks</h4>
                        <p className="text-gray-400 text-sm">Compete monthly and all-time to reach the top of the leaderboard.</p>
                    </div>

                    <div className="bg-gray-900 p-8 rounded-2xl border border-gray-800 text-center hover:-translate-y-2 transition-transform">
                        <span className="text-5xl mb-4 block">💬</span>
                        <h4 className="text-xl font-bold text-white mb-2 uppercase tracking-wide">Live Chat</h4>
                        <p className="text-gray-400 text-sm">Chat, guess, and get instant notifications from your room.</p>
                    </div>

                </div>
            </section>

            {/* Footer */}
            <footer className="bg-black py-12 border-t border-gray-900 mt-auto">
                <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400 tracking-widest uppercase">
                        Gaming Paradise
                    </div>
                    <div className="flex gap-6 text-sm font-bold text-gray-500 uppercase tracking-widest">
                        <Link to="#" className="hover:text-white transition-colors">Rules</Link>
                        <Link to="#" className="hover:text-white transition-colors">About</Link>
                        <Link to="#" className="hover:text-white transition-colors">Contact</Link>
                    </div>
                    <div className="text-xs text-gray-600">
                        &copy; 2026 Gaming Paradise. All rights reserved.
                    </div>
                </div>
            </footer>

        </div>
    );
};

export default HomePage;
