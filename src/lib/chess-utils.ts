import { Chess } from 'chess.js';

export interface VerboseMove {
  moveNumber: number;
  san: string;          // ex: "e4", "Nf3"
  from: string;
  to: string;
  fenBefore: string;    // FEN avant ce coup
  fenAfter: string;     // FEN après ce coup
  color: 'w' | 'b';
}

export interface AnalyzedMove extends VerboseMove {
  evaluationBefore: number;  // Évaluation avant ce coup
  evaluationAfter: number;   // Évaluation après ce coup
  bestMove: string;          // Meilleur coup selon Stockfish (notation UCI, ex: "e2e4")
  classification: 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';
  mateIn?: number;           // Mat forcé en N coups (si applicable)
}

export interface PlayerStats {
  accuracy: number;
  best: number;
  good: number;
  inaccuracy: number;
  mistake: number;
  blunder: number;
}

export interface GameInfo {
  white: string;
  black: string;
  event: string;
  site: string;
  date: string;
  result: string;
  whiteElo?: string;
  blackElo?: string;
}

export interface GameAnalysisResult {
  moves: AnalyzedMove[];
  whiteStats: PlayerStats;
  blackStats: PlayerStats;
}

/**
 * Extrait les métadonnées (en-têtes) d'un PGN : joueurs, événement, date, résultat, Elo.
 */
export function parsePgnHeaders(pgn: string): GameInfo {
  const chess = new Chess();
  try {
    chess.loadPgn(pgn);
  } catch {
    // En cas d'échec, on tente quand même d'extraire les en-têtes par regex
  }
  const headers = chess.header();
  return {
    white: headers['White'] || '?',
    black: headers['Black'] || '?',
    event: headers['Event'] || '',
    site: headers['Site'] || '',
    date: headers['Date'] || '',
    result: headers['Result'] || '*',
    whiteElo: headers['WhiteElo'] || undefined,
    blackElo: headers['BlackElo'] || undefined,
  };
}

/**
 * Nettoie et parse le PGN pour renvoyer l'historique complet des coups avec les FEN correspondants.
 */
export function parsePgnToVerboseMoves(pgn: string): VerboseMove[] {
  const chess = new Chess();
  try {
    chess.loadPgn(pgn);
    if (chess.history().length === 0) {
      throw new Error('Format PGN invalide.');
    }
  } catch (e) {
    // Essai de chargement alternatif si c'est une liste de coups brute séparée par des espaces
    try {
      const cleanPgn = pgn
        .replace(/\{[^}]*\}/g, '') // Supprime les commentaires {}
        .replace(/\d+\./g, ' ')     // Supprime la numérotation des coups "1.", "2."
        .replace(/\s+/g, ' ')       // Compacte les espaces
        .trim();
        
      const tempChess = new Chess();
      const moves = cleanPgn.split(/\s+/).filter(m => m && !m.match(/^(1-0|0-1|1\/2-1\/2|\*)$/));
      
      for (const move of moves) {
        tempChess.move(move);
      }
      
      const history = tempChess.history({ verbose: true });
      const game = new Chess();
      return history.map((m, idx) => {
        const fenBefore = game.fen();
        game.move({ from: m.from, to: m.to, promotion: m.promotion });
        const fenAfter = game.fen();
        return {
          moveNumber: Math.floor(idx / 2) + 1,
          san: m.san,
          from: m.from,
          to: m.to,
          fenBefore,
          fenAfter,
          color: m.color,
        };
      });
    } catch (innerError) {
      throw new Error('Impossible de lire le PGN. Vérifiez que la notation est correcte.');
    }
  }

  const history = chess.history({ verbose: true });
  const verboseMoves: VerboseMove[] = [];
  const game = new Chess();

  history.forEach((m, idx) => {
    const fenBefore = game.fen();
    game.move({ from: m.from, to: m.to, promotion: m.promotion });
    const fenAfter = game.fen();
    
    verboseMoves.push({
      moveNumber: Math.floor(idx / 2) + 1,
      san: m.san,
      from: m.from,
      to: m.to,
      fenBefore,
      fenAfter,
      color: m.color,
    });
  });

  return verboseMoves;
}

/**
 * Classe un coup en comparant l'évaluation avant et après le coup joué.
 * Les blancs veulent maximiser le score, les noirs veulent le minimiser.
 */
export function classifyMove(
  evalBefore: number,
  evalAfter: number,
  isWhite: boolean,
  plyIndex: number = 20 // Par défaut hors ouverture
): 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder' {
  // Différence d'évaluation du point de vue du joueur actif
  const rawDiff = isWhite ? (evalBefore - evalAfter) : (evalAfter - evalBefore);

  // Tolérance pour l'ouverture : Stockfish fluctue beaucoup dans les premiers coups à faible profondeur.
  // Sur les sites comme Lichess/Chess.com, les coups d'ouverture standards sont considérés comme bons ou théoriques ("book").
  let tolerance = 0;
  if (plyIndex < 12) {
    // Les 6 premiers coups (12 demi-coups) : on pardonne une grosse fluctuation (ex: jouer d4)
    tolerance = 1.5; 
  } else if (plyIndex < 20) {
    // Coups 6 à 10 : tolérance moyenne
    tolerance = 0.5;
  }

  // On applique la tolérance
  const diff = Math.max(0, rawDiff - tolerance);

  // Si l'évaluation s'améliore ou bouge à peine, c'est le meilleur coup
  if (diff <= 0.1) return 'best';
  if (diff <= 0.5) return 'good';
  if (diff <= 1.0) return 'inaccuracy';
  if (diff <= 2.0) return 'mistake';
  return 'blunder';
}

/**
 * Convertit un score d'évaluation (pouvant inclure des mat forcés) en valeur numérique continue.
 * Utile pour comparer les écarts de manière cohérente.
 */
export function getNumericalScore(score: number, mateIn?: number): number {
  if (mateIn !== undefined) {
    // Si mat forcé, on simule un avantage écrasant
    // Mate en 1 => 99, Mate en 5 => 95, etc.
    return mateIn > 0 ? 100 - mateIn : -100 - mateIn;
  }
  return score;
}

/**
 * Calcule la précision globale d'un joueur à partir de la classification de ses coups.
 */
export function calculateAccuracy(stats: {
  best: number;
  good: number;
  inaccuracy: number;
  mistake: number;
  blunder: number;
}): number {
  const total = stats.best + stats.good + stats.inaccuracy + stats.mistake + stats.blunder;
  if (total === 0) return 100;

  // Calcul basé sur une moyenne pondérée de la précision de chaque coup
  // Barème inspiré des systèmes standards (Chess.com / Lichess)
  const score = (
    stats.best * 100 + 
    stats.good * 75 + 
    stats.inaccuracy * 40 + 
    stats.mistake * 10 + 
    stats.blunder * 0
  ) / total;
  
  return Math.min(100, Math.max(0, Math.round(score * 10) / 10));
}
