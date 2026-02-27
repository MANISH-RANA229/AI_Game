import React, { useState, useEffect, useRef } from 'react';

const GuessingInput = ({ onGuessSubmit, disabled, previousGuesses }) => {
    const [guessText, setGuessText] = useState('');
    const messagesEndRef = useRef(null);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (guessText.trim() && !disabled) {
            onGuessSubmit(guessText.trim());
            setGuessText('');
        }
    };

    // Auto-scroll to bottom of guesses
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [previousGuesses]);

    return (
        <div className="flex flex-col h-full h-[400px] border-2 border-gray-700 bg-gray-900 rounded-lg overflow-hidden shadow-lg">

            {/* Messages List */}
            <div className="flex-1 p-4 overflow-y-auto space-y-2">
                {previousGuesses.map((g, idx) => (
                    <div
                        key={idx}
                        className={`px-3 py-2 rounded-lg text-sm break-words ${g.isCorrect
                                ? 'bg-green-600/20 text-green-400 border border-green-500/30 font-semibold'
                                : g.isSystem
                                    ? 'text-yellow-400 italic text-center'
                                    : 'bg-gray-800 text-gray-200'
                            }`}
                    >
                        {!g.isSystem && <span className="font-bold mr-2 text-gray-400">{g.username}:</span>}
                        <span>{g.guess || g.message}</span>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <form onSubmit={handleSubmit} className="p-3 bg-gray-800 border-t border-gray-700 flex gap-2">
                <input
                    type="text"
                    value={guessText}
                    onChange={(e) => setGuessText(e.target.value)}
                    placeholder={disabled ? "Waiting..." : "Type your guess here..."}
                    disabled={disabled}
                    className="flex-1 bg-gray-700 text-white px-4 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                    maxLength={50}
                />
                <button
                    type="submit"
                    disabled={disabled || !guessText.trim()}
                    className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white px-6 py-2 rounded-md font-semibold transition-colors"
                >
                    Send
                </button>
            </form>
        </div>
    );
};

export default GuessingInput;
