import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { GameAnalysisResult, AnalyzedMove } from '@/lib/chess-utils';
import { AiReportResponse } from '@/lib/openai';
import { Sparkles, Trophy, Brain, Award, Zap, AlertTriangle, ShieldCheck } from 'lucide-react';
import confetti from 'canvas-confetti';

interface AnalysisSummaryProps {
  analysis: GameAnalysisResult;
  onJumpToMove: (index: number) => void;
}

export const AnalysisSummary: React.FC<AnalysisSummaryProps> = ({
  analysis,
  onJumpToMove,
}) => {
  const [report, setReport] = useState<AiReportResponse | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('stats');

  const { whiteStats, blackStats, moves } = analysis;

  // Récupère les moments clés (gaffes et erreurs majeures ou gros écarts de FEN)
  const getCriticalMoments = (): AnalyzedMove[] => {
    return moves.filter(
      (m) => m.classification === 'blunder' || m.classification === 'mistake'
    );
  };

  const criticalMoments = getCriticalMoments();

  // Déclenche une pluie de confettis pour célébrer une précision excellente
  const triggerConfetti = () => {
    const duration = 2.5 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 };

    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    const interval: any = setInterval(() => {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
    }, 250);
  };

  // Lance l'analyse IA via l'API route
  const handleGenerateAiReport = async () => {
    setIsGenerating(true);
    setApiError(null);

    // Formate les moments critiques pour l'IA
    const formattedMoments = criticalMoments.slice(0, 5).map((m) => {
      // Trouver l'indice du coup pour le lier dans l'UI
      const moveIdx = moves.findIndex((x) => x.fenAfter === m.fenAfter);
      return {
        moveNumber: m.moveNumber,
        color: m.color,
        san: m.san,
        classification: m.classification,
        evalBefore: m.evaluationBefore,
        evalAfter: m.evaluationAfter,
        bestMove: m.bestMove,
        index: moveIdx,
      };
    });

    try {
      const response = await fetch('/api/analyze-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accuracyWhite: whiteStats.accuracy,
          accuracyBlack: blackStats.accuracy,
          statsWhite: {
            best: whiteStats.best,
            good: whiteStats.good,
            inaccuracy: whiteStats.inaccuracy,
            mistake: whiteStats.mistake,
            blunder: whiteStats.blunder,
          },
          statsBlack: {
            best: blackStats.best,
            good: blackStats.good,
            inaccuracy: blackStats.inaccuracy,
            mistake: blackStats.mistake,
            blunder: blackStats.blunder,
          },
          criticalMoments: formattedMoments,
        }),
      });

      if (!response.ok) {
        throw new Error('Erreur HTTP lors de la génération du rapport.');
      }

      const reportData = (await response.json()) as AiReportResponse;
      setReport(reportData);
      // Basculer automatiquement vers l'onglet Rapport Entraîneur
      setActiveTab('coach');

      // Célébrer si un joueur a plus de 88% d'exactitude
      if (whiteStats.accuracy >= 88 || blackStats.accuracy >= 88) {
        triggerConfetti();
      }
    } catch (err: any) {
      console.error(err);
      setApiError("Une erreur de communication avec l'API IA s'est produite.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Calcule la couleur de la précision
  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 85) return 'text-emerald-400 stroke-emerald-500';
    if (accuracy >= 70) return 'text-yellow-400 stroke-yellow-500';
    return 'text-red-400 stroke-red-500';
  };

  // Rendu des ronds de progression SVG (Radial Progress)
  const renderRadialProgress = (accuracy: number, label: string, color: string) => {
    const radius = 45;
    const strokeWidth = 8;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (accuracy / 100) * circumference;

    return (
      <div className="flex flex-col items-center space-y-2 p-3 bg-zinc-900/40 rounded-2xl border border-slate-800/40 shadow-inner">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{label}</span>
        <div className="relative w-28 h-28 flex items-center justify-center">
          {/* Cercle d'arrière-plan */}
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="56"
              cy="56"
              r={radius}
              className="stroke-slate-800 fill-none"
              strokeWidth={strokeWidth}
            />
            {/* Cercle de progression */}
            <circle
              cx="56"
              cy="56"
              r={radius}
              className={`fill-none transition-all duration-1000 ease-out ${color}`}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
            />
          </svg>
          {/* Texte central */}
          <div className="absolute flex flex-col items-center">
            <span className="text-xl font-black text-slate-100">{accuracy}%</span>
            <span className="text-[10px] text-slate-500 font-bold">PRÉCISION</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Card className="border-slate-800 bg-zinc-950/40 backdrop-blur-md shadow-2xl relative overflow-hidden">
      <CardHeader className="pb-3 border-b border-slate-900 bg-zinc-900/40 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-xl font-extrabold text-slate-100">
            <Brain className="w-5 h-5 text-emerald-400" />
            Tableau de Bord de l'Analyse
          </CardTitle>
          <CardDescription className="text-slate-400">
            Synthèse de la partie, moments décisifs et compte-rendu d'entraînement IA.
          </CardDescription>
        </div>

        {/* Bouton Générer IA ou Statut du rapport */}
        {!report && (
          <Button
            onClick={handleGenerateAiReport}
            disabled={isGenerating}
            className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-slate-100 font-black shadow-lg shadow-emerald-950/30 rounded-xl px-5 transition-all duration-300"
          >
            {isGenerating ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-slate-100 border-t-transparent rounded-full animate-spin" />
                Génération IA...
              </span>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Générer le Rapport IA
              </>
            )}
          </Button>
        )}
      </CardHeader>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full bg-zinc-900/40 border-b border-slate-800 rounded-none h-11 grid grid-cols-3">
          <TabsTrigger
            value="stats"
            className="text-xs font-bold uppercase tracking-wider text-slate-400 data-[state=active]:bg-zinc-900 data-[state=active]:text-emerald-400"
          >
            <Trophy className="w-3.5 h-3.5 mr-1.5" /> Statistiques
          </TabsTrigger>
          <TabsTrigger
            value="moments"
            className="text-xs font-bold uppercase tracking-wider text-slate-400 data-[state=active]:bg-zinc-900 data-[state=active]:text-emerald-400"
          >
            <Zap className="w-3.5 h-3.5 mr-1.5" /> Moments Clés
          </TabsTrigger>
          <TabsTrigger
            value="coach"
            className="text-xs font-bold uppercase tracking-wider text-slate-400 data-[state=active]:bg-zinc-900 data-[state=active]:text-emerald-400"
          >
            <Brain className="w-3.5 h-3.5 mr-1.5" /> Rapport Entraîneur
          </TabsTrigger>
        </TabsList>

        <CardContent className="pt-6">
          {/* TAB 1: STATISTIQUES GLOBALES */}
          <TabsContent value="stats" className="mt-0 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {renderRadialProgress(
                whiteStats.accuracy,
                "Joueur Blanc",
                getAccuracyColor(whiteStats.accuracy)
              )}
              {renderRadialProgress(
                blackStats.accuracy,
                "Joueur Noir",
                getAccuracyColor(blackStats.accuracy)
              )}
            </div>

            {/* Comparatif des classifications de coups */}
            <div className="bg-zinc-900/30 rounded-2xl border border-slate-850 p-4 space-y-3">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                Classification des Coups
              </h4>

              <div className="space-y-2 text-sm">
                {/* Ligne Excellent */}
                <div className="grid grid-cols-12 items-center gap-2 py-1">
                  <div className="col-span-4 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/20" />
                    <span className="font-semibold text-slate-300 text-xs">Excellents</span>
                  </div>
                  <div className="col-span-3 text-center text-xs font-bold text-slate-200">
                    {whiteStats.best}
                  </div>
                  <div className="col-span-2 text-center text-slate-500 font-mono text-xs">vs</div>
                  <div className="col-span-3 text-center text-xs font-bold text-slate-200">
                    {blackStats.best}
                  </div>
                </div>

                <Separator className="bg-slate-900" />

                {/* Ligne Bon coup */}
                <div className="grid grid-cols-12 items-center gap-2 py-1">
                  <div className="col-span-4 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-teal-400" />
                    <span className="font-semibold text-slate-300 text-xs">Bons</span>
                  </div>
                  <div className="col-span-3 text-center text-xs font-bold text-slate-200">
                    {whiteStats.good}
                  </div>
                  <div className="col-span-2 text-center text-slate-500 font-mono text-xs">vs</div>
                  <div className="col-span-3 text-center text-xs font-bold text-slate-200">
                    {blackStats.good}
                  </div>
                </div>

                <Separator className="bg-slate-900" />

                {/* Ligne Imprécision */}
                <div className="grid grid-cols-12 items-center gap-2 py-1">
                  <div className="col-span-4 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                    <span className="font-semibold text-slate-300 text-xs">Imprécisions</span>
                  </div>
                  <div className="col-span-3 text-center text-xs font-bold text-yellow-400">
                    {whiteStats.inaccuracy}
                  </div>
                  <div className="col-span-2 text-center text-slate-500 font-mono text-xs">vs</div>
                  <div className="col-span-3 text-center text-xs font-bold text-yellow-400">
                    {blackStats.inaccuracy}
                  </div>
                </div>

                <Separator className="bg-slate-900" />

                {/* Ligne Erreurs */}
                <div className="grid grid-cols-12 items-center gap-2 py-1">
                  <div className="col-span-4 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                    <span className="font-semibold text-slate-300 text-xs">Erreurs</span>
                  </div>
                  <div className="col-span-3 text-center text-xs font-bold text-orange-400">
                    {whiteStats.mistake}
                  </div>
                  <div className="col-span-2 text-center text-slate-500 font-mono text-xs">vs</div>
                  <div className="col-span-3 text-center text-xs font-bold text-orange-400">
                    {blackStats.mistake}
                  </div>
                </div>

                <Separator className="bg-slate-900" />

                {/* Ligne Gaffes */}
                <div className="grid grid-cols-12 items-center gap-2 py-1">
                  <div className="col-span-4 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-650 animate-pulse" />
                    <span className="font-semibold text-slate-300 text-xs">Gaffes 🔴</span>
                  </div>
                  <div className="col-span-3 text-center text-xs font-bold text-red-500">
                    {whiteStats.blunder}
                  </div>
                  <div className="col-span-2 text-center text-slate-500 font-mono text-xs">vs</div>
                  <div className="col-span-3 text-center text-xs font-bold text-red-500">
                    {blackStats.blunder}
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: MOMENTS CLÉS */}
          <TabsContent value="moments" className="mt-0 space-y-4">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Points de Rupture Tactiques
            </h4>

            {criticalMoments.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 bg-zinc-900/30 border border-dashed border-slate-800 rounded-2xl text-slate-400">
                <ShieldCheck className="w-8 h-8 text-emerald-500 mb-2" />
                <span className="text-sm font-semibold">Une partie d'une propreté exceptionnelle !</span>
                <span className="text-xs text-slate-500 mt-1">Aucune gaffe ni erreur majeure n'a été détectée.</span>
              </div>
            ) : (
              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {criticalMoments.map((m, idx) => {
                  const isWhite = m.color === 'w';
                  const index = moves.findIndex((x) => x.fenAfter === m.fenAfter);
                  const isBlunder = m.classification === 'blunder';

                  return (
                    <div
                      key={idx}
                      onClick={() => onJumpToMove(index)}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border cursor-pointer hover:scale-[1.01] transition-all select-none ${
                        isBlunder
                          ? 'border-red-950/40 bg-red-950/5 hover:bg-red-950/10'
                          : 'border-orange-950/40 bg-orange-950/5 hover:bg-orange-950/10'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5">
                          {isBlunder ? (
                            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-red-650 text-white font-extrabold text-[10px] shadow-md shadow-red-500/20">
                              ??
                            </span>
                          ) : (
                            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-orange-500 text-white font-extrabold text-[10px] shadow-md shadow-orange-500/20">
                              ?
                            </span>
                          )}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-slate-100 uppercase">
                              Coup {m.moveNumber} - {isWhite ? 'Blancs' : 'Noirs'}
                            </span>
                            <Badge className="font-extrabold text-[9px] px-1.5 py-0 bg-zinc-900 border-slate-800 text-slate-300">
                              {m.san}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">
                            L'évaluation chute de{' '}
                            <span className="font-bold text-slate-300">
                              {Math.abs(m.evaluationBefore - m.evaluationAfter).toFixed(2)}
                            </span>{' '}
                            points.
                          </p>
                        </div>
                      </div>

                      <div className="mt-2 sm:mt-0 flex items-center justify-between sm:justify-end gap-3 text-right">
                        <div className="text-left sm:text-right font-mono text-[10px]">
                          <div className="text-slate-500">Meilleure ligne :</div>
                          <div className="text-emerald-400 font-bold">{m.bestMove}</div>
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 hover:text-slate-300 border border-slate-900 bg-zinc-900/50 hover:bg-zinc-800 rounded px-2 py-1">
                          Voir coup
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* TAB 3: RAPPORT ENTRAÎNEUR IA */}
          <TabsContent value="coach" className="mt-0 space-y-4">
            {!report ? (
              <div className="flex flex-col items-center justify-center p-12 bg-zinc-900/30 border border-dashed border-slate-800 rounded-2xl text-center">
                <Brain className="w-10 h-10 text-slate-600 mb-3 animate-pulse" />
                <h5 className="text-sm font-extrabold text-slate-300">
                  Rapport du Grand Maître IA non généré
                </h5>
                <p className="text-xs text-slate-500 max-w-sm mt-1 mb-4">
                  Cliquez sur le bouton pour analyser la partie et recevoir les conseils personnalisés d'un entraîneur professionnel FIDE.
                </p>
                <Button
                  onClick={handleGenerateAiReport}
                  disabled={isGenerating}
                  className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-slate-100 font-bold shadow-md rounded-xl transition-all"
                >
                  {isGenerating ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-slate-100 border-t-transparent rounded-full animate-spin" />
                      Génération en cours...
                    </span>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Lancer le Diagnostic IA
                    </>
                  )}
                </Button>
                {apiError && (
                  <p className="text-red-500 text-xs font-medium mt-3">{apiError}</p>
                )}
              </div>
            ) : (
              <div className="space-y-4 max-h-[380px] overflow-y-auto pr-2">
                {/* Badge Offline Indicator — message précis selon la raison */}
                {report.isFallback && (() => {
                  const reason = report.fallbackReason;
                  if (reason === 'no_key') {
                    return (
                      <div className="flex flex-col gap-1 px-3 py-2.5 bg-blue-950/20 border border-blue-900/40 text-blue-300 text-[10px] font-bold rounded-xl select-none">
                        <span className="flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          Analyse locale — aucune clé API OpenAI configurée.
                        </span>
                        <span className="text-blue-400/70 font-normal pl-5">
                          Ajoutez <code className="bg-blue-900/30 px-1 rounded">CHESS_OPENAI_KEY=sk-...</code> dans un fichier <code className="bg-blue-900/30 px-1 rounded">.env.local</code> pour activer le vrai diagnostic IA.
                        </span>
                      </div>
                    );
                  }
                  if (reason === 'invalid_key') {
                    return (
                      <div className="flex flex-col gap-1 px-3 py-2.5 bg-orange-950/20 border border-orange-900/40 text-orange-300 text-[10px] font-bold rounded-xl select-none">
                        <span className="flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                          Clé API OpenAI invalide ou révoquée (401 Unauthorized).
                        </span>
                        <span className="text-orange-400/70 font-normal pl-5">
                          Générez une nouvelle clé sur{' '}
                          <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="underline hover:text-orange-200 transition-colors">
                            platform.openai.com/api-keys
                          </a>{' '}
                          et mettez à jour votre fichier <code className="bg-orange-900/30 px-1 rounded">.env.local</code>.
                        </span>
                      </div>
                    );
                  }
                  if (reason === 'forbidden_model') {
                    return (
                      <div className="flex flex-col gap-1 px-3 py-2.5 bg-red-950/20 border border-red-900/40 text-red-300 text-[10px] font-bold rounded-xl select-none">
                        <span className="flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                          Modèle OpenAI non autorisé (403 Forbidden).
                        </span>
                        <span className="text-red-400/70 font-normal pl-5">
                          Votre clé API est valide, mais elle n'a pas accès au modèle demandé. Soit le modèle n'existe pas, soit votre compte n'a pas les droits nécessaires. L'analyse est repassée en mode local.
                        </span>
                      </div>
                    );
                  }
                  // api_error ou autre
                  return (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-yellow-950/20 border border-yellow-950/40 text-yellow-400 text-[10px] font-bold rounded-xl select-none">
                      <AlertTriangle className="w-3.5 h-3.5" /> Analyse générée localement — erreur de communication avec l'API OpenAI.
                    </div>
                  );
                })()}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Style de Jeu */}
                  <div className="bg-zinc-900/40 rounded-2xl border border-slate-800/40 p-4 space-y-2">
                    <h5 className="text-xs font-black uppercase text-emerald-400 tracking-wider flex items-center gap-1.5">
                      <Award className="w-4 h-4" /> Style et Philosophie
                    </h5>
                    <p className="text-xs leading-relaxed text-slate-300 font-medium whitespace-pre-line">
                      {report.styleAnalysis}
                    </p>
                  </div>

                  {/* Conseils d'Entraînement */}
                  <div className="bg-zinc-900/40 rounded-2xl border border-slate-800/40 p-4 space-y-2">
                    <h5 className="text-xs font-black uppercase text-emerald-400 tracking-wider flex items-center gap-1.5">
                      <Brain className="w-4 h-4" /> Axes d'Amélioration
                    </h5>
                    <p className="text-xs leading-relaxed text-slate-300 font-medium whitespace-pre-line">
                      {report.improvementAdvice}
                    </p>
                  </div>
                </div>

                {/* Tournant Décisif */}
                <div className="bg-zinc-900/40 rounded-2xl border border-slate-800/40 p-4 space-y-2">
                  <h5 className="text-xs font-black uppercase text-emerald-400 tracking-wider flex items-center gap-1.5">
                    <Zap className="w-4 h-4" /> Moments Critiques et Décisions
                  </h5>
                  <p className="text-xs leading-relaxed text-slate-300 font-medium whitespace-pre-line">
                    {report.criticalMomentText}
                  </p>
                </div>
              </div>
            )}
          </TabsContent>
        </CardContent>
      </Tabs>
    </Card>
  );
};
