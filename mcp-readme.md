# AI HUNTERZ MCP Server

Add 9 crypto intelligence tools directly to Claude, Cursor, or any MCP-compatible AI tool.

## Install

```bash
git clone https://github.com/hunterzai16z/ai-hunterz-mcp
cd ai-hunterz-mcp
npm install
```

## Add to Claude Desktop

Edit `~/.claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "ai-hunterz": {
      "command": "npx",
      "args": ["ts-node", "--esm", "/path/to/mcp-server.ts"]
    }
  }
}
```

## Add to Claude Code

```bash
claude mcp add ai-hunterz -- npx ts-node --esm /path/to/mcp-server.ts
```

## Available Tools

| Tool | Description | Price |
|------|-------------|-------|
| `whale_alerts` | Real-time $50K+ whale moves | $0.003 |
| `alpha_signals` | DeFi alpha opportunities | $0.10 |
| `defi_yields` | Best yield opportunities | $0.10 |
| `hack_detector` | Wallet security scan | $25 |
| `agent_reputation` | Wallet credit score | $75 |
| `pre_narrative_detector` | Narratives 2-3hrs early | $100 |
| `liquidation_predictor` | Predict DeFi crashes | $150 |
| `non_human_oracle` | Detect AI agent wallets | $200 |
| `dark_pool_decoder` | Institutional signals | $500 |

## Payment

All tools use x402 micropayments on Base. When called, they return payment instructions if USDC payment is needed.

## Example Usage in Claude

After installing, just ask Claude:
- "Check whale movements on Ethereum"
- "Scan my wallet for hacks: 0x..."
- "What DeFi yields are available?"
- "Decode dark pool activity"
