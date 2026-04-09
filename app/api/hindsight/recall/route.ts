import { NextResponse } from 'next/server';
import { hindsight } from '@/lib/hindsight/sdk';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const city = searchParams.get('city');

  if (!city) {
    return NextResponse.json({ error: 'City required' }, { status: 400 });
  }

  const bankId = `bank-${city.toLowerCase().replace(/\s+/g, '-')}`;

  try {
    const memory = await hindsight.listMemories(bankId, { limit: 100 });
    return NextResponse.json({ items: memory.items });
  } catch (error) {
    console.error('Hindsight Recall error:', error);
    return NextResponse.json({ items: [] });
  }
}
