import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { useGame } from '../context/GameContext';
import socket from '../utils/socket';
import api from '../utils/api';

import ActorView from '../components/charades/ActorView';
import GuesserView from '../components/charades/GuesserView';
import MovieSelectionModal from '../components/charades/MovieSelectionModal';
import RoundSummary from '../components/charades/RoundSummary';

const CharadesGamePage = () => {
    const { roomId } = useParams();
    const navigate = useNavigate();
    const { user } = useUser();
    const { setGameState } = useGame();

    // ----- Game State -----
    const [room, setRoom] = useState(null);
    const [players, setPlayers] = useState([]);
    const [scores, setScores] = useState({});
    const [currentRound, setCurrentRound] = useState(0);
    const [totalRounds, setTotalRounds] = useState(3);
    const [currentActor, setCurrentActor] = useState(null);

    // ----- Round State -----
    const [timeRemaining, setTimeRemaining] = useState(0);
    const [myMovie, setMyMovie] = useState(''); // If playing as actor
    const [guesses, setGuesses] = useState([]);

    // ----- Modals / Popups -----
    const [showMovieSelection, setShowMovieSelection] = useState(false);
    const [movieOptions, setMovieOptions] = useState([]);
    const [roundResults, setRoundResults] = useState(null);

    // Is this client the actor?
    const isActor = currentActor === user?.userId;
    const isHost = room?.hostId === user?.userId;

    // Protect route
    useEffect(() => {
        if (!user) navigate('/');
    }, [user, navigate]);

    // Handle connection and joining
    useEffect(() => {
        if (!user || !roomId) return;

        if (!socket.connected) socket.connect();

        socket.emit('user-connected', { userId: user.userId, username: user.username });
        socket.emit('join-room', { roomId, userId: user.userId, username: user.username });

        // Initial Room fetch
        api.get(`/api/rooms/${roomId}`)
            .then(res => {
                if (res.data.success) {
                    setRoom(res.data.room);
                    setPlayers(res.data.players || []);
                    setScores(res.data.room.scores || {});
                    setCurrentRound(res.data.room.currentRound || 0);
                    setTotalRounds(res.data.room.settings?.rounds || 3);
                    setCurrentActor(res.data.room.currentActor);
                }
            })
            .catch(err => {
                console.error("Failed to load room", err);
                navigate('/');
            });

        return () => {
            socket.emit('leave-room', { roomId, userId: user.userId });
        };
    }, [roomId, user, navigate]);

    // Socket Listeners
    useEffect(() => {
        if (!socket) return;

        const onRoomUpdated = (data) => {
            setRoom(data.room);
            setPlayers(data.room.players || []);
        };

        const onPlayerJoined = (data) => {
            setPlayers(data.players);
            addGuess({ message: `${data.username} joined the room.`, isSystem: true });
        };

        const onPlayerLeft = (data) => {
            setPlayers(data.players);
            if (room) setRoom({ ...room, hostId: data.hostId });
            addGuess({ message: `${data.username} left the room.`, isSystem: true });
        };

        const onGameStarted = (data) => {
            setCurrentRound(data.currentRound);
            setTotalRounds(data.totalRounds);
            setCurrentActor(data.selectedPlayer);
            setScores(data.scores || {});
            setGuesses([]);
            setRoundResults(null);
            addGuess({ message: "Game started!", isSystem: true });
        };

        const onActorSelected = (data) => {
            setCurrentRound(data.currentRound);
            setCurrentActor(data.selectedPlayer);
            setRoundResults(null);
            setMyMovie('');
        };

        const onMovieSelection = (data) => {
            // Hardcoded dummy movies for now
            const options = ["Inception", "The Matrix", "Jurassic Park"];
            setMovieOptions(options);
            setShowMovieSelection(true);
            addGuess({ message: data.message, isSystem: true });
        };

        const onRoundStarted = (data) => {
            setShowMovieSelection(false);
            setRoundResults(null);
            addGuess({ message: "Action! Guess the movie...", isSystem: true });
        };

        const onStartActing = (data) => {
            setMyMovie(data.movie);
            setShowMovieSelection(false);
            setRoundResults(null);
            addGuess({ message: `You are acting: ${data.movie}`, isSystem: true });
        };

        const onTimerUpdate = (data) => {
            setTimeRemaining(data.remainingTime);
        };

        const onGuessInChat = (data) => {
            addGuess({ username: data.username, guess: data.guess, isCorrect: false });
        };

        const onCorrectGuess = (data) => {
            addGuess({
                username: data.username,
                message: `${data.username} guessed it! (${data.rank})`,
                isCorrect: true
            });
        };

        const onGuessCorrect = (data) => {
            addGuess({
                message: data.message,
                isCorrect: true,
                isSystem: true,
                pointsRank: data.pointsRank
            });
        };

        const onRoundEnded = (data) => {
            setRoundResults({
                reason: data.reason,
                answer: data.answer,
                scores: data.scores,
            });
            setScores(data.scores || scores);
        };

        const onGameEnded = (data) => {
            addGuess({ message: `Game Over!`, isSystem: true });
            setGameState({ isOver: true, results: data });
            navigate('/');
        };

        socket.on('room-updated', onRoomUpdated);
        socket.on('player-joined', onPlayerJoined);
        socket.on('player-left', onPlayerLeft);
        socket.on('game-started', onGameStarted);
        socket.on('actor-selected', onActorSelected);
        socket.on('movie-selection', onMovieSelection);
        socket.on('round-started', onRoundStarted);
        socket.on('start-acting', onStartActing);
        socket.on('timer-update', onTimerUpdate);
        socket.on('guess-in-chat', onGuessInChat);
        socket.on('correct-guess', onCorrectGuess);
        socket.on('guess-correct', onGuessCorrect);
        socket.on('round-ended', onRoundEnded);
        socket.on('game-ended', onGameEnded);

        return () => {
            socket.off('room-updated', onRoomUpdated);
            socket.off('player-joined', onPlayerJoined);
            socket.off('player-left', onPlayerLeft);
            socket.off('game-started', onGameStarted);
            socket.off('actor-selected', onActorSelected);
            socket.off('movie-selection', onMovieSelection);
            socket.off('round-started', onRoundStarted);
            socket.off('start-acting', onStartActing);
            socket.off('timer-update', onTimerUpdate);
            socket.off('guess-in-chat', onGuessInChat);
            socket.off('correct-guess', onCorrectGuess);
            socket.off('guess-correct', onGuessCorrect);
            socket.off('round-ended', onRoundEnded);
            socket.off('game-ended', onGameEnded);
        };
    }, [socket, scores, navigate, setGameState]);

    // ----- Actions -----
    const addGuess = (guessObj) => {
        setGuesses(prev => [...prev, guessObj]);
    };

    const submitGuess = (guess) => {
        if (!guess.trim() || !user || !roomId) return;
        socket.emit('movie-guess-submitted', {
            roomId,
            userId: user.userId,
            username: user.username,
            guess: guess.trim()
        });
    };

    const handleMovieSelect = (index) => {
        const selectedMovie = movieOptions[index];
        socket.emit('movie-selected', {
            roomId,
            movie: selectedMovie
        });
        setMyMovie(selectedMovie);
        setShowMovieSelection(false);
    };

    const handleStartGame = () => {
        if (isHost && roomId) {
            socket.emit('start-game', { roomId, gameType: 'charades' });
        }
    };

    const handleNextRound = () => {
        if (isHost && roomId) {
            socket.emit('next-round', { roomId });
        }
    };

    if (!user || !room) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-950 text-white">Loading...</div>;
    }

    // Find actor's username
    const actorPlayer = players.includes(currentActor) ? currentActor : null;
    const actorName = actorPlayer ? `Player ${actorPlayer.slice(-4)}` : 'Someone';

    return (
        <div className="min-h-screen bg-gray-950 text-white font-sans flex flex-col pt-4">

            {/* HEADER */}
            <header className="px-6 py-4 flex justify-between items-center bg-gradient-to-r from-indigo-900 to-gray-900 border-b border-indigo-500/30 shadow-md mx-4 rounded-xl mb-6">
                <div>
                    <h1 className="text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400 uppercase tracking-widest">
                        {room.roomName || 'Charades Room'}
                    </h1>
                    <p className="text-indigo-300 text-sm font-bold">Round {currentRound} of {totalRounds}</p>
                </div>

                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-3 bg-gray-900 px-4 py-2 rounded-lg border border-gray-700">
                        <span className="text-gray-400 text-sm uppercase tracking-wider font-bold">Timer</span>
                        <span className={`text-3xl font-mono font-black ${timeRemaining <= 10 ? 'text-red-500 animate-pulse drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]' : 'text-indigo-400 drop-shadow-[0_0_8px_rgba(129,140,248,0.5)]'
                            }`}>
                            {timeRemaining}s
                        </span>
                    </div>

                    <button
                        onClick={() => navigate('/')}
                        className="px-5 py-2 border-2 border-gray-700 hover:border-red-500 hover:text-red-400 rounded-md transition-all text-sm font-bold text-gray-300"
                    >
                        Leave
                    </button>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="flex-1 overflow-y-auto px-4 pb-4">

                {room.status === 'waiting' ? (
                    <div className="flex flex-col items-center justify-center h-full text-center max-w-2xl mx-auto py-20 bg-gray-900 rounded-3xl border border-indigo-500/30 shadow-[0_0_50px_rgba(79,70,229,0.15)] relative overflow-hidden">

                        <div className="text-8xl mb-6 animate-pulse">🎭</div>

                        <h2 className="text-4xl font-black mb-4 text-white uppercase tracking-widest">Waiting for Actors...</h2>
                        <p className="text-indigo-300 mb-8 font-bold text-lg">{players.length} / {room.maxPlayers} players joined.</p>

                        {isHost && (
                            <button
                                onClick={handleStartGame}
                                disabled={players.length < 2}
                                className="px-10 py-5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-xl font-black text-2xl shadow-[0_0_30px_rgba(99,102,241,0.5)] transition-all hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 uppercase tracking-widest"
                            >
                                Action! (Start)
                            </button>
                        )}
                        {!isHost && (
                            <p className="text-indigo-400 flex items-center justify-center gap-3 font-semibold text-xl mt-4">
                                <span className="w-4 h-4 bg-indigo-500 rounded-full animate-ping"></span>
                                Waiting for host to call Action...
                            </p>
                        )}
                    </div>
                ) : (
                    <div className="h-full">
                        {isActor ? (
                            <ActorView
                                roomId={roomId}
                                movieName={myMovie}
                                timerDuration={room.settings?.timerDuration}
                            />
                        ) : (
                            <GuesserView
                                roomId={roomId}
                                actorName={actorName}
                                onGuessSubmit={submitGuess}
                                previousGuesses={guesses}
                                isGuessingDisabled={timeRemaining === 0 || roundResults !== null}
                            />
                        )}
                    </div>
                )}
            </main>

            {/* MODALS */}
            <MovieSelectionModal
                isOpen={showMovieSelection}
                movies={movieOptions}
                onMovieSelect={handleMovieSelect}
                timeRemaining={10}
            />

            <RoundSummary
                roundResults={roundResults}
                onContinue={handleNextRound}
                isHost={isHost}
                isLastRound={currentRound >= totalRounds}
            />
        </div>
    );
};

export default CharadesGamePage;
