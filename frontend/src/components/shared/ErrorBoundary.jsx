import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("ErrorBoundary caught an error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-gray-950 text-white p-4">
                    <div className="text-center p-8 bg-gray-900 border border-red-500/50 rounded-2xl shadow-[0_0_30px_rgba(239,68,68,0.2)] max-w-lg w-full">
                        <h1 className="text-5xl font-black text-red-500 mb-4 drop-shadow-md">Crash!</h1>
                        <p className="text-xl text-gray-300 mb-2">Something unexpectedly broke.</p>
                        <p className="text-sm text-gray-500 font-mono mb-8 bg-black/40 p-4 rounded-lg overflow-auto">
                            {this.state.error?.message || "Unknown error"}
                        </p>
                        <button
                            onClick={() => window.location.reload()}
                            className="bg-red-600 hover:bg-red-500 text-white font-bold py-3 px-8 rounded-xl shadow-lg transition-all uppercase tracking-widest"
                        >
                            Reload Page
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

export default ErrorBoundary;
