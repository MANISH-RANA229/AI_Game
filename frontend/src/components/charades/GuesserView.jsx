import React from 'react';
import MovieGuessInput from './MovieGuessInput';

const GuesserView = ({ actorName, isGuessingDisabled, onGuessSubmit, previousGuesses }) => {
    return (
        <div className="flex flex-col lg:flex-row gap-6 w-full h-full max-w-6xl mx-auto">

            {/* Left Column: Visual instructions for guesser */}
            <div className="flex-1 flex flex-col gap-6 min-w-0">

                <div className="bg-gray-800 border-2 border-indigo-500 rounded-2xl p-8 text-center shadow-lg relative flex flex-col items-center justify-center h-full min-h-[400px]">
                    <div className="w-32 h-32 bg-indigo-900/40 rounded-full flex items-center justify-center border-4 border-indigo-500/50 mb-6 shadow-[0_0_30px_rgba(79,70,229,0.4)] animate-pulse">
                        <span className="text-6xl text-white">👀</span>
                    </div>

                    <p className="text-indigo-400 font-bold uppercase tracking-widest text-sm mb-2">Watch the Camera</p>
                    <h2 className="text-4xl text-white font-black drop-shadow-md mb-2">
                        <span className="text-emerald-400">{actorName || 'Someone'}</span> is Acting!
                    </h2>
                    <p className="text-gray-400 text-lg">
                        Look at their video feed and guess the movie title.
                    </p>
                </div>

            </div>

            {/* Right Column: Chat/Guess Input */}
            <div className="w-full lg:w-[450px] shrink-0">
                <MovieGuessInput
                    onGuessSubmit={onGuessSubmit}
                    disabled={isGuessingDisabled}
                    previousGuesses={previousGuesses}
                />
            </div>

        </div>
    );
};

export default GuesserView;
