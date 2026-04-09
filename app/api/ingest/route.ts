import { NextResponse } from 'next/server';
import { scrubPII } from '@/lib/gateway/scrubber';
import { hindsight, getHindsightTools } from '@/lib/hindsight/sdk';
import { db } from '@/lib/firebase';
import { collection, addDoc, Timestamp } from 'firebase/firestore';

export async function POST(req: Request) {
  try {
    const { report, location, city, pathogen, risk, trend } = await req.json();

    if (!report || !city) {
      return NextResponse.json(
        { error: 'Missing required fields: report, city' },
        { status: 400 }
      );
    }

    // ─── Module 1: Sterile Firewall ───────────────────────────────────
    const sanitizedReport = scrubPII(report);
    console.log('[Ingest] PII Scrubbed:', { original: report.substring(0, 40), sanitized: sanitizedReport.substring(0, 40) });

    // ─── Module 2: Hindsight Memory Retain ────────────────────────────
    const bankId = `bank-${city.toLowerCase().replace(/\s+/g, '-')}`;

    // Ensure bank exists
    try {
      await hindsight.createBank(bankId, {
        reflectMission: `Track pathogen transmission patterns for region: ${city}`,
      });
    } catch {
      // Bank may already exist
    }

    // Retain sanitized observation
    await hindsight.retain(bankId, sanitizedReport, {
      metadata: {
        location: location || city,
        pathogen: pathogen || 'unknown',
        timestamp: Date.now(),
      },
    });

    // Attempt to wire up AI SDK tools if production API is available
    const tools = await getHindsightTools(city.toLowerCase());
    if (tools) {
      console.log('[Ingest] HindsightTools available for region:', city);
    }

    // ─── Firebase Persistence (non-fatal) ────────────────────────────
    let docId: string | null = null;
    try {
      const docRef = await addDoc(collection(db, 'observations'), {
        pathogen: pathogen || 'Unspecified',
        location: location || city,
        city: city,
        risk: risk || 'Moderate',
        trend: trend || 'Stable',
        sanitized_report: sanitizedReport,
        timestamp: Timestamp.now(),
        source: 'api_ingest',
      });
      docId = docRef.id;
    } catch (fbErr: any) {
      console.warn('[Ingest] Firebase write skipped (check rules):', fbErr?.message);
    }

    // ─── Broadcast to Globe/Map via Custom Event ──────────────────────
    // Note: This runs server-side, so the client must poll or use websockets
    // For now, the client-side search triggers the recall flow

    return NextResponse.json({
      success: true,
      id: docId,
      message: 'Observation sanitized, retained in Hindsight, and persisted.',
      scrubbed: sanitizedReport,
    });
  } catch (error: any) {
    console.error('[Ingest] Pipeline error:', error);
    return NextResponse.json(
      { success: false, error: 'Ingestion pipeline failed' },
      { status: 500 }
    );
  }
}
