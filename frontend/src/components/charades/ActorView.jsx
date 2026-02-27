import React from 'react';
import GestureRules from './GestureRules';

const ActorView = ({ movieName, timerDuration }) => {
    return (
        <div className="flex flex-col gap-6 w-full h-full max-w-4xl mx-auto">

            {/* Target Movie Display */}
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 border-2 border-indigo-500 rounded-2xl p-8 text-center shadow-[0_10px_40px_rgba(79,70,229,0.2)] relative overflow-hidden">

                {/* Decorative corner accents */}
                <div className="absolute top-0 left-0 w-16 h-16 border-t-4 border-l-4 border-indigo-500/50 rounded-tl-xl m-2"></div>
                <div className="absolute bottom-0 right-0 w-16 h-16 border-b-4 border-r-4 border-indigo-500/50 rounded-br-xl m-2"></div>

                <p className="text-sm font-black text-indigo-400 uppercase tracking-[0.3em] mb-4 bg-indigo-900/30 inline-block px-4 py-1 rounded-full border border-indigo-500/30 shadow-inner">
                    ACT THIS OUT ON CAMERA
                </p>

                <div className="bg-black/40 rounded-xl p-8 border border-gray-700 backdrop-blur-sm mx-auto shadow-inner">
                    <h2 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-indigo-200 to-white uppercase tracking-wider drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)] leading-tight">
                        {movieName || "WAITING..."}
                    </h2>
                </div>

                <p className="mt-6 text-gray-400 italic">
                    Other players are guessing your movie right now.
                </p>
            </div>

            {/* Acting Instructions / Do's & Don'ts */}
            <div className="w-full">
                <GestureRules movieTitle={movieName} />
            </div>

        </div>
    );
};

export default ActorView;
