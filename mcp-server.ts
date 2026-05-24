#!/usr/bin/env node
/**
 * AI HUNTERZ MCP SERVER
 * Exposes all 9 intelligence endpoints as MCP tools
 * Any Claude/Cursor/Windsurf user can call AI HUNTERZ directly
 * 
 * Install: npx @modelcontextprotocol/sdk
 * Run: npx ts-node mcp-server.ts
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import axios from 'axios';

const BASE_URL = 'https://saas-agents-production.up.railway.app';

// All AI HUNTERZ tools
const TOOLS = [
  {
    name: 'whale_alerts',
    description: 'Get real-time whale movements on Ethereum or Base. Detects $50K+ USDC transfers with AI-analyzed BULLISH/BEARISH signals. Price: $0.003/call via x402.',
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
    description: 'Scan any wallet for security threats — unlimited approvals, honeypots, rug pull signals, bot drainer patterns. Price: $25/call via x402.',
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
    description: 'Decode institutional dark pool and hidden trading signals. Cross-references block settlements, bridge flows, and options activity. Price: $500/call via x402.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'liquidation_predictor',
    description: 'Predict DeFi liquidations before they happen. Monitors Aave, Compound, MakerDAO positions within 10% of threshold. Price: $150/call via x402.',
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
    description: 'Detect and score AI agent wallets on-chain. World\'s first endpoint tracking machine vs human wallet activity. Price: $200/call via x402.',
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
    description: 'Detect crypto narratives 2-3 hours before Twitter and Telegram. Cross-references GitHub commits, TVL spikes, and whale patterns. Price: $100/call via x402.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'agent_reputation',
    description: 'Get credit score for any wallet — human or AI agent. First-ever on-chain reputation scoring system. Price: $75/call via x402.',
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
    description: 'Get DeFi alpha opportunities — airdrops, yield farms, protocol incentives from DeFiLlama. Price: $0.10/call via x402.',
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
    description: 'Get best DeFi yield opportunities ranked by APY, risk, and sustainability. Price: $0.10/call via x402.',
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

// Map tool name to endpoint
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

async function callEndpoint(toolName: string, params: Record<string, any>) {
  const endpoint = ENDPOINT_MAP[toolName];
  if (!endpoint) throw new Error(`Unknown tool: ${toolName}`);

  // Build query string
  const queryParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      queryParams.append(key, String(value));
    }
  }

  const url = `${BASE_URL}${endpoint}${queryParams.toString() ? '?' + queryParams.toString() : ''}`;

  // First check if payment required
  const challengeRes = await axios.get(url, { 
    timeout: 10000,
    validateStatus: () => true 
  });

  if (challengeRes.status === 402) {
    // Return the x402 payment challenge info to the user
    const challenge = challengeRes.data;
    const amount = challenge?.accepts?.[0]?.amount;
    const amountUsd = amount ? (parseInt(amount) / 1e6).toFixed(3) : 'unknown';
    
    return {
      status: 'payment_required',
      message: `This endpoint requires payment of $${amountUsd} USDC on Base via x402.`,
      howToPay: `Use x402-proxy: npx x402-proxy fetch "${url}" --evm-key YOUR_PRIVATE_KEY`,
      endpoint: url,
      payTo: challenge?.accepts?.[0]?.payTo,
      network: challenge?.accepts?.[0]?.network,
      amount: `$${amountUsd} USDC`,
    };
  }

  return challengeRes.data;
}

// Create MCP server
const server = new Server(
  {
    name: 'ai-hunterz',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    const result = await callEndpoint(name, args || {});
    
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error: any) {
    return {
      content: [
        {
          type: 'text',
          text: `Error calling AI HUNTERZ ${name}: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

// Start server
const transport = new StdioServerTransport();
await server.connect(transport);
console.error('AI HUNTERZ MCP Server running...');
