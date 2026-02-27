import React from 'react';

const COLORS = [
    '#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff',
    '#ffff00', '#00ffff', '#ff00ff', '#808080', '#8b4513'
];

const DrawingToolbar = ({
    color,
    onColorChange,
    brushSize,
    onBrushSizeChange,
    tool,
    onToolChange,
    onClear,
    disabled
}) => {
    return (
        <div className={`p-4 bg-gray-800 text-white rounded-lg flex flex-wrap gap-6 items-center shadow-lg ${disabled ? 'opacity-50 pointer-events-none' : ''}`}>

            {/* Tools */}
            <div className="flex gap-2">
                <button
                    onClick={() => onToolChange('pen')}
                    className={`p-2 rounded-md transition-colors ${tool === 'pen' ? 'bg-blue-600' : 'bg-gray-700 hover:bg-gray-600'}`}
                    title="Pen"
                >
                    ✏️ Pen
                </button>
                <button
                    onClick={() => onToolChange('eraser')}
                    className={`p-2 rounded-md transition-colors ${tool === 'eraser' ? 'bg-blue-600' : 'bg-gray-700 hover:bg-gray-600'}`}
                    title="Eraser"
                >
                    🧽 Eraser
                </button>
            </div>

            {/* Brush Size */}
            <div className="flex items-center gap-2">
                <label htmlFor="brushSize" className="text-sm font-medium">Size ({brushSize})</label>
                <input
                    id="brushSize"
                    type="range"
                    min="1"
                    max="20"
                    value={brushSize}
                    onChange={(e) => onBrushSizeChange(parseInt(e.target.value))}
                    className="w-24 accent-blue-500"
                />
            </div>

            {/* Colors */}
            <div className="flex gap-1 items-center flex-wrap">
                {COLORS.map((c) => (
                    <button
                        key={c}
                        onClick={() => { onColorChange(c); onToolChange('pen'); }}
                        className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 ${color === c && tool !== 'eraser' ? 'border-white scale-110' : 'border-gray-500'}`}
                        style={{ backgroundColor: c }}
                        title={c}
                    />
                ))}
            </div>

            {/* Actions */}
            <div className="ml-auto">
                <button
                    onClick={onClear}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-md transition-colors font-semibold"
                >
                    🗑️ Clear
                </button>
            </div>

        </div>
    );
};

export default DrawingToolbar;
