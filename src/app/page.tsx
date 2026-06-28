'use client';

import React, { useState, useEffect } from 'react';
import { useStockfish } from '@/hooks/useStockfish';
import { 
  parsePgnToVerboseMoves, 
  parsePgnHeaders,
  classifyMove, 
  getNumericalScore, 
  calculateAccuracy, 
  GameAnalysisResult, 
  GameInfo,
  AnalyzedMove 
} from '@/lib/chess-utils';
import { ChessBoardContainer } from '@/components/chess/ChessBoardContainer';
import { MoveHistory, DisplayMove } from '@/components/chess/MoveHistory';
import { PgnInputForm } from '@/components/chess/PgnInputForm';
import { AnalysisSummary } from '@/components/chess/AnalysisSummary';
import { Progress } from '@/components/ui/progress';
import { 
  BrainCircuit, 
  Flame, 
  Sparkles, 
  Trophy, 
  RefreshCw, 
  ArrowLeft,
  BookOpen
} from 'lucide-react';

export default function Home() {
  const { isReady: isEngineReady, evaluatePosition } = useStockfish();

  // États de la partie
  const [rawPgn, setRawPgn] = useState('');
  const [rawMoves, setRawMoves] = useState<any[]>([]); // Soit VerboseMove[] soit AnalyzedMove[]
  const [currentMoveIndex, setCurrentMoveIndex] = useState(-1);
  const [boardOrientation, setBoardOrientation] = useState<'white' | 'black'>('white');
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameInfo, setGameInfo] = useState<GameInfo | null>(null);

  // États de l'analyse
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<GameAnalysisResult | null>(null);

  // Effet d'autoplay
  useEffect(() => {
    let interval: any;
    if (isPlaying && rawMoves.length > 0) {
      interval = setInterval(() => {
        setCurrentMoveIndex((prev) => {
          if (prev >= rawMoves.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 1500); // 1.5s par coup pour que le joueur puisse suivre
    }
    return () => clearInterval(interval);
  }, [isPlaying, rawMoves.length]);

  // Lance l'analyse de la partie
  const handleAnalyze = async (pgn: string) => {
    setRawPgn(pgn);
    setIsAnalyzing(true);
    setAnalysisProgress(0);
    setAnalysisError(null);
    setAnalysisResult(null);
    setIsPlaying(false);
    // Extraction immédiate des métadonnées PGN (noms, ELO, événement)
    setGameInfo(parsePgnHeaders(pgn));

    try {
      // 1. Parsing PGN
      const parsedMoves = parsePgnToVerboseMoves(pgn);
      if (parsedMoves.length === 0) {
        throw new Error("Aucun coup valide trouvé dans le PGN.");
      }

      setRawMoves(parsedMoves);
      setCurrentMoveIndex(-1); // Revenir à la position initiale

      const totalPositions = parsedMoves.length + 1;
      const evaluations: { score: number; mateIn?: number; bestMove: string }[] = [];

      // 2. Évaluation de la position initiale (FEN de base)
      const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
      const initialEval = await evaluatePosition(startFen, 10);
      evaluations.push({
        score: getNumericalScore(initialEval.score, initialEval.mateIn),
        bestMove: initialEval.bestMove,
        mateIn: initialEval.mateIn,
      });
      setAnalysisProgress(Math.round((1 / totalPositions) * 100));

      const analyzedMovesList: AnalyzedMove[] = [];

      // 3. Évaluation successive de chaque coup (Un seul appel par FEN grâce à notre optimisation !)
      for (let i = 0; i < parsedMoves.length; i++) {
        const move = parsedMoves[i];
        
        // Évalue la position FEN après ce coup
        const nextEval = await evaluatePosition(move.fenAfter, 10);
        const nextScore = getNumericalScore(nextEval.score, nextEval.mateIn);

        evaluations.push({
          score: nextScore,
          bestMove: nextEval.bestMove,
          mateIn: nextEval.mateIn,
        });

        // L'évaluation avant le coup i est l'évaluation stockée à l'indice i
        const prevEval = evaluations[i];
        const isWhite = move.color === 'w';

        // Calcule l'écart et classifie le coup (en passant l'index pour la tolérance d'ouverture)
        const classification = classifyMove(prevEval.score, nextScore, isWhite, i);

        analyzedMovesList.push({
          ...move,
          evaluationBefore: prevEval.score,
          evaluationAfter: nextScore,
          bestMove: prevEval.bestMove, // Le meilleur coup qui était suggéré avant le coup du joueur
          classification,
          mateIn: nextEval.mateIn,
        });

        // Mise à jour de l'affichage en temps réel pendant que Stockfish tourne !
        setRawMoves([...analyzedMovesList, ...parsedMoves.slice(i + 1)]);
        setAnalysisProgress(Math.round(((i + 2) / totalPositions) * 100));
      }

      // 4. Calcul des statistiques finales
      const whiteStats = { accuracy: 0, best: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 };
      const blackStats = { accuracy: 0, best: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 };

      analyzedMovesList.forEach((m) => {
        const stats = m.color === 'w' ? whiteStats : blackStats;
        stats[m.classification]++;
      });

      whiteStats.accuracy = calculateAccuracy(whiteStats);
      blackStats.accuracy = calculateAccuracy(blackStats);

      const finalResult: GameAnalysisResult = {
        moves: analyzedMovesList,
        whiteStats,
        blackStats,
      };

      setAnalysisResult(finalResult);
      // Fait sauter le pointeur au dernier coup à la fin de l'analyse
      setCurrentMoveIndex(analyzedMovesList.length - 1);
    } catch (err: any) {
      console.error(err);
      setAnalysisError(err.message || "Une erreur est survenue pendant l'analyse de la partie.");
      setRawMoves([]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Permet de réinitialiser l'application pour charger une nouvelle partie
  const handleReset = () => {
    setRawPgn('');
    setRawMoves([]);
    setCurrentMoveIndex(-1);
    setAnalysisResult(null);
    setAnalysisError(null);
    setIsPlaying(false);
    setGameInfo(null);
  };

  const handleSelectMove = (index: number) => {
    setCurrentMoveIndex(index);
  };

  const handleFlipBoard = () => {
    setBoardOrientation((prev) => (prev === 'white' ? 'black' : 'white'));
  };

  const handleTogglePlay = () => {
    setIsPlaying((prev) => !prev);
  };

  // Convertit nos coups en format d'affichage pour l'historique
  const getDisplayMoves = (): DisplayMove[] => {
    return rawMoves.map((m) => ({
      moveNumber: m.moveNumber,
      san: m.san,
      color: m.color,
      classification: m.classification,
    }));
  };

  return (
    <main className="min-h-screen bg-zinc-950 text-slate-100 flex flex-col">
      {/* Barre de navigation / Header premium */}
      <header className="border-b border-slate-900 bg-zinc-900/30 backdrop-blur-md sticky top-0 z-50 px-4 md:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="h-12 md:h-14 w-auto shrink-0 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img 
              src="/logo-club.png" 
              alt="Logo Club d'échecs Brétigny-Saint-Michel" 
              className="h-full w-auto object-contain bg-slate-100 rounded-lg p-1 shadow-sm"
            />
          </div>
          <div>
            <h1 className="font-black text-lg md:text-xl tracking-tight text-slate-100 flex flex-col md:flex-row md:items-center gap-1 md:gap-1.5">
              Club d'échecs <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent font-extrabold">Brétigny-Saint-Michel</span>
            </h1>
            <p className="text-[10px] text-slate-500 font-bold tracking-wide uppercase">
              Analyseur de Parties propulsé par l'IA
            </p>
          </div>
        </div>

        {rawMoves.length > 0 && (
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-800 text-xs font-bold text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 transition-all active:scale-95"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Nouvelle Analyse
          </button>
        )}
      </header>

      {/* Contenu principal */}
      <div className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6 lg:p-8 flex flex-col justify-start">
        {rawMoves.length === 0 ? (
          /* ONBOARDING : ÉCRAN D'ACCUEIL SANS PARTIE CHARGÉE */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-6">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-black uppercase tracking-wider select-none animate-bounce">
                <Sparkles className="w-4 h-4" /> Analyse de niveau FIDE
              </div>

              <h2 className="text-4xl md:text-5xl font-black tracking-tight leading-tight text-slate-100">
                Découvrez la vérité sur <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">chaque coup</span>.
              </h2>

              <p className="text-slate-400 leading-relaxed text-sm md:text-base font-medium">
                Notre puissant moteur déporté **Stockfish 10** analyse vos coups en temps réel directement dans votre navigateur, catégorise instantanément vos erreurs stratégiques et vous propose des alternatives de grand maître. Un rapport de style entraîneur professionnel est ensuite dressé par notre IA pour vous guider vers de nouveaux sommets.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 bg-zinc-900/30 rounded-2xl border border-slate-900 flex flex-col gap-1.5">
                  <Flame className="w-5 h-5 text-amber-500" />
                  <span className="font-extrabold text-xs text-slate-300">Gaffes & Erreurs</span>
                  <span className="text-[10px] text-slate-500 leading-relaxed">Détection instantanée des tournants tactiques critiques.</span>
                </div>
                <div className="p-4 bg-zinc-900/30 rounded-2xl border border-slate-900 flex flex-col gap-1.5">
                  <Trophy className="w-5 h-5 text-yellow-400" />
                  <span className="font-extrabold text-xs text-slate-300">Précision Globale</span>
                  <span className="text-[10px] text-slate-500 leading-relaxed">Calcul d'exactitude réaliste sur vos performances globales.</span>
                </div>
                <div className="p-4 bg-zinc-900/30 rounded-2xl border border-slate-900 flex flex-col gap-1.5">
                  <BookOpen className="w-5 h-5 text-emerald-400" />
                  <span className="font-extrabold text-xs text-slate-300">Entraîneur IA</span>
                  <span className="text-[10px] text-slate-500 leading-relaxed">Compte-rendu stratégique et conseils d'entraînement en français.</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <PgnInputForm
                onAnalyze={handleAnalyze}
                isLoading={isAnalyzing}
                error={analysisError}
              />
            </div>
          </div>
        ) : (
          /* DASHBOARD : PARTIE CHARGÉE AVEC ÉCHIQUIER ET STATS */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 py-2 items-start">
            {/* Colonne Gauche : Échiquier & Contrôles */}
            <div className="lg:col-span-6 flex flex-col items-center justify-start">
              <ChessBoardContainer
                moves={rawMoves}
                currentMoveIndex={currentMoveIndex}
                onSelectMove={handleSelectMove}
                boardOrientation={boardOrientation}
                onFlipBoard={handleFlipBoard}
                isEngineReady={isEngineReady}
                gameInfo={gameInfo}
              />
            </div>

            {/* Colonne Droite : Historique des Coups & Diagnostics */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              {/* Historique des coups */}
              <MoveHistory
                moves={getDisplayMoves()}
                currentMoveIndex={currentMoveIndex}
                onSelectMove={handleSelectMove}
                isPlaying={isPlaying}
                onTogglePlay={handleTogglePlay}
              />

              {/* Statut d'analyse Stockfish en cours */}
              {isAnalyzing && (
                <div className="p-5 bg-zinc-900/40 border border-slate-800 rounded-xl backdrop-blur-md space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                      Calcul Stockfish en cours...
                    </span>
                    <span className="font-mono text-emerald-400">{analysisProgress}%</span>
                  </div>
                  <Progress value={analysisProgress} className="h-1.5 bg-slate-900 fill-emerald-500" />
                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    Le Web Worker évalue chaque position coup par coup. Vous pouvez déjà cliquer sur l'historique ci-dessus pour naviguer dans les coups évalués en temps réel !
                  </p>
                </div>
              )}

              {/* Rapport de Diagnostic final */}
              {analysisResult && (
                <AnalysisSummary
                  analysis={analysisResult}
                  onJumpToMove={handleSelectMove}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
