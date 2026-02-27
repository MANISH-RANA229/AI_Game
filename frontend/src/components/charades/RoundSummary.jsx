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
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4 backdrop-blur-xl">
            <div className="bg-gray-800 border-2 border-indigo-500 rounded-2xl p-8 max-w-3xl w-full text-center shadow-[0_0_50px_rgba(79,70,229,0.4)] animate-fade-in">

                <div className="flex justify-center mb-4 text-5xl animate-bounce">
                    🏆
                </div>

                <h2 className="text-4xl font-black text-white mb-2 uppercase tracking-widest drop-shadow-lg">
                    Round Ended!
                </h2>

                <div className="my-8">
                    <p className="text-xl text-gray-400 mb-2 uppercase tracking-widest font-bold">The movie was:</p>
                    <div className="bg-gray-900 border border-indigo-500/50 py-6 px-4 rounded-xl shadow-inner">
                        <span className="font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-purple-300 to-pink-300 text-4xl md:text-5xl uppercase tracking-wider drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
                            {answer}
                        </span>
                    </div>
                </div>

                <p className="text-md text-amber-400 mb-8 font-bold bg-amber-900/20 inline-block px-4 py-2 rounded-full border border-amber-500/30">
                    {reason === 'time-up' ? "⏰ Time ran out!" : "⭐ Everyone guessed correctly!"}
                </p>

                <div className="bg-gray-900/80 rounded-xl p-6 mb-8 border border-gray-700 shadow-xl">
                    <h3 className="text-lg font-bold text-gray-400 uppercase tracking-widest mb-4 border-b border-gray-700 pb-3">Leaderboard Update</h3>

                    <div className="space-y-3">
                        {sortedScores.slice(0, 5).map((player, idx) => (
                            <div key={player.userId} className={`flex justify-between items-center p-4 rounded-lg transition-transform hover:scale-[1.02] ${idx === 0
                                    ? 'bg-gradient-to-r from-yellow-600/30 to-yellow-900/30 border border-yellow-500/50 shadow-md'
                                    : idx === 1
                                        ? 'bg-gradient-to-r from-gray-400/20 to-gray-600/20 border border-gray-400/30'
                                        : idx === 2
                                            ? 'bg-gradient-to-r from-orange-700/30 to-orange-900/30 border border-orange-500/30'
                                            : 'bg-gray-800 border border-gray-700'
                                }`}>
                                <div className="flex items-center gap-4">
                                    <span className={`font-black text-2xl w-8 text-left drop-shadow-md ${idx === 0 ? 'text-yellow-400' : idx === 1 ? 'text-gray-300' : idx === 2 ? 'text-orange-400' : 'text-gray-500'
                                        }`}>
                                        #{player.rank}
                                    </span>
                                    <span className="text-white font-bold text-lg">{player.username}</span>
                                </div>
                                <div className="bg-gray-900 px-3 py-1 rounded-md border border-gray-700">
                                    <span className="text-green-400 font-black">{player.points} <span className="text-sm font-medium text-gray-500">pts</span></span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {isHost && !isLastRound && (
                    <button
                        onClick={onContinue}
                        className="w-full py-5 text-2xl font-black text-white bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl hover:from-indigo-500 hover:to-purple-500 transition-all shadow-[0_0_20px_rgba(99,102,241,0.5)] hover:scale-[1.02] active:scale-95 uppercase tracking-widest"
                    >
                        Start Next Round ▶
                    </button>
                )}

                {!isHost && !isLastRound && (
                    <div className="p-4 bg-indigo-900/30 rounded-lg border border-indigo-500/30">
                        <p className="text-indigo-300 font-bold text-lg flex items-center justify-center gap-3">
                            <span className="animate-spin text-2xl">⏳</span>
                            Waiting for host to start the next round...
                        </p>
                    </div>
                )}

                {isLastRound && (
                    <div className="p-6 bg-gradient-to-r from-green-900/50 to-emerald-900/50 rounded-xl border border-green-500 shadow-[0_0_30px_rgba(16,185,129,0.3)]">
                        <p className="text-green-400 font-black text-2xl uppercase tracking-widest animate-pulse drop-shadow-md">
                            Game Over! Preparing Final Results...
                        </p>
                    </div>
                )}

            </div>
        </div>
    );
};

export default RoundSummary;
