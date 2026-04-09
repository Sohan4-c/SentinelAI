import { NextResponse } from 'next/server';
import { scrubPII } from '@/lib/gateway/scrubber';
import { hindsight } from '@/lib/hindsight/sdk';

// We track submissions per city_name locally for the reflect() operation
// Note: In production this would be in Redis or Postgres
const submissionCounts: Record<string, number> = {};

export async function POST(req: Request) {
  try {
    const data = await req.json();
    const { text, city_name, lat, lng } = data;

    if (!text || !city_name) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Task 1: Scrub PII
    const cleanText = scrubPII(text);
    
    // Store in memory banks tied to the Google Maps city_name
    const bankId = `bank-${city_name.toLowerCase().replace(/\s+/g, '-')}`;

    // Ensure the bank exists (In an active environment this could skip if existing)
    try {
      await hindsight.createBank(bankId, {
        reflectMission: `Track local transmission patterns for region: ${city_name}`,
      });
    } catch (createErr) {
      // It might already exist, ignore error typically or handle properly
    }

    // Task 2: dynamic memory architecture where reports are stored
    await hindsight.retain(bankId, cleanText, {
      metadata: { lat, lng, original_city: city_name, timestamp: new Date().toISOString() },
    });

    // Handle Submission Counts and Reflect Trigger
    submissionCounts[bankId] = (submissionCounts[bankId] || 0) + 1;

    let reflection = null;

    // Trigger deeply intelligent reflect() operation every 5 submissions
    if (submissionCounts[bankId] > 0 && submissionCounts[bankId] % 5 === 0) {
      reflection = await hindsight.reflect(bankId, 'Identify recent local transmission patterns from recent submissions.');
      // You could persist or broadcast the transmission pattern here
      console.log(`[Hindsight] Reflect Triggered for ${city_name}:`, reflection);
    }

    return NextResponse.json({ success: true, cleanText, reflection });
  } catch (error: any) {
    console.error('Report Error:', error);
    return NextResponse.json({ error: 'Internal logic error' }, { status: 500 });
  }
}
