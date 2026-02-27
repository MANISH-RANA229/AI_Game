import React from 'react';
import DrawingCanvas from './DrawingCanvas';
import GuessingInput from './GuessingInput';

const GuesserView = ({ roomId, socket, wordDisplay, isGuessingDisabled, onGuessSubmit, previousGuesses }) => {
    return (
        <div className="flex flex-col lg:flex-row gap-6 w-full h-full max-w-6xl mx-auto">

            {/* Left Column: Canvas & Word */}
            <div className="flex-1 flex flex-col gap-4 min-w-0">

                {/* Word Blanks Display Area */}
                <div className="bg-gray-800 border-2 border-green-500 rounded-xl p-4 text-center shadow-lg relative overflow-hidden transition-all">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-400 to-blue-500"></div>
                    <p className="text-sm font-semibold text-green-400 uppercase tracking-widest mb-2">Guess the Word</p>
                    <div className="flex justify-center flex-wrap gap-2 text-3xl font-mono font-bold text-white tracking-[0.5em]">
                        {wordDisplay ? wordDisplay : "_ _ _ _ _"}
                    </div>
                </div>

                {/* Canvas Display (Read-Only) */}
                <div className="flex-1 bg-gray-900 rounded-xl p-4 shadow-2xl border border-gray-800 flex items-center justify-center min-h-[400px]">
                    <DrawingCanvas
                        isDrawingAllowed={false}
                        drawingColor="#000000"
                        brushSize={5}
                        tool="pen"
                        socket={socket}
                        roomId={roomId}
                    />
                </div>
            </div>

            {/* Right Column: Chat/Guess Input */}
            <div className="w-full lg:w-96 flex flex-col h-[500px] lg:h-auto shrink-0">
                <GuessingInput
                    onGuessSubmit={onGuessSubmit}
                    disabled={isGuessingDisabled}
                    previousGuesses={previousGuesses}
                />
            </div>

        </div>
    );
};

export default GuesserView;
