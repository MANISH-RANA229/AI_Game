import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { UserProvider, useUser } from './context/UserContext';
import { GameProvider } from './context/GameContext';
import ErrorBoundary from './components/shared/ErrorBoundary';
import Header from './components/shared/Header';

// Lazy load pages for performance
const LoginPage = lazy(() => import('./pages/LoginPage'));
const HomePage = lazy(() => import('./pages/HomePage'));
const ScribbleLobbyPage = lazy(() => import('./pages/ScribbleLobbyPage'));
const ScribbleGamePage = lazy(() => import('./pages/ScribbleGamePage'));
const CharadesLobbyPage = lazy(() => import('./pages/CharadesLobbyPage'));
const CharadesGamePage = lazy(() => import('./pages/CharadesGamePage'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

// A simple global notification container (placeholder)
const NotificationContainer = () => (
    <div id="notification-root" className="fixed bottom-4 right-4 z-50 flex flex-col gap-2"></div>
);

// Fallback loader for suspense
const GlobalLoader = () => (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center text-indigo-400 font-bold tracking-widest uppercase animate-pulse">
        Loading Area...
    </div>
);

// ──────────────────────────────────────────────────────────────
// Protected Route Wrapper
// ──────────────────────────────────────────────────────────────
const ProtectedRoute = ({ children }) => {
    const { user, loading } = useUser();
    if (loading) return <GlobalLoader />;
    if (!user) return <Navigate to="/login" replace />;
    return children;
};

function App() {
    return (
        <ErrorBoundary>
            <UserProvider>
                <GameProvider>
                    <BrowserRouter>

                        {/* Navigation Header */}
                        <Header />

                        {/* Main Application Routes */}
                        <main className="flex flex-col min-h-screen pt-20"> {/* pt-20 offsets the fixed height of the header */}
                            <Suspense fallback={<GlobalLoader />}>
                                <Routes>
                                    {/* Public Route */}
                                    <Route path="/login" element={<LoginPage />} />

                                    {/* Protected Routes */}
                                    <Route path="/" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />

                                    {/* Scribble Routes */}
                                    <Route path="/scribble/lobby" element={<ProtectedRoute><ScribbleLobbyPage /></ProtectedRoute>} />
                                    <Route path="/scribble/game/:roomId" element={<ProtectedRoute><ScribbleGamePage /></ProtectedRoute>} />

                                    {/* Charades Routes */}
                                    <Route path="/charades/lobby" element={<ProtectedRoute><CharadesLobbyPage /></ProtectedRoute>} />
                                    <Route path="/charades/game/:roomId" element={<ProtectedRoute><CharadesGamePage /></ProtectedRoute>} />

                                    {/* Shared/Global Pages */}
                                    <Route path="/leaderboard" element={<ProtectedRoute><LeaderboardPage /></ProtectedRoute>} />

                                    {/* 404 Catch-All */}
                                    <Route path="*" element={<NotFoundPage />} />
                                </Routes>
                            </Suspense>
                        </main>

                        <NotificationContainer />

                    </BrowserRouter>
                </GameProvider>
            </UserProvider>
        </ErrorBoundary>
    );
}

export default App;
