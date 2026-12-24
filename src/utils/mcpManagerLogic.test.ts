import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MCP_CONNECTIONS,
  MCP_CONNECTIONS_STORAGE_KEY,
  createCustomMcpConnection,
  isBlockedInternalHostname,
  loadMcpConnections,
  mergeMcpHandshakeResult,
  summarizeMcpCapabilities,
  validateMcpEndpointUrl,
} from './mcpManagerLogic';
import {
  CUSTOM_ECE_LIBRARY_STORAGE_KEY,
  loadCustomComponentLibrary,
} from './customComponentLibrary';

test('DEFAULT_MCP_CONNECTIONS includes Stark Studio MCP, Claude (MCP), and ChatGPT (MCP)', () => {
  assert.ok(DEFAULT_MCP_CONNECTIONS.some((c) => c.id === 'mcp-stark-local'));
  assert.ok(DEFAULT_MCP_CONNECTIONS.some((c) => c.id === 'mcp-claude' && c.provider === 'claude'));
  assert.ok(DEFAULT_MCP_CONNECTIONS.some((c) => c.id === 'mcp-chatgpt' && c.provider === 'chatgpt'));
});

test('validateMcpEndpointUrl permits built-in /api/mcp and public HTTPS URLs while blocking SSRF targets', () => {
  const local = validateMcpEndpointUrl('/api/mcp');
  assert.equal(local.valid, true);
  assert.equal(local.isLocalInternal, true);
  assert.equal(local.normalizedUrl, '/api/mcp');

  const validRemote = validateMcpEndpointUrl('https://mcp.anthropic.example/v1/rpc');
  assert.equal(validRemote.valid, true);
  assert.equal(validRemote.isLocalInternal, false);

  const badProto = validateMcpEndpointUrl('file:///etc/passwd');
  assert.equal(badProto.valid, false);

  const loopback = validateMcpEndpointUrl('http://127.0.0.1:8080/mcp');
  assert.equal(loopback.valid, false);

  const metadata = validateMcpEndpointUrl('http://169.254.169.254/latest/meta-data');
  assert.equal(metadata.valid, false);

  const privateNet = validateMcpEndpointUrl('https://192.168.1.50/mcp');
  assert.equal(privateNet.valid, false);

  assert.equal(isBlockedInternalHostname('localhost'), true);
  assert.equal(isBlockedInternalHostname('10.0.0.4'), true);
  assert.equal(isBlockedInternalHostname('172.16.0.1'), true);
  assert.equal(isBlockedInternalHostname('api.openai.com'), false);
});

test('mergeMcpHandshakeResult updates tools, resources, status, and error state accurately', () => {
  const base = createCustomMcpConnection('Claude Cloud', 'claude', 'https://claude.example/mcp');
  const connected = mergeMcpHandshakeResult(
    base,
    {
      ok: true,
      serverInfo: { name: 'claude-mcp-bridge', version: '1.2.0' },
      protocolVersion: '2025-03-26',
      latencyMs: 14,
      tools: [{ name: 'analyze_circuit', description: 'Analyze ECE schematic' }],
      resources: [{ uri: 'claude://workspace/notes', name: 'Workspace Notes' }],
    },
    '2026-11-30T10:00:00.000Z'
  );

  assert.equal(connected.status, 'connected');
  assert.equal(connected.serverName, 'claude-mcp-bridge');
  assert.equal(connected.tools.length, 1);
  assert.equal(connected.resources.length, 1);
  assert.equal(connected.latencyMs, 14);
  assert.ok(connected.lastFetch?.ok);

  const failed = mergeMcpHandshakeResult(connected, {
    ok: false,
    error: 'HTTP 502 Bad Gateway',
    latencyMs: 85,
  });
  assert.equal(failed.status, 'error');
  assert.equal(failed.errorMessage, 'HTTP 502 Bad Gateway');
  assert.equal(failed.lastFetch?.ok, false);
});

test('summarizeMcpCapabilities aggregates live connections, tools, and resources', () => {
  const conn1 = mergeMcpHandshakeResult(DEFAULT_MCP_CONNECTIONS[0], {
    ok: true,
    tools: [
      { name: 't1', description: 'Tool 1' },
      { name: 't2', description: 'Tool 2' },
    ],
    resources: [{ uri: 'stark://lab/capabilities', name: 'Caps' }],
  });
  const summary = summarizeMcpCapabilities([conn1, DEFAULT_MCP_CONNECTIONS[1]]);
  assert.equal(summary.totalServers, 2);
  assert.equal(summary.connectedServers, 1);
  assert.equal(summary.totalTools, 2);
  assert.equal(summary.totalResources, 1);
});

test('loadMcpConnections and loadCustomComponentLibrary strip malformed localStorage records', () => {
  const store = new Map<string, string>();
  const origWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    },
  };

  try {
    store.set(
      MCP_CONNECTIONS_STORAGE_KEY,
      JSON.stringify([
        null,
        {
          id: 'custom-test',
          name: 'Broken Entry',
          endpointUrl: 'https://example.com/mcp',
          tools: [null, { description: 'no name' }, { name: 'valid_tool' }],
          resources: [null, { uri: 'mcp://ok', name: 'Valid Resource' }],
          lastFetch: { bad: true },
        },
      ])
    );
    const loadedMcp = loadMcpConnections();
    const customEntry = loadedMcp.find((c) => c.id === 'custom-test');
    assert.ok(customEntry);
    assert.deepEqual(customEntry.tools, [{ name: 'valid_tool', description: '' }]);
    assert.equal(customEntry.resources.length, 1);
    assert.equal(customEntry.lastFetch, undefined);

    store.set(
      CUSTOM_ECE_LIBRARY_STORAGE_KEY,
      JSON.stringify([
        null,
        { id: 'bad-missing-shape', name: 'Bad' },
        { id: 'good-ic', name: 'NE555', shape3d: 'microchipIc', scale: [1, 1, 1], pins: ['VCC', 42] },
      ])
    );
    const loadedLib = loadCustomComponentLibrary();
    assert.equal(loadedLib.length, 1);
    assert.equal(loadedLib[0].id, 'good-ic');
    assert.deepEqual(loadedLib[0].pins, ['VCC']);
  } finally {
    if (origWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window: unknown }).window = origWindow;
    }
  }
});
