import React, { useState, useEffect } from 'react';

const MovieSelectionModal = ({ movies, onMovieSelect, timeRemaining, isOpen }) => {
    const [timeLeft, setTimeLeft] = useState(timeRemaining || 10);

    useEffect(() => {
        if (!isOpen || timeLeft <= 0) return;
        const timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
        return () => clearInterval(timer);
    }, [isOpen, timeLeft]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4 backdrop-blur-md">
            <div className="bg-gray-800 border-2 border-indigo-500 rounded-2xl p-8 max-w-2xl w-full text-center shadow-[0_0_50px_rgba(79,70,229,0.3)] animate-fade-in-up">

                <div className="flex justify-center mb-6 text-6xl">
                    🎬
                </div>

                <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 mb-2 uppercase tracking-widest">
                    Choose a Movie!
                </h2>
                <p className="text-gray-300 text-lg mb-8 font-medium">You are the actor for this round.</p>

                <div className="flex justify-center items-center gap-4 mb-8">
                    <div className={`w-20 h-20 rounded-full border-4 flex items-center justify-center text-3xl font-black text-white shadow-lg transition-colors duration-300 ${timeLeft <= 3 ? 'border-red-500 bg-red-500/20 text-red-400 animate-pulse' : 'border-indigo-500 bg-indigo-900/40 text-indigo-300'
                        }`}>
                        {timeLeft}
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                    {movies.map((movie, index) => (
                        <button
                            key={index}
                            onClick={() => onMovieSelect(index)}
                            className="group relative w-full py-5 text-2xl font-bold text-white bg-gray-700 border border-gray-600 rounded-xl hover:bg-indigo-600 hover:border-indigo-400 transition-all hover:-translate-y-1 overflow-hidden"
                        >
                            <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                            <span className="relative z-10 drop-shadow-md">{movie.toUpperCase()}</span>
                        </button>
                    ))}
                </div>

            </div>
        </div>
    );
};

export default MovieSelectionModal;
