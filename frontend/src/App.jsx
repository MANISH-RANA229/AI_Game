import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { GameProvider } from './context/GameContext';
import { UserProvider } from './context/UserContext';

// Simple Error Boundary component
class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        console.error("ErrorBoundary caught an error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-900">
                    <div className="text-center p-8 bg-white rounded-lg shadow-xl max-w-md w-full">
                        <h1 className="text-3xl font-bold text-red-500 mb-4">Oops!</h1>
                        <p className="text-lg mb-6">Something went wrong.</p>
                        <button
                            onClick={() => window.location.reload()}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded transition duration-200"
                        >
                            Refresh Page
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

// Placeholder for Home Page
const HomePlaceholder = () => (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
            <h1 className="text-5xl font-extrabold text-blue-600 mb-4">Gaming Platform</h1>
            <p className="text-xl text-gray-600">Scribble & Dumb Charades</p>
        </div>
    </div>
);

function App() {
    return (
        <ErrorBoundary>
            <UserProvider>
                <GameProvider>
                    <BrowserRouter>
                        <Routes>
                            {/* Add main routes here */}
                            <Route path="/" element={<HomePlaceholder />} />
                            <Route path="*" element={<div className="p-10 text-center text-2xl text-red-500">404 - Not Found</div>} />
                        </Routes>
                    </BrowserRouter>
                </GameProvider>
            </UserProvider>
        </ErrorBoundary>
    );
}

export default App;
