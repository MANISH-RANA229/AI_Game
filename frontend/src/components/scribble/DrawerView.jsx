import React, { useState } from 'react';
import DrawingCanvas from './DrawingCanvas';
import DrawingToolbar from './DrawingToolbar';

const DrawerView = ({ roomId, socket, word, drawingTime }) => {
    const [color, setColor] = useState('#000000');
    const [brushSize, setBrushSize] = useState(5);
    const [tool, setTool] = useState('pen');

    const handleClear = () => {
        if (socket && roomId) {
            socket.emit('canvas-clear', { roomId });
        }
    };

    return (
        <div className="flex flex-col gap-4 w-full h-full max-w-4xl mx-auto">
            {/* Word Display Area */}
            <div className="bg-gray-800 border-2 border-blue-500 rounded-xl p-4 text-center shadow-lg relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>
                <p className="text-sm font-semibold text-blue-400 uppercase tracking-widest mb-1">Draw This</p>
                <h2 className="text-4xl font-extrabold text-white tracking-widest drop-shadow-md">
                    {word || "WAITING..."}
                </h2>
            </div>

            {/* Main Drawing Area */}
            <div className="flex-1 min-h-[500px] flex flex-col bg-gray-900 rounded-xl p-4 gap-4 shadow-2xl border border-gray-800">

                <DrawingCanvas
                    isDrawingAllowed={true}
                    drawingColor={color}
                    brushSize={brushSize}
                    tool={tool}
                    socket={socket}
                    roomId={roomId}
                />

                <DrawingToolbar
                    color={color}
                    onColorChange={setColor}
                    brushSize={brushSize}
                    onBrushSizeChange={setBrushSize}
                    tool={tool}
                    onToolChange={setTool}
                    onClear={handleClear}
                    disabled={false}
                />
            </div>
        </div>
    );
};

export default DrawerView;
