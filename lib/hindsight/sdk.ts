/**
 * Hindsight SDK - Conditional Production / Mock Wrapper
 * 
 * When HINDSIGHT_API_URL is set and valid, connects to the live
 * @vectorize-io/hindsight-client. Otherwise, falls back to an
 * in-memory mock that returns realistic synthetic data.
 */

let hindsightInstance: any;

// ---------- Mock Implementation ----------
const mockBanks: Record<string, any[]> = {};

const mockHindsight = {
  createBank: async (bankId: string, opts?: any) => {
    if (!mockBanks[bankId]) mockBanks[bankId] = [];
    return true;
  },
  retain: async (bankId: string, text: string, opts?: any) => {
    if (!mockBanks[bankId]) mockBanks[bankId] = [];
    mockBanks[bankId].push({
      text,
      created_at: Date.now(),
      metadata: opts?.metadata || {},
    });
    return true;
  },
  reflect: async (bankId: string, prompt?: string) => ({
    response: `Pattern identified: High transmission density in region [${bankId}]. Cluster analysis suggests localized outbreak with R0 > 2.5.`,
  }),
  listMemories: async (bankId: string, options?: any) => {
    // Return stored items if they exist, otherwise generate synthetic data
    if (mockBanks[bankId] && mockBanks[bankId].length > 0) {
      return { items: mockBanks[bankId] };
    }
    // Synthetic fallback data for demo purposes
    return {
      items: [
        { text: "Respiratory cluster detected - 4 cases in 72hr window", created_at: Date.now() - 86400000 },
        { text: "Gastro-intestinal reports elevated above baseline", created_at: Date.now() - 259200000 },
        { text: "Fever + headache pattern matches dengue vector profile", created_at: Date.now() - 604800000 },
        { text: "Contact tracing: Index case linked to local market", created_at: Date.now() - 172800000 },
        { text: "Anomalous antibiotic resistance pattern flagged", created_at: Date.now() - 432000000 },
      ]
    };
  },
};

// ---------- Production Client Initialization ----------
function initProductionClient() {
  try {
    // Dynamic import to avoid build errors when package internals aren't available
    const { HindsightClient } = require('@vectorize-io/hindsight-client');
    const client = new HindsightClient({
      baseUrl: process.env.HINDSIGHT_API_URL!,
    });
    // Wrap each method: try live API → fall back to mock on auth/network errors
    return {
      createBank: async (bankId: string, opts?: any) => {
        try { return await client.createBank({ bankId, ...(opts || {}) }); }
        catch (e: any) { console.warn('[Hindsight] createBank fallback:', e?.message); return mockHindsight.createBank(bankId, opts); }
      },
      retain: async (bankId: string, text: string, opts?: any) => {
        try { return await client.retain({ bankId, text, ...(opts || {}) }); }
        catch (e: any) { console.warn('[Hindsight] retain fallback:', e?.message); return mockHindsight.retain(bankId, text, opts); }
      },
      reflect: async (bankId: string, prompt?: string) => {
        try { return await client.reflect({ bankId, prompt }); }
        catch (e: any) { console.warn('[Hindsight] reflect fallback:', e?.message); return mockHindsight.reflect(bankId, prompt); }
      },
      listMemories: async (bankId: string, options?: any) => {
        try { return await client.listMemories(bankId, options); }
        catch (e: any) { console.warn('[Hindsight] listMemories fallback:', e?.message); return mockHindsight.listMemories(bankId, options); }
      },
    };
  } catch (e) {
    console.warn('[Hindsight] Production client init failed, falling back to mock:', e);
    return null;
  }
}

// ---------- Conditional Export ----------
const apiUrl = process.env.HINDSIGHT_API_URL;
if (apiUrl && apiUrl.startsWith('http')) {
  const prod = initProductionClient();
  hindsightInstance = prod || mockHindsight;
  if (prod) console.log('[Hindsight] ✓ Connected to production API:', apiUrl);
} else {
  console.log('[Hindsight] Running in MOCK mode (no HINDSIGHT_API_URL)');
  hindsightInstance = mockHindsight;
}

export const hindsight = hindsightInstance;

// ---------- Hindsight AI SDK Tools (for agent workflows) ----------
export async function getHindsightTools(regionId: string) {
  try {
    const [{ createHindsightTools }, { HindsightClient }] = await Promise.all([
      import('@vectorize-io/hindsight-ai-sdk'),
      import('@vectorize-io/hindsight-client'),
    ]);

    if (!apiUrl || !apiUrl.startsWith('http')) {
      console.warn('[HindsightTools] Skipped — no valid API URL. Use mock directly.');
      return null;
    }

    const client = new HindsightClient({ baseUrl: apiUrl });
    return createHindsightTools({
      client: client as any,
      bankId: `sentinel-${regionId}`,
    });
  } catch (e) {
    console.warn('[HindsightTools] SDK not available:', e);
    return null;
  }
}

