export type McpProviderKind = 'claude' | 'chatgpt' | 'stark_local' | 'custom';

export type McpConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface McpToolSpec {
  name: string;
  description: string;
  inputSchema?: Record<string, unknown>;
}

export interface McpResourceSpec {
  uri: string;
  name: string;
  description?: string;
  mimeType?: string;
}

export interface McpLiveFetchRecord {
  timestamp: string;
  kind: 'tool' | 'resource' | 'handshake';
  target: string;
  ok: boolean;
  latencyMs?: number;
  dataPreview: string;
}

export interface McpConnectionEntry {
  id: string;
  name: string;
  provider: McpProviderKind;
  endpointUrl: string;
  description: string;
  status: McpConnectionStatus;
  serverName?: string;
  protocolVersion?: string;
  latencyMs?: number;
  lastSyncedAt?: string;
  errorMessage?: string;
  tools: McpToolSpec[];
  resources: McpResourceSpec[];
  lastFetch?: McpLiveFetchRecord;
  builtIn?: boolean;
}

export const MCP_CONNECTIONS_STORAGE_KEY = 'stark_hololab_mcp_connections_v1';

export const DEFAULT_MCP_CONNECTIONS: McpConnectionEntry[] = [
  {
    id: 'mcp-stark-local',
    name: 'Stark Studio MCP',
    provider: 'stark_local',
    endpointUrl: '/api/mcp',
    description: 'Built-in Stark 3D CAD, PCB Lab & Gesture Studio MCP JSON-RPC 2.0 server.',
    status: 'disconnected',
    tools: [],
    resources: [],
    builtIn: true,
  },
  {
    id: 'mcp-claude',
    name: 'Claude (MCP)',
    provider: 'claude',
    endpointUrl: '/api/mcp',
    description: 'Anthropic Claude MCP tool & resource bridge (configure local or remote HTTPS MCP endpoint).',
    status: 'disconnected',
    tools: [],
    resources: [],
    builtIn: true,
  },
  {
    id: 'mcp-chatgpt',
    name: 'ChatGPT (MCP)',
    provider: 'chatgpt',
    endpointUrl: '/api/mcp',
    description: 'OpenAI ChatGPT Actions / MCP connector for live 3D CAD & ECE firmware tool calls.',
    status: 'disconnected',
    tools: [],
    resources: [],
    builtIn: true,
  },
];

export interface McpEndpointValidation {
  valid: boolean;
  isLocalInternal: boolean;
  normalizedUrl: string;
  error?: string;
}

/**
 * Validates an MCP server URL cleanly before sending it to the backend bridge.
 * Allows relative `/api/mcp` for the built-in server or valid `http:` / `https:` URLs,
 * and rejects malformed, non-HTTP(S), or metadata/loopback IP URLs on external entries.
 */
export function validateMcpEndpointUrl(rawUrl: string): McpEndpointValidation {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      isLocalInternal: false,
      normalizedUrl: '',
      error: 'Enter an MCP endpoint URL (e.g. /api/mcp or https://your-mcp-server.example/mcp).',
    };
  }

  if (trimmed === '/api/mcp' || trimmed.startsWith('/api/mcp?')) {
    return {
      valid: true,
      isLocalInternal: true,
      normalizedUrl: '/api/mcp',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      isLocalInternal: false,
      normalizedUrl: trimmed,
      error: 'Invalid URL format. Use /api/mcp or a full https:// URL.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      valid: false,
      isLocalInternal: false,
      normalizedUrl: trimmed,
      error: `Unsupported protocol "${parsed.protocol}". Only https:// or http:// MCP endpoints are allowed.`,
    };
  }

  if (parsed.pathname === '/api/mcp' && typeof window !== 'undefined' && parsed.origin === window.location.origin) {
    return {
      valid: true,
      isLocalInternal: true,
      normalizedUrl: '/api/mcp',
    };
  }

  if (isBlockedInternalHostname(parsed.hostname)) {
    return {
      valid: false,
      isLocalInternal: false,
      normalizedUrl: trimmed,
      error: 'Blocked internal/private host address. Use /api/mcp for the built-in server or a public HTTPS MCP endpoint.',
    };
  }

  return {
    valid: true,
    isLocalInternal: false,
    normalizedUrl: parsed.toString(),
  };
}

