import React, { useState, useEffect, useRef } from 'react';

const MovieGuessInput = ({ onGuessSubmit, disabled, previousGuesses }) => {
    const [guessText, setGuessText] = useState('');
    const messagesEndRef = useRef(null);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (guessText.trim() && !disabled) {
            onGuessSubmit(guessText.trim());
            setGuessText('');
        }
    };

    // Auto-scroll inside the chat window
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [previousGuesses]);

    return (
        <div className="flex flex-col h-[500px] border border-gray-700 bg-gray-900 rounded-xl overflow-hidden shadow-2xl">

            {/* Header Banner */}
            <div className="bg-gradient-to-r from-indigo-900 to-purple-900 px-4 py-2 border-b border-indigo-700 text-center">
                <p className="text-xs text-indigo-300 uppercase tracking-widest font-bold">
                    Be precise with the movie name!
                </p>
            </div>

            {/* Message History */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3">
                {previousGuesses.map((g, idx) => (
                    <div
                        key={idx}
                        className={`px-4 py-3 rounded-xl text-sm break-words shadow-sm transition-all ${g.isCorrect
                                ? 'bg-gradient-to-r from-green-900/50 to-emerald-900/50 text-green-300 border border-green-500/40 font-semibold transform scale-[1.02]'
                                : g.isSystem
                                    ? 'text-purple-400 italic text-center text-xs'
                                    : 'bg-gray-800 text-gray-300'
                            }`}
                    >
                        {!g.isSystem && <span className="font-bold mr-2 text-indigo-400">{g.username}:</span>}
                        <span className={g.isCorrect ? "text-lg drop-shadow-md" : ""}>
                            {g.guess || g.message}
                        </span>

                        {/* Show point notification if correct */}
                        {g.isCorrect && g.pointsRank && (
                            <span className="float-right bg-green-500 text-white text-xs px-2 py-1 rounded-full animate-bounce">
                                {g.pointsRank}
                            </span>
                        )}
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            <form onSubmit={handleSubmit} className="p-4 bg-gray-850 border-t border-gray-700 flex flex-col gap-3">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={guessText}
                        onChange={(e) => setGuessText(e.target.value)}
                        placeholder={disabled ? "Waiting for round to start..." : "Guess the movie title..."}
                        disabled={disabled}
                        className="flex-1 bg-gray-800 text-white px-5 py-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 text-lg shadow-inner border border-gray-700 placeholder-gray-500"
                        maxLength={100}
                        autoComplete="off"
                        autoCorrect="off"
                    />
                    <button
                        type="submit"
                        disabled={disabled || !guessText.trim()}
                        className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-700 text-white px-8 py-4 rounded-lg font-bold text-lg transition-all shadow-[0_0_15px_rgba(79,70,229,0.3)] disabled:shadow-none uppercase tracking-wide"
                    >
                        Guess
                    </button>
                </div>

                {/* Helper text for points */}
                <div className="flex justify-between text-[10px] text-gray-500 px-1 uppercase tracking-wider font-bold">
                    <span>1st: 100 pt</span>
                    <span>2nd: 75 pt</span>
                    <span>3rd: 50 pt</span>
                    <span>Rest: 25 pt</span>
                </div>
            </form>

        </div>
    );
};

export default MovieGuessInput;
