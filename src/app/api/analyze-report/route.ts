import { NextResponse } from 'next/server';
import { generateAnalysisReport, ReportAnalysisInput } from '@/lib/openai';

export async function POST(request: Request) {
  try {
    const body = await request.json() as ReportAnalysisInput;

    if (!body) {
      return NextResponse.json(
        { error: "Le corps de la requête est vide ou invalide." },
        { status: 400 }
      );
    }

    const report = await generateAnalysisReport(body);
    return NextResponse.json(report);
  } catch (error: any) {
    console.error("Erreur dans l'API analyze-report:", error);
    return NextResponse.json(
      { error: "Une erreur est survenue lors de la génération du rapport.", details: error.message },
      { status: 500 }
    );
  }
}