/**
 * Checks whether a hostname is loopback, link-local metadata, or private RFC1918/ULA.
 */
export function isBlockedInternalHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '::' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return true;
  }

  // IPv4 literal check
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 10) return true; // 10.0.0.0/8 private
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  }

  // IPv6 ULA / link-local / mapped loopback
  if (host.includes(':')) {
    if (
      host.startsWith('fe80:') ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('::ffff:127.') ||
      host.startsWith('::ffff:10.') ||
      host.startsWith('::ffff:169.254.') ||
      host.startsWith('::ffff:192.168.')
    ) {
      return true;
    }
  }

  return false;
}

export interface McpConnectResponsePayload {
  ok: boolean;
  serverInfo?: { name?: string; version?: string };
  protocolVersion?: string;
  tools?: McpToolSpec[];
  resources?: McpResourceSpec[];
  latencyMs?: number;
  error?: string;
}

export function mergeMcpHandshakeResult(
  entry: McpConnectionEntry,
  payload: McpConnectResponsePayload,
  nowIso = new Date().toISOString()
): McpConnectionEntry {
  if (!payload.ok) {
    return {
      ...entry,
      status: 'error',
      errorMessage: payload.error || 'MCP handshake failed.',
      latencyMs: payload.latencyMs,
      lastSyncedAt: nowIso,
      lastFetch: {
        timestamp: nowIso,
        kind: 'handshake',
        target: entry.endpointUrl,
        ok: false,
        latencyMs: payload.latencyMs,
        dataPreview: payload.error || 'Handshake failed',
      },
    };
  }

  const tools = Array.isArray(payload.tools) ? payload.tools : [];
  const resources = Array.isArray(payload.resources) ? payload.resources : [];
  const serverName = payload.serverInfo?.name || entry.name;

  return {
    ...entry,
    status: 'connected',
    errorMessage: undefined,
    serverName,
    protocolVersion: payload.protocolVersion || '2025-03-26',
    latencyMs: payload.latencyMs,
    lastSyncedAt: nowIso,
    tools,
    resources,
    lastFetch: {
      timestamp: nowIso,
      kind: 'handshake',
      target: serverName,
      ok: true,
      latencyMs: payload.latencyMs,
      dataPreview: `${tools.length} tools · ${resources.length} resources synced`,
    },
  };
}

export function createCustomMcpConnection(
  name: string,
  provider: McpProviderKind,
  endpointUrl: string,
  description?: string
): McpConnectionEntry {
  const cleanName = name.trim() || 'Custom MCP Server';
  const cleanUrl = endpointUrl.trim();
  const safeSlug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
  return {
    id: `mcp-${safeSlug || 'custom'}-${Date.now().toString(36)}`,
    name: cleanName,
    provider,
    endpointUrl: cleanUrl,
    description:
      description?.trim() ||
      `External ${provider.toUpperCase()} MCP JSON-RPC 2.0 server (${cleanUrl})`,
    status: 'disconnected',
    tools: [],
    resources: [],
    builtIn: false,
  };
}

