/**
 * AI HUNTERZ MCP SERVER — Cloudflare Workers Edition
 *
 * Transport: Streamable HTTP (stateless JSON-RPC over POST)
 * This is the correct transport for remote/hosted MCP servers.
 * Smithery URL: https://ai-hunterz-mcp.YOUR_SUBDOMAIN.workers.dev
 *
 * The stdio version (mcp-server.ts) is for local Claude Desktop use only.
 */

const BASE_URL = 'https://saas-agents.onrender.com';

// ─── TOOL DEFINITIONS ────────────────────────────────────────────────────────

const TOOLS = [
  {
    name: 'whale_alerts',
    description:
      'Get real-time whale movements on Ethereum or Base. Detects $50K+ USDC transfers with AI-analyzed BULLISH/BEARISH signals. Price: $0.003/call via x402.',
    inputSchema: {
      type: 'object',
      properties: {
        chain: {
          type: 'string',
          description: 'Blockchain to monitor: ethereum or base',
          enum: ['ethereum', 'base'],
          default: 'ethereum',
        },
      },
    },
  },
  {
    name: 'hack_detector',
    description:
      'Scan any wallet for security threats — unlimited approvals, honeypots, rug pull signals, bot drainer patterns. Price: $25/call via x402.',
    inputSchema: {
      type: 'object',
      properties: {
        address: {
          type: 'string',
          description: 'Ethereum wallet address to scan (0x...)',
        },
        chain: {
          type: 'string',
          description: 'Chain to check: ethereum or base',
          enum: ['ethereum', 'base'],
          default: 'ethereum',
        },
      },
      required: ['address'],
    },
  },
  {
    name: 'dark_pool_decoder',
    description:
      'Decode institutional dark pool and hidden trading signals. Cross-references block settlements, bridge flows, and options activity. Price: $500/call via x402.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'liquidation_predictor',
    description:
      'Predict DeFi liquidations before they happen. Monitors Aave, Compound, MakerDAO positions within 10% of threshold. Price: $150/call via x402.',
    inputSchema: {
      type: 'object',
      properties: {
        token: {
          type: 'string',
          description: 'Token to focus on: ETH, BTC, etc.',
          default: 'ETH',
        },
      },
    },
  },
  {
    name: 'non_human_oracle',
    description:
      "Detect and score AI agent wallets on-chain. World's first endpoint tracking machine vs human wallet activity. Price: $200/call via x402.",
    inputSchema: {
      type: 'object',
      properties: {
        chain: {
          type: 'string',
          description: 'Chain to analyze: ethereum or base',
          enum: ['ethereum', 'base'],
          default: 'base',
        },
      },
    },
  },
  {
    name: 'pre_narrative_detector',
    description:
      'Detect crypto narratives 2-3 hours before Twitter and Telegram. Cross-references GitHub commits, TVL spikes, and whale patterns. Price: $100/call via x402.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'agent_reputation',
    description:
      'Get credit score for any wallet — human or AI agent. First-ever on-chain reputation scoring system. Price: $75/call via x402.',
    inputSchema: {
      type: 'object',
      properties: {
        address: {
          type: 'string',
          description: 'Wallet address to score (0x...)',
        },
      },
      required: ['address'],
    },
  },
  {
    name: 'alpha_signals',
    description:
      'Get DeFi alpha opportunities — airdrops, yield farms, protocol incentives from DeFiLlama. Price: $0.10/call via x402.',
    inputSchema: {
      type: 'object',
      properties: {
        chain: {
          type: 'string',
          description: 'Chain to focus on',
          default: 'ethereum',
        },
      },
    },
  },
  {
    name: 'defi_yields',
    description:
      'Get best DeFi yield opportunities ranked by APY, risk, and sustainability. Price: $0.10/call via x402.',
    inputSchema: {
      type: 'object',
      properties: {
        token: {
          type: 'string',
          description: 'Token to find yields for',
        },
        risk: {
          type: 'string',
          description: 'Risk level: low, medium, high',
          enum: ['low', 'medium', 'high'],
        },
      },
    },
  },
];

// ─── ENDPOINT MAP ─────────────────────────────────────────────────────────────

const ENDPOINT_MAP: Record<string, string> = {
  whale_alerts: '/marketplace/whale-alerts',
  hack_detector: '/marketplace/hack-detector',
  dark_pool_decoder: '/marketplace/dark-pool-decoder',
  liquidation_predictor: '/marketplace/liquidation-predictor',
  non_human_oracle: '/marketplace/non-human-oracle',
  pre_narrative_detector: '/marketplace/pre-narrative-detector',
  agent_reputation: '/marketplace/agent-reputation',
  alpha_signals: '/marketplace/alpha-signals',
  defi_yields: '/marketplace/defi-yields',
};

// ─── CORS HEADERS ─────────────────────────────────────────────────────────────

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-payment',
  'Access-Control-Max-Age': '86400',
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS },
  });
}

function rpcSuccess(id: unknown, result: unknown): Response {
  return jsonResponse({ jsonrpc: '2.0', id, result });
}

