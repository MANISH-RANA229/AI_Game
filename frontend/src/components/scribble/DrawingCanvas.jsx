import React, { useRef, useEffect, useState } from 'react';

const DrawingCanvas = ({
    isDrawingAllowed,
    drawingColor,
    brushSize,
    tool,
    socket,
    roomId
}) => {
    const canvasRef = useRef(null);
    const contextRef = useRef(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [lastPos, setLastPos] = useState({ x: 0, y: 0 });

    useEffect(() => {
        const canvas = canvasRef.current;
        // Set internal canvas resolution
        canvas.width = 800;
        canvas.height = 600;

        const context = canvas.getContext('2d');
        context.lineCap = 'round';
        context.lineJoin = 'round';
        // Fill with white background initially
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        contextRef.current = context;
    }, []);

    useEffect(() => {
        if (!socket) return;

        const handleCanvasDraw = (data) => {
            const { x, y, x0, y0, color, size, tool: drawTool } = data;
            const ctx = contextRef.current;
            if (!ctx) return;

            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x, y);
            ctx.strokeStyle = drawTool === 'eraser' ? '#ffffff' : color;
            ctx.lineWidth = size;
            ctx.stroke();
            ctx.closePath();
        };

        const handleCanvasClear = () => {
            const canvas = canvasRef.current;
            const ctx = contextRef.current;
            if (ctx && canvas) {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
        };

        socket.on('canvas-draw', handleCanvasDraw);
        socket.on('canvas-clear', handleCanvasClear);

        return () => {
            socket.off('canvas-draw', handleCanvasDraw);
            socket.off('canvas-clear', handleCanvasClear);
        };
    }, [socket]);

    // Handle resizing scaling issues based on CSS vs actual resolution
    const getCoordinates = (e) => {
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        let clientX, clientY;
        if (e.touches && e.touches.length > 0) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else {
            clientX = e.clientX;
            clientY = e.clientY;
        }

        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    };

    const startDrawing = (e) => {
        if (!isDrawingAllowed) return;
        const { x, y } = getCoordinates(e);
        setIsDrawing(true);
        setLastPos({ x, y });
    };

    const draw = (e) => {
        if (!isDrawing || !isDrawingAllowed) return;
        e.preventDefault(); // Prevent scrolling on touch

        const { x, y } = getCoordinates(e);
        const ctx = contextRef.current;

        requestAnimationFrame(() => {
            ctx.beginPath();
            ctx.moveTo(lastPos.x, lastPos.y);
            ctx.lineTo(x, y);
            ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : drawingColor;
            ctx.lineWidth = brushSize;
            ctx.stroke();
            ctx.closePath();

            if (socket && roomId) {
                socket.emit('canvas-draw', {
                    roomId,
                    x,
                    y,
                    x0: lastPos.x,
                    y0: lastPos.y,
                    color: drawingColor,
                    size: brushSize,
                    tool
                });
            }

            setLastPos({ x, y });
        });
    };

    const stopDrawing = () => {
        setIsDrawing(false);
    };

    return (
        <div className="w-full flex justify-center bg-gray-200 p-2 rounded-lg shadow-inner overflow-hidden">
            <canvas
                ref={canvasRef}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
                className={`bg-white border-2 border-gray-800 rounded-md shadow-md w-full max-w-[800px] aspect-[4/3] touch-none ${isDrawingAllowed ? 'cursor-crosshair' : 'cursor-default'
                    }`}
            />
        </div>
    );
};

export default DrawingCanvas;
