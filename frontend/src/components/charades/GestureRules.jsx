import React, { useState } from 'react';

const GestureRules = ({ movieTitle }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    return (
        <div className="bg-gray-800 rounded-xl border border-gray-700 shadow-md overflow-hidden transition-all duration-300">

            {/* Header / Toggle */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full flex items-center justify-between p-4 bg-gray-750 hover:bg-gray-700 transition-colors"
            >
                <div className="flex items-center gap-3">
                    <span className="text-2xl">🎭</span>
                    <h3 className="text-xl font-bold text-white uppercase tracking-wider">Acting Rules & Hints</h3>
                </div>
                <span className={`text-gray-400 transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}>▼</span>
            </button>

            {/* Content */}
            {isExpanded && (
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-gray-700 bg-gray-900/50">

                    {/* DO's */}
                    <div className="bg-green-900/20 border border-green-500/30 rounded-lg p-4">
                        <h4 className="text-green-400 font-bold mb-3 flex items-center gap-2">
                            <span className="bg-green-500/20 px-2 py-1 rounded text-sm">✓ DO's</span>
                        </h4>
                        <ul className="space-y-2 text-sm text-gray-300 ml-1">
                            <li className="flex items-start gap-2"><span>👉</span> Use gestures and body language</li>
                            <li className="flex items-start gap-2"><span>😲</span> Use exaggerated facial expressions</li>
                            <li className="flex items-start gap-2"><span>🔢</span> Indicate the number of words on fingers</li>
                            <li className="flex items-start gap-2"><span>🎬</span> Try to act out the movie's main genre or plot</li>
                            <li className="flex items-start gap-2"><span>⏱️</span> Break it down word by word if needed</li>
                        </ul>
                    </div>

                    {/* DON'Ts */}
                    <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-4">
                        <h4 className="text-red-400 font-bold mb-3 flex items-center gap-2">
                            <span className="bg-red-500/20 px-2 py-1 rounded text-sm">✗ DON'Ts</span>
                        </h4>
                        <ul className="space-y-2 text-sm text-gray-300 ml-1">
                            <li className="flex items-start gap-2"><span>🤫</span> Absolutely NO speaking or sound effects</li>
                            <li className="flex items-start gap-2"><span>🤐</span> Do not mouth the words to the camera</li>
                            <li className="flex items-start gap-2"><span>✍️</span> No "writing" letters in the air</li>
                            <li className="flex items-start gap-2"><span>👆</span> Do not use sign language or finger spelling</li>
                            <li className="flex items-start gap-2"><span>🚫</span> Don't point at objects in your room</li>
                        </ul>
                    </div>

                </div>
            )}

            {/* Quick hint for the current movie (always visible) */}
            <div className="px-4 py-3 bg-blue-900/30 border-t border-blue-500/30 text-center text-sm text-blue-300">
                <span className="font-bold">Hint:</span> This movie title has <strong>{movieTitle ? movieTitle.split(' ').length : 0}</strong> word(s).
            </div>

        </div>
    );
};

export default GestureRules;
