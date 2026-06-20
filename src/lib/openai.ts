export interface ReportAnalysisInput {
  pgn?: string;
  accuracyWhite: number;
  accuracyBlack: number;
  statsWhite: { best: number; good: number; inaccuracy: number; mistake: number; blunder: number };
  statsBlack: { best: number; good: number; inaccuracy: number; mistake: number; blunder: number };
  criticalMoments: Array<{
    moveNumber: number;
    color: 'w' | 'b';
    san: string;
    classification: string;
    evalBefore: number;
    evalAfter: number;
    bestMove: string;
  }>;
}

export interface AiReportResponse {
  styleAnalysis: string;
  criticalMomentText: string;
  improvementAdvice: string;
  isFallback: boolean;
  fallbackReason?: 'no_key' | 'invalid_key' | 'forbidden_model' | 'api_error' | 'none';
}

/**
 * Génère un rapport d'analyse sous forme d'Entraîneur d'Échecs de haut niveau.
 * Tente d'utiliser OpenAI si la clé API est fournie dans l'environnement,
 * sinon utilise un fallback algorithmique local très détaillé en français.
 */
export async function generateAnalysisReport(data: ReportAnalysisInput): Promise<AiReportResponse> {
  // On lit d'abord CHESS_OPENAI_KEY pour contourner la variable système globale si elle gêne
  const rawKey = process.env.CHESS_OPENAI_KEY || process.env.OPENAI_API_KEY || '';
  const apiKey = rawKey.replace(/^["']|["']$/g, '').trim();

  // Une clé OpenAI valide commence toujours par "sk-"
  // Les autres formats (ex: nvapi-..., vide) sont ignorés → fallback local immédiat
  if (!apiKey || !apiKey.startsWith('sk-')) {
    const fallback = generateLocalFallbackReport(data);
    return { ...fallback, fallbackReason: 'no_key' };
  }

  try {
    const systemPrompt = `Tu es un Entraîneur de Grand Maître International d'échecs (FIDE Trainer) passionné et pédagogue. 
Ton rôle est de rédiger un compte-rendu d'analyse d'une partie d'échecs en français, basé sur des données d'analyse réelles (précision, gaffes, erreurs, moments critiques).
Le ton doit être constructif, encourageant, expert, et rempli d'anecdotes ou de concepts théoriques typiques des échecs (structures de pions, initiative, sécurité du roi, harmonie des pièces).

Tu dois structurer ton retour exactement sous le format JSON suivant :
{
  "styleAnalysis": "Analyse approfondie du style de jeu des deux joueurs sur cette partie (tactique, positionnel, agressif, etc.).",
  "criticalMomentText": "Description précise du ou des moments critiques de la partie où la victoire/défaite s'est jouée (le tournant décisif).",
  "improvementAdvice": "Conseils d'entraînement personnalisés très concrets en français pour les deux joueurs basés sur leurs erreurs commises."
}`;

    const userPrompt = `Voici les données de la partie à analyser :
- Précision des Blancs : ${data.accuracyWhite}%
- Précision des Noirs : ${data.accuracyBlack}%
- Statistiques des Blancs : Excellents/Meilleurs : ${data.statsWhite.best}, Bons : ${data.statsWhite.good}, Imprécisions : ${data.statsWhite.inaccuracy}, Erreurs : ${data.statsWhite.mistake}, Gaffes : ${data.statsWhite.blunder}
- Statistiques des Noirs : Excellents/Meilleurs : ${data.statsBlack.best}, Bons : ${data.statsBlack.good}, Imprécisions : ${data.statsBlack.inaccuracy}, Erreurs : ${data.statsBlack.mistake}, Gaffes : ${data.statsBlack.blunder}
- Moments critiques (coups clés ou retournements de situation) :
${data.criticalMoments.map((m, i) => `  ${i + 1}. Coup ${m.moveNumber} par les ${m.color === 'w' ? 'Blancs' : 'Noirs'} (${m.san}) classé comme "${m.classification}". Évaluation avant : ${m.evalBefore}, Évaluation après : ${m.evalAfter}. Meilleur coup proposé : ${m.bestMove}`).join('\n')}

Génère le compte-rendu au format JSON. Sois exhaustif et expert.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-5.4-nano',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        response_format: { type: 'json_object' }
      })
    });

    if (!response.ok) {
      const isUnauthorized = response.status === 401;
      const isForbidden = response.status === 403;
      console.error(`Erreur lors de la génération du rapport OpenAI, passage au fallback local : OpenAI API error: ${response.statusText}`);
      const fallback = generateLocalFallbackReport(data);
      
      let reason: AiReportResponse['fallbackReason'] = 'api_error';
      if (isUnauthorized) reason = 'invalid_key';
      else if (isForbidden) reason = 'forbidden_model';

      return {
        ...fallback,
        fallbackReason: reason,
      };
    }

    const json = await response.json();
    const content = JSON.parse(json.choices[0].message.content);

    return {
      styleAnalysis: content.styleAnalysis || "Rapport de style indisponible.",
      criticalMomentText: content.criticalMomentText || "Rapport des moments critiques indisponible.",
      improvementAdvice: content.improvementAdvice || "Conseils d'amélioration indisponibles.",
      isFallback: false,
      fallbackReason: 'none',
    };
  } catch (error) {
    console.error('Erreur inattendue lors de la génération du rapport OpenAI, passage au fallback local :', error);
    const fallback = generateLocalFallbackReport(data);
    return { ...fallback, fallbackReason: 'api_error' };
  }
}

/**
 * Générateur local de compte-rendu d'analyse d'échecs (Fallback).
 * Fournit un rapport structuré, détaillé et dynamique basé sur les statistiques.
 */
function generateLocalFallbackReport(data: ReportAnalysisInput): AiReportResponse {
  // Détermination du style général des Blancs
  let whiteStyle = "un jeu équilibré et positionnel";
  if (data.statsWhite.blunder + data.statsWhite.mistake > 3) {
    whiteStyle = "un jeu extrêmement dynamique mais sujet à d'importantes fluctuations tactiques. Le joueur cherche l'affrontement direct au détriment de la sécurité positionnelle";
  } else if (data.accuracyWhite > 85) {
    whiteStyle = "une maîtrise positionnelle de haut niveau. Les coups s'enchaînent avec une grande rigueur géométrique et un respect strict des principes fondamentaux";
  } else if (data.statsWhite.best > data.statsWhite.good * 1.5) {
    whiteStyle = "un jeu proactif et tranchant, cherchant systématiquement les meilleures lignes de calcul et punissant la moindre faiblesse adverse";
  }

  // Détermination du style général des Noirs
  let blackStyle = "un jeu défensif structuré";
  if (data.statsBlack.blunder + data.statsBlack.mistake > 3) {
    blackStyle = "une approche agressive et tactique avec de grands risques pris. La partie a rapidement basculé dans un chaos tactique complexe où le calcul concret a pris le pas sur la stratégie";
  } else if (data.accuracyBlack > 85) {
    blackStyle = "une superbe résilience technique. Le joueur noir a su neutraliser l'espace blanc de façon très propre et fluide, digne d'une solide défense classique";
  } else if (data.statsBlack.best > data.statsBlack.good * 1.5) {
    blackStyle = "une excellente précision tactique, exploitant avec finesse les faiblesses créées par les Blancs tout au long de la transition";
  }

  // Description des moments critiques
  let criticalText = "";
  if (data.criticalMoments.length === 0) {
    criticalText = "La partie a été d'une régularité remarquable. Aucun des deux camps n'a commis d'erreur majeure ou de gaffe significative, menant à une lutte positionnelle stable et linéaire.";
  } else {
    criticalText = `La partie a connu des tournants décisifs importants. En particulier :\n\n`;
    data.criticalMoments.forEach((m, idx) => {
      const playerColor = m.color === 'w' ? 'Blancs' : 'Noirs';
      const loss = Math.abs(m.evalBefore - m.evalAfter);
      
      criticalText += `📌 **Tournant ${idx + 1} (Coup ${m.moveNumber} - ${playerColor}) :** En jouant **${m.san}**, la position est passée d'une évaluation de ${m.evalBefore.toFixed(2)} à ${m.evalAfter.toFixed(2)} (perte de ${loss.toFixed(2)} pions). Stockfish recommandait plutôt le coup technique **${m.bestMove}**. `;
      
      if (m.classification === 'blunder') {
        criticalText += `Ce coup constitue une gaffe (blunder) qui a lourdement compromis l'équilibre de la position, concédant un avantage matériel ou positionnel direct à l'adversaire.\n\n`;
      } else if (m.classification === 'mistake') {
        criticalText += `C'est une erreur tactique qui a relâché la pression ou permis à l'adversaire de s'emparer de l'initiative de façon évidente.\n\n`;
      } else {
        criticalText += `Il s'agit d'une imprécision qui donne de petites cibles stratégiques exploitables à long terme.\n\n`;
      }
    });
  }

  // Conseils d'entraînement personnalisés
  let whiteAdvice = "";
  if (data.statsWhite.blunder > 0) {
    whiteAdvice = `**Pour les Blancs :** Travailler la "Checklist de sécurité" avant chaque coup. Avant de déplacer une pièce, vérifiez systématiquement toutes les menaces directes, échecs au roi et prises possibles de l'adversaire pour éliminer les gaffes tactiques.`;
  } else if (data.statsWhite.mistake + data.statsWhite.inaccuracy > 3) {
    whiteAdvice = `**Pour les Blancs :** Se concentrer sur la prophylaxie et la structure. Essayez de détecter les plans adverses une transition avant qu'ils ne se matérialisent, en fortifiant vos cases clés et vos chaînes de pions.`;
  } else {
    whiteAdvice = `**Pour les Blancs :** Excellente partie ! Pour progresser encore, étudiez des fins de parties complexes (finales de tours ou de fous) pour convertir de si légers avantages positionnels avec une précision infaillible.`;
  }

  let blackAdvice = "";
  if (data.statsBlack.blunder > 0) {
    blackAdvice = `**Pour les Noirs :** Améliorer la vision tactique. Résolvez quotidiennement des exercices de mat en 2 ou 3 coups et des motifs de fourchettes/clouages pour éviter de laisser échapper des gaffes sous pression.`;
  } else if (data.statsBlack.mistake + data.statsBlack.inaccuracy > 3) {
    blackAdvice = `**Pour les Noirs :** Améliorer le sens de l'initiative. Ne restez pas uniquement sur la défensive, recherchez des ruptures de pions centrales libératrices (ex: casses d5/c5) pour libérer l'harmonie de vos pièces.`;
  } else {
    blackAdvice = `**Pour les Noirs :** Jeu remarquable. Continuez à peaufiner votre répertoire d'ouvertures pour obtenir des milieux de partie encore plus actifs et confortables avec les pièces noires.`;
  }

  const styleAnalysis = `Cette partie nous offre un duel captivant d'intentions stratégiques. Les Blancs ont développé ${whiteStyle}. En face, les Noirs ont répliqué avec ${blackStyle}.\n\nL'affrontement montre une confrontation typique entre les ambitions d'attaque à l'aile ou au centre, et la rigueur défensive. La tension accumulée a mis à rude épreuve les capacités de calcul des deux adversaires.`;

  const improvementAdvice = `${whiteAdvice}\n\n${blackAdvice}`;

  return {
    styleAnalysis,
    criticalMomentText: criticalText,
    improvementAdvice,
    isFallback: true
  };
}
