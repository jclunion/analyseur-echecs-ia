import { useState, useEffect, useRef, useCallback } from 'react';

export interface EngineEvaluation {
  score: number;   // en centipawns divisés par 100 (ex: 0.5 = 50cp)
  bestMove: string;
  mateIn?: number;
}

export const useStockfish = () => {
  const [isReady, setIsReady] = useState(false);
  const workerRef = useRef<Worker | null>(null);
  // Ref pour identifier le worker actif et ignorer les messages d'un ancien worker terminé
  const workerIdRef = useRef(0);

  useEffect(() => {
    // Incrémente l'ID pour invalider les callbacks de l'ancienne instance (StrictMode double-mount)
    const currentId = ++workerIdRef.current;

    // Chargement depuis /public pour éviter les problèmes CORS des Blob+CDN Workers
    const worker = new Worker('/stockfish.js');
    workerRef.current = worker;

    worker.postMessage('uci');
    worker.postMessage('isready');

    const handleInitMessage = (event: MessageEvent) => {
      if (typeof event.data !== 'string') return;
      // Ignore les messages si ce worker a déjà été remplacé (React StrictMode)
      if (workerIdRef.current !== currentId) return;
      if (event.data === 'readyok') {
        setIsReady(true);
      }
    };

    worker.addEventListener('message', handleInitMessage);

    worker.onerror = (e) => {
      if (workerIdRef.current !== currentId) return;
      console.warn('[Stockfish] Erreur du Worker :', e.message);
      setIsReady(false);
    };

    return () => {
      // Invalide l'ID pour que les handlers pendants soient ignorés
      workerIdRef.current++;
      setIsReady(false);
      worker.removeEventListener('message', handleInitMessage);
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const evaluatePosition = useCallback((
    fen: string,
    depth: number = 10
  ): Promise<EngineEvaluation> => {
    return new Promise((resolve) => {
      const worker = workerRef.current;

      // Si le worker n'existe pas ou n'est pas prêt, retourner une valeur neutre
      if (!worker) {
        return resolve({ score: 0, bestMove: '' });
      }

      // Arrête le calcul en cours avant de lancer le suivant
      worker.postMessage('stop');
      worker.postMessage(`position fen ${fen}`);
      worker.postMessage(`go depth ${depth}`);

      let latestScore = 0;
      let latestMateIn: number | undefined;
      let latestBestMove = '';

      // Timeout de sécurité : si le worker ne répond pas dans les 30s, on résout quand même
      const safetyTimeout = setTimeout(() => {
        worker.removeEventListener('message', handleMessage);
        resolve({ score: latestScore, bestMove: latestBestMove, mateIn: latestMateIn });
      }, 30_000);

      const handleMessage = (event: MessageEvent) => {
        if (typeof event.data !== 'string') return;
        const line = event.data as string;

        if (line.startsWith('info depth')) {
          const cpMatch = line.match(/score cp (-?\d+)/);
          const mateMatch = line.match(/score mate (-?\d+)/);
          const pvMatch = line.match(/ pv\s+([a-h][1-8][a-h][1-8][qrbn]?)/);

          if (cpMatch) latestScore = parseInt(cpMatch[1], 10) / 100;
          if (mateMatch) latestMateIn = parseInt(mateMatch[1], 10);
          if (pvMatch) latestBestMove = pvMatch[1];
        }

        if (line.startsWith('bestmove')) {
          clearTimeout(safetyTimeout);
          worker.removeEventListener('message', handleMessage);

          const parts = line.split(' ');
          // "bestmove (none)" arrive quand on envoie stop — on garde la dernière valeur connue
          const finalBestMove =
            parts[1] && parts[1] !== '(none)' ? parts[1] : latestBestMove;

          resolve({ score: latestScore, bestMove: finalBestMove, mateIn: latestMateIn });
        }
      };

      worker.addEventListener('message', handleMessage);
    });
  }, []);

  return { isReady, evaluatePosition };
};
