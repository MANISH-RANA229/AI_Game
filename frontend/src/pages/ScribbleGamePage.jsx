import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { useGame } from '../context/GameContext';
import socket from '../utils/socket';
import api from '../utils/api';

import DrawerView from '../components/scribble/DrawerView';
import GuesserView from '../components/scribble/GuesserView';
import WordSelectionModal from '../components/scribble/WordSelectionModal';
import RoundSummary from '../components/scribble/RoundSummary';

const ScribbleGamePage = () => {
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
    const [currentDrawer, setCurrentDrawer] = useState(null);

    // ----- Round State -----
    const [timeRemaining, setTimeRemaining] = useState(0);
    const [wordDisplay, setWordDisplay] = useState('');
    const [myWord, setMyWord] = useState(''); // If playing as drawer
    const [guesses, setGuesses] = useState([]);

    // ----- Modals / Popups -----
    const [showWordSelection, setShowWordSelection] = useState(false);
    const [wordOptions, setWordOptions] = useState([]);
    const [roundResults, setRoundResults] = useState(null);

    // Is this client the drawer?
    const isDrawer = currentDrawer === user?.userId;
    const isHost = room?.hostId === user?.userId;

    // Protect route
    useEffect(() => {
        if (!user) {
            navigate('/'); // Redirect to home/login if no user
        }
    }, [user, navigate]);

    // Handle connection and joining
    useEffect(() => {
        if (!user || !roomId) return;

        if (!socket.connected) {
            socket.connect();
        }

        // Identify user
        socket.emit('user-connected', { userId: user.userId, username: user.username });

        // Join the room
        socket.emit('join-room', { roomId, userId: user.userId, username: user.username });

        // Initial Room fetch (fallback/initial state)
        api.get(`/api/rooms/${roomId}`)
            .then(res => {
                if (res.data.success) {
                    setRoom(res.data.room);
                    setPlayers(res.data.players || []);
                    setScores(res.data.room.scores || {});
                    setCurrentRound(res.data.room.currentRound || 0);
                    setTotalRounds(res.data.room.settings?.rounds || 3);
                    setCurrentDrawer(res.data.room.currentDrawer);
                }
            })
            .catch(err => {
                console.error("Failed to load room", err);
                navigate('/'); // Redirect if room invalid
            });

        return () => {
            socket.emit('leave-room', { roomId, userId: user.userId });
        };
    }, [roomId, user, navigate]);

    // Socket Listeners
    useEffect(() => {
        if (!socket) return;

        // ----- Room Events -----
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

        // ----- Game / Round Flow Events -----
        const onGameStarted = (data) => {
            setCurrentRound(data.currentRound);
            setTotalRounds(data.totalRounds);
            setCurrentDrawer(data.selectedPlayer);
            setScores(data.scores || {});
            setGuesses([]);
            setRoundResults(null);
            addGuess({ message: "Game started!", isSystem: true });
        };

        const onDrawerSelected = (data) => {
            setCurrentRound(data.currentRound);
            setCurrentDrawer(data.selectedPlayer);
            setRoundResults(null);
            setMyWord('');
            setWordDisplay('');
        };

        const onWordSelection = (data) => {
            // Hardcoded dummy words for now, in a real app this would come from a word list DB
            const options = ["apple", "elephant", "skyscraper"];
            setWordOptions(options);
            setShowWordSelection(true);
            addGuess({ message: data.message, isSystem: true });
        };

        const onRoundStarted = (data) => {
            setWordDisplay(data.wordDisplay);
            setShowWordSelection(false);
            setRoundResults(null);
            addGuess({ message: "Round started! Start guessing...", isSystem: true });
        };

        const onStartDrawing = (data) => {
            setMyWord(data.word);
            setShowWordSelection(false);
            setRoundResults(null);
            addGuess({ message: `You are drawing: ${data.word}`, isSystem: true });
        };

        const onTimerUpdate = (data) => {
            setTimeRemaining(data.remainingTime);
        };

        // ----- Chat / Guessing Events -----
        const onGuessInChat = (data) => {
            addGuess({ username: data.username, guess: data.guess, isCorrect: false });
        };

        const onCorrectGuess = (data) => {
            addGuess({
                username: data.username,
                message: `${data.username} guessed the word!`,
                isCorrect: true
            });
            // Optionally update local scores if backend sends updated points here
        };

        const onGuessCorrect = (data) => {
            addGuess({ message: data.message, isCorrect: true, isSystem: true });
        };

        const onRoundEnded = (data) => {
            setRoundResults({
                reason: data.reason,
                answer: data.answer,
                scores: data.scores,
            });
            setScores(data.scores || scores);
            // Wait for next round action from host
        };

        const onGameEnded = (data) => {
            addGuess({ message: `Game Over! Winner: ${data.winner?.userId || 'None'}`, isSystem: true });
            setGameState({ isOver: true, results: data });
            // In a real app, transition to a final leaderboard screen
            navigate('/');
        };

        // Register
        socket.on('room-updated', onRoomUpdated);
        socket.on('player-joined', onPlayerJoined);
        socket.on('player-left', onPlayerLeft);
        socket.on('game-started', onGameStarted);
        socket.on('drawer-selected', onDrawerSelected);
        socket.on('word-selection', onWordSelection);
        socket.on('round-started', onRoundStarted);
        socket.on('start-drawing', onStartDrawing);
        socket.on('timer-update', onTimerUpdate);
        socket.on('guess-in-chat', onGuessInChat);
        socket.on('correct-guess', onCorrectGuess);
        socket.on('guess-correct', onGuessCorrect);
        socket.on('round-ended', onRoundEnded);
        socket.on('game-ended', onGameEnded);

        // Cleanup
        return () => {
            socket.off('room-updated', onRoomUpdated);
            socket.off('player-joined', onPlayerJoined);
            socket.off('player-left', onPlayerLeft);
            socket.off('game-started', onGameStarted);
            socket.off('drawer-selected', onDrawerSelected);
            socket.off('word-selection', onWordSelection);
            socket.off('round-started', onRoundStarted);
            socket.off('start-drawing', onStartDrawing);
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
        socket.emit('guess-submitted', {
            roomId,
            userId: user.userId,
            username: user.username,
            guess: guess.trim()
        });
    };

    const handleWordSelect = (index) => {
        const selectedWord = wordOptions[index];
        // Create a blank display (e.g. "a p p l e" -> "_ _ _ _ _")
        const display = selectedWord.replace(/[a-zA-Z]/g, '_ ').trim();

        socket.emit('word-selected', {
            roomId,
            word: selectedWord,
            wordDisplay: display
        });
        setMyWord(selectedWord);
        setShowWordSelection(false);
    };

    const handleStartGame = () => {
        if (isHost && roomId) {
            socket.emit('start-game', { roomId, gameType: 'scribble' });
        }
    };

    const handleNextRound = () => {
        if (isHost && roomId) {
            socket.emit('next-round', { roomId });
        }
    };

    if (!user || !room) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">Loading...</div>;
    }

    return (
        <div className="min-h-screen bg-gray-950 text-white font-sans flex flex-col pt-4">

            {/* HEADER */}
            <header className="px-6 py-4 flex justify-between items-center bg-gray-900 border-b border-gray-800 shadow-sm mx-4 rounded-xl mb-6">
                <div>
                    <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
                        {room.roomName || 'Scribble Room'}
                    </h1>
                    <p className="text-gray-400 text-sm">Round {currentRound} of {totalRounds}</p>
                </div>

                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                        <span className="text-gray-400 text-sm uppercase tracking-wider font-bold">Timer</span>
                        <span className={`text-3xl font-mono font-bold ${timeRemaining <= 10 ? 'text-red-500 animate-pulse' : 'text-blue-400'
                            }`}>
                            {timeRemaining}s
                        </span>
                    </div>

                    <button
                        onClick={() => navigate('/')}
                        className="px-4 py-2 border border-gray-700 hover:bg-gray-800 rounded-md transition text-sm text-gray-300"
                    >
                        Leave Room
                    </button>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="flex-1 overflow-y-auto px-4 pb-4">

                {room.status === 'waiting' ? (
                    <div className="flex flex-col items-center justify-center h-full text-center max-w-2xl mx-auto py-20 bg-gray-900 rounded-2xl border border-gray-800 shadow-2xl">
                        <h2 className="text-3xl font-extrabold mb-4 text-white hover:text-blue-400 transition-colors">Waiting for Players...</h2>
                        <p className="text-gray-400 mb-8">{players.length} / {room.maxPlayers} players joined.</p>

                        {isHost && (
                            <button
                                onClick={handleStartGame}
                                disabled={players.length < 2}
                                className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 rounded-lg font-bold text-xl shadow-lg shadow-blue-500/30 transition-all hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
                            >
                                Start Game
                            </button>
                        )}
                        {!isHost && (
                            <p className="text-blue-400 flex items-center justify-center gap-2 animate-pulse font-semibold text-lg mt-4">
                                <span className="w-3 h-3 bg-blue-500 rounded-full animate-ping"></span>
                                Waiting for host to start...
                            </p>
                        )}
                    </div>
                ) : (
                    <div className="h-full">
                        {isDrawer ? (
                            <DrawerView
                                roomId={roomId}
                                socket={socket}
                                word={myWord}
                                drawingTime={room.settings?.drawingTime}
                            />
                        ) : (
                            <GuesserView
                                roomId={roomId}
                                socket={socket}
                                wordDisplay={wordDisplay}
                                onGuessSubmit={submitGuess}
                                previousGuesses={guesses}
                                isGuessingDisabled={timeRemaining === 0 || roundResults !== null}
                            />
                        )}
                    </div>
                )}
            </main>

            {/* MODALS */}
            <WordSelectionModal
                isOpen={showWordSelection}
                words={wordOptions}
                onWordSelect={handleWordSelect}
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

export default ScribbleGamePage;
