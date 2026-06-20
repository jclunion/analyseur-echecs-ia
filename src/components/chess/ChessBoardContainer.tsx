import React, { useState, useEffect } from 'react';
import { Chessboard } from 'react-chessboard';
import { EvaluationBar } from './EvaluationBar';
import { Button } from '@/components/ui/button';
import { 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight, 
  RefreshCw, 
  Info
} from 'lucide-react';
import { GameInfo } from '@/lib/chess-utils';

interface ChessBoardContainerProps {
  moves: any[]; // VerboseMove[] ou AnalyzedMove[]
  currentMoveIndex: number;
  onSelectMove: (index: number) => void;
  boardOrientation: 'white' | 'black';
  onFlipBoard: () => void;
  isEngineReady: boolean;
  gameInfo: GameInfo | null;
}

export const ChessBoardContainer: React.FC<ChessBoardContainerProps> = ({
  moves,
  currentMoveIndex,
  onSelectMove,
  boardOrientation,
  onFlipBoard,
  isEngineReady,
  gameInfo,
}) => {
  const [isMounted, setIsMounted] = useState(false);

  // Évite les erreurs d'hydratation Next.js (SSR vs CSR) pour le lourd composant Chessboard
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Détermine la position FEN actuelle à afficher sur l'échiquier
  const getCurrentFen = () => {
    if (currentMoveIndex < 0 || moves.length === 0) {
      return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'; // Position initiale
    }
    return moves[currentMoveIndex].fenAfter;
  };

  // Récupère l'évaluation du coup actif
  const getCurrentEvaluation = () => {
    if (currentMoveIndex < 0 || moves.length === 0) {
      return { score: 0.3, mateIn: undefined }; // Léger avantage blanc par défaut
    }
    const move = moves[currentMoveIndex];
    return {
      score: move.evaluationAfter ?? 0,
      mateIn: move.mateIn,
    };
  };

  const { score, mateIn } = getCurrentEvaluation();

  // Dessine la flèche verte du meilleur coup alternatif recommandé par Stockfish
  const getCustomArrows = () => {
    if (currentMoveIndex < 0 || moves.length === 0) return [];
    const move = moves[currentMoveIndex];

    if (move.bestMove && move.bestMove.length >= 4) {
      const from = move.bestMove.substring(0, 2);
      const to = move.bestMove.substring(2, 4);

      // On n'affiche la flèche QUE si le joueur s'est trompé (n'a pas joué le meilleur coup)
      const playedMoveUci = move.from + move.to;
      if (playedMoveUci !== move.bestMove && (move.classification === 'blunder' || move.classification === 'mistake' || move.classification === 'inaccuracy')) {
        return [{
          startSquare: from,
          endSquare: to,
          color: 'rgba(16, 185, 129, 0.75)'
        }]; // Format Arrow de react-chessboard v5
      }
    }
    return [];
  };

  // Coloration personnalisée des cases
  const getCustomSquareStyles = () => {
    if (currentMoveIndex < 0 || moves.length === 0) return {};
    const move = moves[currentMoveIndex];
    const styles: Record<string, React.CSSProperties> = {};

    // Surlignage jaune doux pour le coup réellement joué (case départ et d'arrivée)
    styles[move.from] = { backgroundColor: 'rgba(251, 191, 36, 0.18)' };
    styles[move.to] = { backgroundColor: 'rgba(251, 191, 36, 0.22)' };

    // Surlignage rouge pour les gaffes et orange pour les erreurs
    if (move.classification === 'blunder') {
      styles[move.to] = { backgroundColor: 'rgba(239, 68, 68, 0.35)', borderRadius: '4px' };
    } else if (move.classification === 'mistake') {
      styles[move.to] = { backgroundColor: 'rgba(249, 115, 22, 0.25)', borderRadius: '4px' };
    } else if (move.classification === 'inaccuracy') {
      styles[move.to] = { backgroundColor: 'rgba(234, 179, 8, 0.2)', borderRadius: '4px' };
    }

    return styles;
  };

  // Navigation clavier / boutons
  const handleFirst = () => onSelectMove(-1);
  const handlePrev = () => onSelectMove(Math.max(-1, currentMoveIndex - 1));
  const handleNext = () => onSelectMove(Math.min(moves.length - 1, currentMoveIndex + 1));
  const handleLast = () => onSelectMove(moves.length - 1);

  // Écoute les touches du clavier (gauche/droite) pour naviguer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentMoveIndex, moves.length]);

  // Bandeau d'un joueur (utilisé au-dessus et en-dessous du plateau)
  const renderPlayerBadge = (side: 'top' | 'bottom') => {
    // Determine quelle couleur est en haut vs bas selon l'orientation
    const isTopBlack = boardOrientation === 'white'; // si blanc en bas, noir en haut
    const colorAtTop = isTopBlack ? 'b' : 'w';
    const color = side === 'top' ? colorAtTop : (colorAtTop === 'w' ? 'b' : 'w');
    const isWhite = color === 'w';

    const playerName = gameInfo
      ? (isWhite ? gameInfo.white : gameInfo.black)
      : null;
    const elo = gameInfo
      ? (isWhite ? gameInfo.whiteElo : gameInfo.blackElo)
      : null;

    // Score matériel actuel indiqué par l'évaluation (affiché seulement quand l'analyse est terminée)
    const currentMove = currentMoveIndex >= 0 ? moves[currentMoveIndex] : null;
    const evalScore = currentMove?.evaluationAfter ?? null;
    const showEval = evalScore !== null && evalScore !== undefined;
    const hasAdvantage = showEval && (isWhite ? evalScore > 0.2 : evalScore < -0.2);

    if (!playerName || playerName === '?') {
      return null;
    }

    return (
      <div className="w-full flex items-center justify-between px-1 py-1.5">
        <div className="flex items-center gap-2">
          {/* Pièce représentative */}
          <span className={`text-lg leading-none select-none ${isWhite ? 'text-slate-100' : 'text-slate-400'}`}>
            {isWhite ? '\u2654' : '\u265a'}
          </span>
          <div className="flex flex-col">
            <span className="text-sm font-extrabold text-slate-100 leading-tight tracking-tight">
              {playerName}
            </span>
            {elo && (
              <span className="text-[10px] font-bold text-slate-500 leading-none">
                Elo {elo}
              </span>
            )}
          </div>
        </div>
        {/* Avantage matériel / évaluation */}
        {hasAdvantage && (
          <span className="text-[11px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full tabular-nums">
            +{Math.abs(evalScore!).toFixed(1)}
          </span>
        )}
      </div>
    );
  };

  const hasPlayers = gameInfo && (gameInfo.white !== '?' || gameInfo.black !== '?');

  return (
    <div className="flex flex-col lg:flex-row items-stretch gap-4 w-full">
      {/* Barre d'évaluation à gauche */}
      <div className="hidden lg:block h-[450px] xl:h-[500px]">
        <EvaluationBar
          score={score}
          mateIn={mateIn}
          isFlipped={boardOrientation === 'black'}
        />
      </div>

      {/* Zone Échiquier & Contrôles */}
      <div className="flex-1 flex flex-col items-center">
        {/* Bandeau joueur du dessus */}
        {hasPlayers && (
          <div className="w-full max-w-[450px] xl:max-w-[500px] mb-1">
            {renderPlayerBadge('top')}
          </div>
        )}

        {/* Échiquier */}
        <div className="w-full max-w-[450px] xl:max-w-[500px] aspect-square relative rounded-xl overflow-hidden shadow-2xl border border-slate-800 bg-zinc-900">
          {/* Barre d'évaluation horizontale pour le mode responsive mobile */}
          <div className="lg:hidden absolute left-0 right-0 top-0 h-2 bg-slate-900 overflow-hidden z-20">
            <div 
              className={`h-full bg-slate-100 transition-all duration-500 ease-out`}
              style={{ 
                width: `${boardOrientation === 'black' ? (100 - (100 / (1 + Math.exp(-0.35 * score)))) : (100 / (1 + Math.exp(-0.35 * score)))}%` 
              }}
            />
          </div>

          {isMounted ? (
            <Chessboard
              options={{
                position: getCurrentFen(),
                boardOrientation: boardOrientation,
                allowDragging: false, // Mode d'analyse en lecture seule par défaut
                arrows: getCustomArrows(),
                squareStyles: getCustomSquareStyles(),
                darkSquareStyle: { backgroundColor: '#475569' }, // Slate 600
                lightSquareStyle: { backgroundColor: '#cbd5e1' }, // Slate 300
                boardStyle: {
                  borderRadius: '12px',
                  boxShadow: '0 5px 15px rgba(0, 0, 0, 0.5)',
                }
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-zinc-900 text-slate-400 font-mono text-sm">
              <span className="w-6 h-6 border-2 border-slate-600 border-t-slate-400 rounded-full animate-spin mr-2" />
              Chargement de l'échiquier...
            </div>
          )}
        </div>

        {/* Bandeau joueur du dessous */}
        {hasPlayers && (
          <div className="w-full max-w-[450px] xl:max-w-[500px] mt-1">
            {renderPlayerBadge('bottom')}
          </div>
        )}

        {/* Console de Navigation */}
        <div className="w-full max-w-[450px] xl:max-w-[500px] mt-4 flex flex-col gap-3">
          <div className="flex items-center justify-between bg-zinc-950/60 border border-slate-850 p-2.5 rounded-xl backdrop-blur-md">
            {/* Contrôles de base */}
            <div className="flex items-center gap-1">
              <button
                onClick={handleFirst}
                disabled={currentMoveIndex === -1}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/40 disabled:opacity-30 transition-all"
                title="Début de partie"
              >
                <ChevronsLeft className="w-5 h-5" />
              </button>
              <button
                onClick={handlePrev}
                disabled={currentMoveIndex === -1}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/40 disabled:opacity-30 transition-all"
                title="Coup précédent (Flèche Gauche)"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            </div>

            {/* Info coup actif */}
            <div className="text-center">
              <div className="text-xs font-bold text-slate-400 tracking-wider">
                {currentMoveIndex === -1 ? (
                  "POSITION INITIALE"
                ) : (
                  <>
                    COUP {moves[currentMoveIndex]?.moveNumber}{' '}
                    <span className="text-emerald-400 font-extrabold ml-1">
                      {moves[currentMoveIndex]?.color === 'w' ? 'BLANCS' : 'NOIRS'}
                    </span>
                  </>
                )}
              </div>
              {currentMoveIndex >= 0 && (
                <div className="text-xs font-black text-slate-200 mt-0.5">
                  Coup joué : {moves[currentMoveIndex]?.san}
                  {moves[currentMoveIndex]?.classification && (
                    <span className="ml-1.5 text-[10px] uppercase font-mono px-1.5 py-0.5 bg-zinc-900 border border-slate-850 rounded text-slate-400">
                      {moves[currentMoveIndex].classification}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Contrôles de base suite */}
            <div className="flex items-center gap-1">
              <button
                onClick={handleNext}
                disabled={currentMoveIndex === moves.length - 1}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/40 disabled:opacity-30 transition-all"
                title="Coup suivant (Flèche Droite)"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                onClick={handleLast}
                disabled={currentMoveIndex === moves.length - 1}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/40 disabled:opacity-30 transition-all"
                title="Fin de partie"
              >
                <ChevronsRight className="w-5 h-5" />
              </button>
              <div className="w-[1px] h-6 bg-slate-800 mx-1" />
              <button
                onClick={onFlipBoard}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/40 transition-all"
                title="Retourner l'échiquier"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Statut Stockfish */}
          <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono px-2">
            <span className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${isEngineReady ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
              Moteur : {isEngineReady ? 'Stockfish 10 Chargé' : "Initialisation..."}
            </span>
            <span className="flex items-center gap-1 select-none">
              <Info className="w-3 h-3 text-slate-600" />
              Utilisez les flèches ← et → pour naviguer.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
