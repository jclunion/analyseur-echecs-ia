import React, { useState, useRef } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Upload, Flame, Sparkles, BookOpen, AlertCircle } from 'lucide-react';

interface PgnInputFormProps {
  onAnalyze: (pgn: string) => void;
  isLoading: boolean;
  error: string | null;
}

// Parties PGN pré-remplies pour faciliter les tests
const PRESET_GAMES = {
  scholar: `[Event "Partie Amicale"]
[Site "Paris, FRA"]
[Date "2026.05.26"]
[Round "1"]
[White "Débutant Blanc"]
[Black "Débutant Noir"]
[Result "1-0"]

1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0`,

  opera: `[Event "Paris Opera"]
[Site "Paris FRA"]
[Date "1858.11.02"]
[Round "1"]
[White "Paul Morphy"]
[Black "Duke Karl / Count Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`,

  kasparov: `[Event "Linares"]
[Site "Linares ESP"]
[Date "1993.03.02"]
[Round "6"]
[White "Garry Kasparov"]
[Black "Anatoly Karpov"]
[Result "1-0"]

1. d4 Nf6 2. c4 e6 3. Nf3 b6 4. a3 Bb7 5. Nc3 d5 6. cxd5 Nxd5 7. e3 g6 8. Bb5+ c6 9. Bc4 Bg7 10. e4 Nxc3 11. bxc3 c5 12. Bg5 Qd6 13. e5 Qd7 14. O-O O-O 15. Qd3 Nc6 16. Rad1 Na5 17. Ba2 Qa4 18. d5 exd5 19. Bxd5 Bxd5 20. Qxd5 Qc4 21. Rfe1 Qxd5 22. Rxd5 Nc4 23. a4 h6 24. Bf6 Bxf6 25. exf6 Rfd8 26. Red1 Rxd5 27. Rxd5 Re8 28. h4 Re6 29. Rd8+ Kh7 30. Rd7 Rxf6 31. Rxa7 Kg7 32. Kf1 Re6 33. g3 Kf6 34. Rd7 Rd6 35. Rc7 Ke6 36. Ke2 f6 37. h5 gxh5 38. Rh7 Rd8 39. Rxh6 Ra8 40. Rxh5 Rxa4 41. g4 Ra2+ 42. Kd3 Nb2+ 43. Ke4 Nd1 44. g5 Nxf2+ 45. Kf4 Ra4+ 46. Ke3 Nd1+ 47. Kd2 Nf2 48. gxf6 Ne4+ 49. Kd3 Nxf6 50. Rh6 Ra3 51. Ng5+ Kf5 52. Nf7 Rxc3+ 53. Kxc3 1-0`
};

export const PgnInputForm: React.FC<PgnInputFormProps> = ({
  onAnalyze,
  isLoading,
  error,
}) => {
  const [pgnText, setPgnText] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pgnText.trim()) {
      onAnalyze(pgnText);
    }
  };

  const handleLoadPreset = (key: keyof typeof PRESET_GAMES) => {
    setPgnText(PRESET_GAMES[key]);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text === 'string') {
        setPgnText(text);
      }
    };
    reader.readAsText(file);
  };

  return (
    <Card className="border-slate-800 bg-zinc-950/40 backdrop-blur-md shadow-2xl relative overflow-hidden group">
      {/* Effet visuel brillant au survol */}
      <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-teal-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />

      <CardHeader className="pb-3 border-b border-slate-900 bg-zinc-900/40">
        <CardTitle className="flex items-center gap-2 text-xl font-extrabold text-slate-100">
          <BookOpen className="w-5 h-5 text-emerald-400" />
          Importer une Partie (PGN)
        </CardTitle>
        <CardDescription className="text-slate-400">
          Collez le texte PGN de votre partie ou importez un fichier.
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5 space-y-4">
        {/* Raccourcis de chargement rapide */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-wide">
            Parties exemples
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleLoadPreset('scholar')}
              className="text-xs bg-zinc-900 hover:bg-zinc-800 border-slate-800 hover:text-slate-200 gap-1"
            >
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              Mat du Berger (Rapide)
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleLoadPreset('opera')}
              className="text-xs bg-zinc-900 hover:bg-zinc-800 border-slate-800 hover:text-slate-200 gap-1"
            >
              <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
              L'Opéra de Paul Morphy
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleLoadPreset('kasparov')}
              className="text-xs bg-zinc-900 hover:bg-zinc-800 border-slate-800 hover:text-slate-200 gap-1"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              Kasparov vs Karpov (1993)
            </Button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Textarea
              value={pgnText}
              onChange={(e) => setPgnText(e.target.value)}
              placeholder="Ex: 1. e4 e5 2. Nf3 Nc6 3. Bb5 a6..."
              className="min-h-[140px] md:min-h-[180px] font-mono text-sm border-slate-800 bg-zinc-950/80 text-slate-200 focus-visible:ring-emerald-500/50 resize-y p-4 rounded-xl shadow-inner placeholder:text-slate-600 placeholder:italic"
            />
            {/* Input fichier caché */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".pgn"
              className="hidden"
            />
          </div>

          {error && (
            <Alert variant="destructive" className="border-red-950/40 bg-red-950/10 text-red-400 rounded-xl">
              <AlertCircle className="h-4 w-4 text-red-500" />
              <AlertTitle className="font-extrabold tracking-wide uppercase text-[10px]">
                Erreur de parsing
              </AlertTitle>
              <AlertDescription className="text-xs font-medium">
                {error}
              </AlertDescription>
            </Alert>
          )}

          <div className="flex gap-2">
            {/* Bouton Fichier */}
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="bg-zinc-900 border-slate-800 text-slate-400 hover:bg-zinc-800 hover:text-slate-200 rounded-xl"
            >
              <Upload className="w-4 h-4 mr-2" />
              Fichier .pgn
            </Button>

            {/* Bouton Analyser principal */}
            <Button
              type="submit"
              disabled={isLoading || !pgnText.trim()}
              className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-slate-100 font-extrabold shadow-lg shadow-emerald-950/20 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all duration-300 transform active:scale-95"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-slate-100 border-t-transparent rounded-full animate-spin" />
                  Analyse en cours...
                </span>
              ) : (
                "Lancer l'Analyse IA"
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
