import React from 'react';
import { Link } from 'react-router-dom';

const NotFoundPage = () => {
    return (
        <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-4 text-center">
            <h1 className="text-9xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-orange-500 mb-6 drop-shadow-2xl">
                404
            </h1>
            <h2 className="text-3xl font-bold text-white mb-4 uppercase tracking-widest">Page Not Found</h2>
            <p className="text-gray-400 mb-12 max-w-md mx-auto">
                The room or page you are looking for doesn't exist, has been deleted, or is currently unavailable.
            </p>

            <Link
                to="/"
                className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-bold text-white uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(79,70,229,0.4)]"
            >
                Return to Home
            </Link>
        </div>
    );
};

export default NotFoundPage;
