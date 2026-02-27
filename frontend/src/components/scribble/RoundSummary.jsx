import React from 'react';

const RoundSummary = ({ roundResults, onContinue, isHost, isLastRound }) => {
    if (!roundResults) return null;

    const { answer, scores, reason } = roundResults;

    // Convert scores object to sorted array safely
    const sortedScores = scores
        ? Object.entries(scores)
            .sort(([, a], [, b]) => b - a)
            .map(([userId, points], index) => ({ rank: index + 1, userId, points, username: `Player ${userId.slice(-4)}` })) // Fallback username
        : [];

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-md">
            <div className="bg-gray-800 border-2 border-purple-500 rounded-xl p-8 max-w-2xl w-full text-center shadow-2xl animate-fade-in">

                <h2 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 mb-2">
                    Round Over!
                </h2>

                <p className="text-xl text-gray-300 mb-6">
                    The word was: <span className="font-bold text-white text-3xl uppercase tracking-widest block mt-2 bg-gray-900 py-3 rounded-lg border border-gray-700">{answer}</span>
                </p>

                <p className="text-sm text-yellow-500 mb-8 italic">
                    {reason === 'time-up' ? "Time ran out!" : "Everyone guessed correctly!"}
                </p>

                <div className="bg-gray-900 rounded-lg p-4 mb-8">
                    <h3 className="text-lg font-bold text-gray-400 uppercase tracking-wider mb-4 border-b border-gray-800 pb-2">Round Scores</h3>

                    <div className="space-y-3">
                        {sortedScores.slice(0, 5).map((player, idx) => (
                            <div key={player.userId} className={`flex justify-between items-center p-3 rounded-md ${idx === 0 ? 'bg-yellow-500/20 border border-yellow-500/50' : 'bg-gray-800'}`}>
                                <div className="flex items-center gap-3">
                                    <span className={`font-bold w-6 text-left ${idx === 0 ? 'text-yellow-400' : idx === 1 ? 'text-gray-300' : idx === 2 ? 'text-orange-400' : 'text-gray-500'}`}>
                                        #{player.rank}
                                    </span>
                                    <span className="text-white font-medium">{player.username}</span>
                                </div>
                                <span className="text-green-400 font-bold">+{player.points} pts</span>
                            </div>
                        ))}
                    </div>
                </div>

                {isHost && !isLastRound && (
                    <button
                        onClick={onContinue}
                        className="w-full py-4 text-xl font-bold text-white bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg hover:opacity-90 transition-opacity shadow-lg shadow-purple-500/30"
                    >
                        Start Next Round
                    </button>
                )}

                {!isHost && !isLastRound && (
                    <p className="text-gray-400 animate-pulse">Waiting for host to start the next round...</p>
                )}

                {isLastRound && (
                    <p className="text-green-400 font-bold text-xl animate-bounce">Game Ended! Calculating final results...</p>
                )}

            </div>
        </div>
    );
};

export default RoundSummary;