export function loadMcpConnections(): McpConnectionEntry[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return DEFAULT_MCP_CONNECTIONS.map((c) => ({ ...c }));
  }
  try {
    const raw = window.localStorage.getItem(MCP_CONNECTIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_MCP_CONNECTIONS.map((c) => ({ ...c }));
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_MCP_CONNECTIONS.map((c) => ({ ...c }));
    }

    const sanitized: McpConnectionEntry[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Partial<McpConnectionEntry>;
      if (typeof obj.id !== 'string' || typeof obj.name !== 'string' || typeof obj.endpointUrl !== 'string') {
        continue;
      }

      const safeTools: McpToolSpec[] = Array.isArray(obj.tools)
        ? obj.tools
            .filter(
              (t): t is McpToolSpec =>
                Boolean(t) &&
                typeof t === 'object' &&
                typeof (t as Partial<McpToolSpec>).name === 'string' &&
                (t as Partial<McpToolSpec>).name!.trim().length > 0
            )
            .map((t) => ({
              name: t.name,
              description: typeof t.description === 'string' ? t.description : '',
            }))
        : [];

      const safeResources: McpResourceSpec[] = Array.isArray(obj.resources)
        ? obj.resources
            .filter(
              (r): r is McpResourceSpec =>
                Boolean(r) &&
                typeof r === 'object' &&
                typeof (r as Partial<McpResourceSpec>).uri === 'string' &&
                typeof (r as Partial<McpResourceSpec>).name === 'string'
            )
            .map((r) => ({
              uri: r.uri,
              name: r.name,
              description: typeof r.description === 'string' ? r.description : undefined,
              mimeType: typeof r.mimeType === 'string' ? r.mimeType : undefined,
            }))
        : [];

      const rawFetch = obj.lastFetch as Partial<McpLiveFetchRecord> | undefined;
      const safeLastFetch: McpLiveFetchRecord | undefined =
        rawFetch &&
        typeof rawFetch === 'object' &&
        typeof rawFetch.timestamp === 'string' &&
        (rawFetch.kind === 'handshake' ||
          rawFetch.kind === 'tool' ||
          rawFetch.kind === 'resource') &&
        typeof rawFetch.target === 'string' &&
        typeof rawFetch.ok === 'boolean' &&
        typeof rawFetch.dataPreview === 'string'
          ? {
              timestamp: rawFetch.timestamp,
              kind: rawFetch.kind,
              target: rawFetch.target,
              ok: rawFetch.ok,
              latencyMs: typeof rawFetch.latencyMs === 'number' ? rawFetch.latencyMs : undefined,
              dataPreview: rawFetch.dataPreview,
            }
          : undefined;

      sanitized.push({
        id: obj.id,
        name: obj.name,
        provider:
          obj.provider === 'claude' ||
          obj.provider === 'chatgpt' ||
          obj.provider === 'stark_local' ||
          obj.provider === 'custom'
            ? obj.provider
            : 'custom',
        endpointUrl: obj.endpointUrl,
        description: typeof obj.description === 'string' ? obj.description : '',
        status:
          obj.status === 'connected' || obj.status === 'error' ? obj.status : 'disconnected',
        serverName: typeof obj.serverName === 'string' ? obj.serverName : undefined,
        protocolVersion: typeof obj.protocolVersion === 'string' ? obj.protocolVersion : undefined,
        latencyMs: typeof obj.latencyMs === 'number' ? obj.latencyMs : undefined,
        lastSyncedAt: typeof obj.lastSyncedAt === 'string' ? obj.lastSyncedAt : undefined,
        errorMessage: typeof obj.errorMessage === 'string' ? obj.errorMessage : undefined,
        tools: safeTools,
        resources: safeResources,
        lastFetch: safeLastFetch,
        builtIn: Boolean(obj.builtIn),
      });
    }

    // Ensure all built-in connections exist
    for (const def of DEFAULT_MCP_CONNECTIONS) {
      if (!sanitized.some((c) => c.id === def.id)) {
        sanitized.unshift({ ...def });
      }
    }
    return sanitized;
  } catch {
    return DEFAULT_MCP_CONNECTIONS.map((c) => ({ ...c }));
  }
}

export function persistMcpConnections(connections: McpConnectionEntry[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(MCP_CONNECTIONS_STORAGE_KEY, JSON.stringify(connections));
  } catch {
    // Ignore quota errors
  }
}

export function summarizeMcpCapabilities(connections: McpConnectionEntry[]): {
  totalServers: number;
  connectedServers: number;
  totalTools: number;
  totalResources: number;
} {
  let connectedServers = 0;
  let totalTools = 0;
  let totalResources = 0;
  for (const c of connections) {
    if (c.status === 'connected') {
      connectedServers += 1;
    }
    totalTools += c.tools.length;
    totalResources += c.resources.length;
  }
  return {
    totalServers: connections.length,
    connectedServers,
    totalTools,
    totalResources,
  };
}
