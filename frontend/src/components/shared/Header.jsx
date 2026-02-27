import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useUser } from '../../context/UserContext';
import socket from '../../utils/socket';

const Header = () => {
    const { user, logout } = useUser();
    const navigate = useNavigate();
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const handleLogout = () => {
        logout();
        if (socket) socket.disconnect();
        navigate('/');
    };

    return (
        <header className="fixed top-0 w-full z-50 bg-gray-950/80 backdrop-blur-md border-b border-gray-800 shadow-sm transition-all h-20 flex items-center">
            <div className="max-w-7xl mx-auto w-full px-6 flex justify-between items-center">

                {/* Logo */}
                <Link to="/" className="text-2xl font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 drop-shadow-sm hover:scale-105 transition-transform flex items-center gap-3">
                    <span className="text-3xl">🎮</span>
                    <span className="hidden sm:inline">Gaming Paradise</span>
                </Link>

                {/* Desktop Nav */}
                <nav className="hidden md:flex items-center gap-8 text-sm font-bold uppercase tracking-wider text-gray-400">
                    <Link to="/scribble/lobby" className="hover:text-blue-400 transition-colors">Scribble</Link>
                    <Link to="/charades/lobby" className="hover:text-pink-400 transition-colors">Charades</Link>
                    <Link to="/leaderboard" className="hover:text-amber-400 transition-colors flex items-center gap-2">
                        <span>🏆</span> Leaderboard
                    </Link>
                </nav>

                {/* User Actions */}
                <div className="hidden md:flex flex-col items-end">
                    {user ? (
                        <div className="flex items-center gap-4">
                            <span className="text-gray-300 font-bold bg-gray-900 border border-gray-700 px-4 py-2 rounded-full shadow-inner flex items-center gap-2">
                                <span className="text-indigo-400">👤</span>
                                {user.username}
                                <span className="text-xs text-yellow-500 ml-2">({user.totalPoints} pts)</span>
                            </span>
                            <button
                                onClick={handleLogout}
                                className="text-xs uppercase tracking-widest font-bold text-red-400 hover:text-red-300 transition-colors"
                            >
                                Logout
                            </button>
                        </div>
                    ) : (
                        <span className="text-gray-500 text-xs uppercase tracking-widest font-bold">Please log in to play</span>
                    )}
                </div>

                {/* Mobile menu button */}
                <button
                    className="md:hidden text-white p-2"
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                >
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7"></path>
                    </svg>
                </button>

            </div>

            {/* Mobile Menu */}
            {isMenuOpen && (
                <div className="md:hidden absolute top-20 left-0 w-full bg-gray-950 border-b border-gray-800 shadow-2xl p-6 flex flex-col gap-6">
                    <Link to="/scribble/lobby" onClick={() => setIsMenuOpen(false)} className="text-gray-300 font-bold uppercase tracking-widest text-lg">🎨 Scribble</Link>
                    <Link to="/charades/lobby" onClick={() => setIsMenuOpen(false)} className="text-gray-300 font-bold uppercase tracking-widest text-lg">🎭 Charades</Link>
                    <Link to="/leaderboard" onClick={() => setIsMenuOpen(false)} className="text-gray-300 font-bold uppercase tracking-widest text-lg">🏆 Leaderboard</Link>

                    <div className="border-t border-gray-800 pt-6">
                        {user ? (
                            <div className="flex justify-between items-center">
                                <span className="text-indigo-400 font-bold">{user.username} ({user.totalPoints} pts)</span>
                                <button onClick={handleLogout} className="text-red-400 font-bold">LOGOUT</button>
                            </div>
                        ) : (
                            <span className="text-gray-500">Not logged in</span>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
};

export default Header;
