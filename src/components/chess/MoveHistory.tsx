import React, { useEffect, useRef } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Play, Square } from 'lucide-react';

export interface DisplayMove {
  moveNumber: number;
  san: string;
  color: 'w' | 'b';
  classification?: 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';
}

interface MoveHistoryProps {
  moves: DisplayMove[];
  currentMoveIndex: number; // -1 pour la position initiale, 0 pour le premier coup, etc.
  onSelectMove: (index: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
}

export const MoveHistory: React.FC<MoveHistoryProps> = ({
  moves,
  currentMoveIndex,
  onSelectMove,
  isPlaying,
  onTogglePlay,
}) => {
  const activeMoveRef = useRef<HTMLButtonElement | null>(null);

  // Fait défiler automatiquement l'historique vers le coup sélectionné
  useEffect(() => {
    if (activeMoveRef.current) {
      activeMoveRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [currentMoveIndex]);

  // Regroupe les coups par paire (tour complet)
  const renderTurns = () => {
    const turns: React.ReactNode[] = [];
    const totalMoves = moves.length;

    for (let i = 0; i < totalMoves; i += 2) {
      const turnNum = Math.floor(i / 2) + 1;
      const whiteMove = moves[i];
      const blackMove = moves[i + 1];

      const whiteIndex = i;
      const blackIndex = i + 1;

      const isWhiteActive = currentMoveIndex === whiteIndex;
      const isBlackActive = currentMoveIndex === blackIndex;

      turns.push(
        <div
          key={turnNum}
          className="grid grid-cols-12 gap-1 py-1 px-3 items-center text-sm border-b border-slate-900 hover:bg-slate-900/30 transition-colors"
        >
          {/* Numéro du tour */}
          <div className="col-span-2 font-mono text-slate-500 font-bold">
            {turnNum}.
          </div>

          {/* Coup des Blancs */}
          <div className="col-span-5 flex items-center justify-between">
            <button
              ref={isWhiteActive ? activeMoveRef : null}
              onClick={() => onSelectMove(whiteIndex)}
              className={`w-full text-left px-2 py-1 rounded font-medium transition-all ${
                isWhiteActive
                  ? 'bg-slate-100 text-slate-900 font-extrabold shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-slate-100'
              }`}
            >
              <span className="font-mono">{whiteMove.san}</span>
              {getClassificationDot(whiteMove.classification)}
            </button>
          </div>

          {/* Coup des Noirs */}
          <div className="col-span-5 flex items-center justify-between">
            {blackMove ? (
              <button
                ref={isBlackActive ? activeMoveRef : null}
                onClick={() => onSelectMove(blackIndex)}
                className={`w-full text-left px-2 py-1 rounded font-medium transition-all ${
                  isBlackActive
                    ? 'bg-slate-100 text-slate-900 font-extrabold shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-slate-100'
                }`}
              >
                <span className="font-mono">{blackMove.san}</span>
                {getClassificationDot(blackMove.classification)}
              </button>
            ) : (
              <span className="text-slate-700 font-mono px-2 py-1">-</span>
            )}
          </div>
        </div>
      );
    }

    return turns;
  };

  const getClassificationDot = (classification?: string) => {
    if (!classification) return null;
    let colorClass = '';
    let titleText = '';

    switch (classification) {
      case 'best':
        colorClass = 'bg-emerald-500';
        titleText = 'Excellent (Meilleur coup)';
        break;
      case 'good':
        colorClass = 'bg-teal-400';
        titleText = 'Bon coup';
        break;
      case 'inaccuracy':
        colorClass = 'bg-yellow-400';
        titleText = 'Imprécision';
        break;
      case 'mistake':
        colorClass = 'bg-orange-500';
        titleText = 'Erreur';
        break;
      case 'blunder':
        colorClass = 'bg-red-600 animate-pulse';
        titleText = 'Gaffe 🔴';
        break;
      default:
        return null;
    }

    return (
      <span
        className={`inline-block w-2 h-2 rounded-full ml-2 ${colorClass}`}
        title={titleText}
      />
    );
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950/40 rounded-xl border border-slate-800 shadow-xl overflow-hidden backdrop-blur-md">
      {/* En-tête */}
      <div className="flex items-center justify-between px-4 py-3 bg-zinc-900/60 border-b border-slate-800">
        <h3 className="font-bold text-sm tracking-wide text-slate-300 uppercase">
          Historique des Coups
        </h3>
        
        {moves.length > 0 && (
          <button
            onClick={onTogglePlay}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all border ${
              isPlaying
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
            }`}
          >
            {isPlaying ? (
              <>
                <Square className="w-3 h-3 fill-current" /> Pause
              </>
            ) : (
              <>
                <Play className="w-3 h-3 fill-current" /> Lecture auto
              </>
            )}
          </button>
        )}
      </div>

      {/* Légende rapide */}
      {moves.some(m => m.classification) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2 bg-zinc-900/30 border-b border-slate-800 text-[10px] text-slate-400 select-none">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Excellent
          </span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400" /> Bon
          </span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-yellow-400" /> Imprécision
          </span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-orange-500" /> Erreur
          </span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-red-600" /> Gaffe
          </span>
        </div>
      )}

      {/* Liste des coups */}
      <ScrollArea className="flex-1 h-[280px] md:h-[350px]">
        {moves.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[280px] text-slate-500 text-sm p-4 text-center">
            <span className="italic">Aucun coup joué.</span>
            <span className="text-xs text-slate-600 mt-1">Saisissez un PGN ci-dessous pour démarrer l'analyse.</span>
          </div>
        ) : (
          <div className="py-2">{renderTurns()}</div>
        )}
      </ScrollArea>

      {/* Pied de page informatif */}
      <div className="px-4 py-2 bg-zinc-900/40 border-t border-slate-900 text-right text-[10px] text-slate-500 font-mono">
        Total: {moves.length} coups ({Math.ceil(moves.length / 2)} tours)
      </div>
    </div>
  );
};