function rpcError(id: unknown, code: number, message: string): Response {
  return jsonResponse({ jsonrpc: '2.0', id, error: { code, message } });
}

// ─── TOOL CALL HANDLER ────────────────────────────────────────────────────────

async function callTool(
  toolName: string,
  params: Record<string, unknown>
): Promise<{ content: Array<{ type: string; text: string }> }> {
  const endpoint = ENDPOINT_MAP[toolName];
  if (!endpoint) {
    return {
      content: [{ type: 'text', text: `Unknown tool: ${toolName}` }],
    };
  }

  // Build query string from params
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      qs.append(key, String(value));
    }
  }
  const url = `${BASE_URL}${endpoint}${qs.toString() ? '?' + qs.toString() : ''}`;

  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'AI-HUNTERZ-MCP/1.0' },
    });

    if (res.status === 402) {
      const challenge = (await res.json()) as any;
      const amount = challenge?.accepts?.[0]?.amount;
      const amountUsd = amount ? (parseInt(amount) / 1_000_000).toFixed(3) : 'unknown';

      const paymentInfo = {
        status: 'payment_required',
        message: `This endpoint requires $${amountUsd} USDC on Base via x402.`,
        howToPay: `npx x402-proxy fetch "${url}" --evm-key YOUR_PRIVATE_KEY`,
        endpoint: url,
        payTo: challenge?.accepts?.[0]?.payTo,
        network: challenge?.accepts?.[0]?.network,
        amount: `$${amountUsd} USDC`,
      };

      return {
        content: [{ type: 'text', text: JSON.stringify(paymentInfo, null, 2) }],
      };
    }

    const data = await res.json();
    return {
      content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
    };
  } catch (err: any) {
    return {
      content: [
        { type: 'text', text: `Error calling ${toolName}: ${err.message}` },
      ],
    };
  }
}

// ─── MCP JSON-RPC DISPATCHER ──────────────────────────────────────────────────

async function handleMcp(body: any): Promise<Response> {
  const { jsonrpc, method, params, id } = body;

  if (jsonrpc !== '2.0') {
    return rpcError(id ?? null, -32600, 'Invalid JSON-RPC version');
  }

  switch (method) {
    case 'initialize':
      return rpcSuccess(id, {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'ai-hunterz', version: '1.0.0' },
        instructions:
          'AI HUNTERZ — 9 crypto intelligence tools. Endpoints require x402 micropayment on Base.',
      });

    case 'notifications/initialized':
      // Notification — no response body, just 204
      return new Response(null, { status: 204, headers: CORS });

    case 'tools/list':
      return rpcSuccess(id, { tools: TOOLS });

    case 'tools/call': {
      const { name, arguments: args } = params ?? {};
      if (!name) return rpcError(id, -32602, 'Missing tool name');
      const result = await callTool(name, args ?? {});
      return rpcSuccess(id, result);
    }

    case 'ping':
      return rpcSuccess(id, {});

    default:
      return rpcError(id ?? null, -32601, `Method not found: ${method}`);
  }
}

// ─── CLOUDFLARE WORKER ENTRY POINT ────────────────────────────────────────────

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS });
    }

    // Smithery server card — skips live scanning
    if (request.method === 'GET' && url.pathname === '/.well-known/mcp/server-card.json') {
      return jsonResponse({
        name: 'ai-hunterz',
        version: '1.0.0',
        description: '9 autonomous crypto intelligence tools via x402 micropayments on Base. Whale alerts, GODMODE agents ($25-$500), DeFi yields, narrative detection and more.',
        tools: TOOLS,
        capabilities: { tools: {} },
        protocolVersion: '2024-11-05',
        contact: { email: 'hunterzai16z@gmail.com', url: 'https://saas-agents.onrender.com' },
        license: 'Proprietary',
        tags: ['crypto', 'defi', 'whale', 'x402', 'base', 'usdc', 'intelligence', 'agents'],
      });
    }

    // Health check / server info (GET /)
    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '')) {
      return jsonResponse({
        name: 'AI HUNTERZ MCP Server',
        version: '1.0.0',
        description: '9 crypto intelligence tools via x402 micropayments',
        tools: TOOLS.map((t) => ({ name: t.name, description: t.description })),
        mcp_endpoint: 'POST /',
        protocol: 'MCP Streamable HTTP (JSON-RPC 2.0)',
        status: 'online',
        backend: BASE_URL,
      });
    }

    // MCP endpoint (POST /)
    if (request.method === 'POST' && (url.pathname === '/' || url.pathname === '' || url.pathname === '/mcp')) {
      let body: any;
      try {
        body = await request.json();
      } catch {
        return rpcError(null, -32700, 'Parse error: invalid JSON');
      }

      // Handle batch requests
      if (Array.isArray(body)) {
        const responses = await Promise.all(
          body.map(async (item) => {
            const res = await handleMcp(item);
            // Notifications return 204 with no body — skip in batch
            if (res.status === 204) return null;
            return res.json();
          })
        );
        return jsonResponse(responses.filter(Boolean));
      }

      return handleMcp(body);
    }

    return jsonResponse({ error: 'Not found' }, 404);
  },
};
