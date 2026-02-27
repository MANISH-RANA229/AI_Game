import React, { useState, useEffect } from 'react';

const WordSelectionModal = ({ words, onWordSelect, timeRemaining, isOpen }) => {
    const [timeLeft, setTimeLeft] = useState(timeRemaining || 10);

    // Handled at a higher level ideally, but good to show timer visually
    useEffect(() => {
        if (!isOpen || timeLeft <= 0) return;
        const timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
        return () => clearInterval(timer);
    }, [isOpen, timeLeft]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-gray-800 border-2 border-blue-500 rounded-xl p-8 max-w-lg w-full text-center shadow-2xl transform transition-all animate-bounce-in">

                <h2 className="text-3xl font-extrabold text-white mb-2">Choose a Word!</h2>
                <p className="text-gray-400 mb-8">You are drawing this round.</p>

                <div className="flex justify-center items-center gap-4 mb-8">
                    <div className="w-16 h-16 rounded-full border-4 border-blue-500 flex items-center justify-center text-2xl font-bold text-white bg-gray-900 shadow-[0_0_15px_rgba(59,130,246,0.5)]">
                        {timeLeft}
                    </div>
                </div>

                <div className="flex flex-col gap-4">
                    {words.map((word, index) => (
                        <button
                            key={index}
                            onClick={() => onWordSelect(index)}
                            className="w-full py-4 text-xl font-bold text-white bg-gray-700 border border-gray-600 rounded-lg hover:bg-blue-600 hover:border-blue-400 transition-all hover:-translate-y-1 shadow-md hover:shadow-lg"
                        >
                            {word.toUpperCase()}
                        </button>
                    ))}
                </div>

            </div>
        </div>
    );
};

export default WordSelectionModal;
