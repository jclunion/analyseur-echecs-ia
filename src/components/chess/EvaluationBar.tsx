import React from 'react';

interface EvaluationBarProps {
  score: number;       // Score centipawn actuel (positif pour blanc, négatif pour noir)
  mateIn?: number;     // Coups avant mat (si applicable)
  isFlipped?: boolean; // True si le joueur noir est en bas
}

export const EvaluationBar: React.FC<EvaluationBarProps> = ({
  score,
  mateIn,
  isFlipped = false,
}) => {
  // Calcul du pourcentage de la barre pour les Blancs
  const getWhitePercentage = () => {
    if (mateIn !== undefined) {
      return mateIn > 0 ? 100 : 0;
    }
    // Sigmoïde fluide pour l'évaluation : 100 / (1 + e^(-0.35 * score))
    const percentage = 100 / (1 + Math.exp(-0.35 * score));
    return Math.min(97, Math.max(3, percentage)); // Conserve une petite marge visuelle
  };

  const whitePercent = getWhitePercentage();
  const blackPercent = 100 - whitePercent;

  // Détermine la valeur à afficher
  const getDisplayText = () => {
    if (mateIn !== undefined) {
      return `M${Math.abs(mateIn)}`;
    }
    const sign = score > 0 ? '+' : '';
    return `${sign}${score.toFixed(1)}`;
  };

  const displayText = getDisplayText();
  const isWhiteAdvantage = mateIn !== undefined ? mateIn > 0 : score >= 0;

  // L'affichage de l'évaluation dépend de qui a l'avantage
  // Pour un rendu de style Chess.com, la barre est verticale.
  // Par défaut, le Noir est en haut et le Blanc en bas.
  // Si flipped = true, le Blanc est en haut et le Noir en bas.
  const topPercent = isFlipped ? whitePercent : blackPercent;
  const bottomPercent = isFlipped ? blackPercent : whitePercent;

  const topColor = isFlipped ? 'bg-slate-100 text-slate-900' : 'bg-zinc-950 text-slate-100';
  const bottomColor = isFlipped ? 'bg-zinc-950 text-slate-100' : 'bg-slate-100 text-slate-900';

  // Position du texte d'évaluation
  // S'il est à l'avantage des Blancs et flipped=false (Blancs en bas) -> afficher en bas
  // S'il est à l'avantage des Noirs et flipped=false (Noirs en haut) -> afficher en haut
  const showTextAtTop = isFlipped ? isWhiteAdvantage : !isWhiteAdvantage;

  return (
    <div className="relative w-8 md:w-10 h-full flex flex-col rounded-lg overflow-hidden border border-slate-800 shadow-2xl bg-zinc-900 select-none">
      {/* Partie supérieure de la barre */}
      <div
        className={`w-full transition-all duration-700 ease-out flex items-center justify-center font-bold text-xs ${topColor}`}
        style={{ height: `${topPercent}%` }}
      >
        {showTextAtTop && (
          <span className="transform rotate-0 font-extrabold tracking-tight">
            {displayText}
          </span>
        )}
      </div>

      {/* Séparateur fluide */}
      <div className="h-[2px] bg-slate-400 w-full opacity-30 z-10" />

      {/* Partie inférieure de la barre */}
      <div
        className={`w-full transition-all duration-700 ease-out flex items-center justify-center font-bold text-xs ${bottomColor}`}
        style={{ height: `${bottomPercent}%` }}
      >
        {!showTextAtTop && (
          <span className="transform rotate-0 font-extrabold tracking-tight">
            {displayText}
          </span>
        )}
      </div>
    </div>
  );
};
