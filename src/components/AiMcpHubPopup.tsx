import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bot,
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  Loader2,
  Mic,
  MicOff,
  Play,
  Plug,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Terminal,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import type { LiveVoiceStatus } from '../types/hololab';
import { LOCAL_APP_BRIDGES, type LocalAppBridgeSpec } from '../utils/eceLibraryCatalog';
import {
  summarizeMcpCapabilities,
  validateMcpEndpointUrl,
  type McpConnectionEntry,
  type McpProviderKind,
} from '../utils/mcpManagerLogic';
import { useDraggablePopup } from './useDraggablePopup';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  provider: 'gemini' | 'claude_mcp' | 'chatgpt_mcp';
  text: string;
  actionSummary?: string;
}

export type AiHubTabId = 'chat' | 'mcp' | 'apps';

export interface AiMcpHubPopupProps {
  open: boolean;
  onClose: () => void;
  voiceStatus: LiveVoiceStatus;
  onToggleVoice: () => void;
  sceneContextSummary: string;
  onExecuteStudioCommand: (text: string) => Promise<string | null>;
  onExportGlbForLocalApp: (appName: string) => void;
  requestedTab?: AiHubTabId;
  requestedTabNonce?: number;
  mcpConnections: McpConnectionEntry[];
  onConnectMcpServer: (id: string, endpointOverride?: string, bearerToken?: string) => Promise<void>;
  onSyncAllMcpServers: () => Promise<void>;
  onAddMcpConnection: (
    name: string,
    provider: McpProviderKind,
    endpointUrl: string
  ) => { ok: boolean; error?: string; created?: McpConnectionEntry };
  onRemoveMcpConnection: (id: string) => void;
  onUpdateMcpEndpoint: (id: string, endpointUrl: string) => void;
  onFetchMcpToolOrResource: (
    id: string,
    kind: 'tools/call' | 'resources/read',
    target: string,
    toolArgs?: Record<string, unknown>,
    bearerToken?: string
  ) => Promise<void>;
}

type ProviderId = 'gemini' | 'claude_mcp' | 'chatgpt_mcp';

const PROVIDER_META: Record<
  ProviderId,
  { label: string; badge: string; accent: string; desc: string }
> = {
  gemini: {
    label: 'Gemini AI',
    badge: 'Live Built-In',
    accent: 'border-sky-400 bg-sky-500/20 text-sky-100',
    desc: 'Direct server-side Gemini AI wired to all 3D CAD, PCB, and Voice tools.',
  },
  claude_mcp: {
    label: 'Claude (MCP)',
    badge: 'MCP JSON-RPC',
    accent: 'border-amber-400 bg-amber-500/20 text-amber-100',
    desc: 'Routes commands through your Claude MCP Connection Manager endpoint + Stark Studio actions.',
  },
  chatgpt_mcp: {
    label: 'ChatGPT (MCP)',
    badge: 'MCP / Actions',
    accent: 'border-emerald-400 bg-emerald-500/20 text-emerald-100',
    desc: 'Routes commands through your ChatGPT MCP Connection Manager endpoint + Stark Studio actions.',
  },
};

export function AiMcpHubPopup({
  open,
  onClose,
  voiceStatus,
  onToggleVoice,
  sceneContextSummary,
  onExecuteStudioCommand,
  onExportGlbForLocalApp,
  requestedTab,
  requestedTabNonce,
  mcpConnections,
  onConnectMcpServer,
  onSyncAllMcpServers,
  onAddMcpConnection,
  onRemoveMcpConnection,
  onUpdateMcpEndpoint,
  onFetchMcpToolOrResource,
}: AiMcpHubPopupProps) {
  const { containerRef, DragHandleBar } = useDraggablePopup<HTMLDivElement>('ai-mcp-hub');
  const [hubTab, setHubTab] = useState<AiHubTabId>('chat');
  const [provider, setProvider] = useState<ProviderId>('gemini');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      provider: 'gemini',
      text: 'All-in-One AI & MCP Hub ready! Type or speak in Tamil/English to create 3D objects, build ESP32/RPi PCB circuits, bend shapes, run car/phone actions, or sync live Claude/ChatGPT/Blender/Paint 3D MCP endpoints.',
    },
  ]);

  // MCP Connection Manager UI state
  const [selectedMcpId, setSelectedMcpId] = useState<string>('mcp-stark-local');
  const [syncingAll, setSyncingAll] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newServerName, setNewServerName] = useState('');
  const [newServerProvider, setNewServerProvider] = useState<McpProviderKind>('claude');
  const [newServerUrl, setNewServerUrl] = useState('');
  const [addServerError, setAddServerError] = useState<string | null>(null);
  const [bearerTokens, setBearerTokens] = useState<Record<string, string>>({});
  const [invokeKind, setInvokeKind] = useState<'tools/call' | 'resources/read'>('resources/read');
  const [invokeTarget, setInvokeTarget] = useState<string>('stark://lab/capabilities');
  const [invokeArgsJson, setInvokeArgsJson] = useState<string>('{"prompt": "sports car"}');
  const [invokingLive, setInvokingLive] = useState(false);
  const [invokeError, setInvokeError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && requestedTab) {
      setHubTab(requestedTab);
    }
  }, [open, requestedTab, requestedTabNonce]);

  const activeMcpConnection = useMemo(() => {
    return (
      mcpConnections.find((c) => c.id === selectedMcpId) ??
      mcpConnections[0] ??
      null
    );
  }, [mcpConnections, selectedMcpId]);

  useEffect(() => {
    if (!activeMcpConnection) return;
    if (
      invokeKind === 'resources/read' &&
      activeMcpConnection.resources.length > 0 &&
      !activeMcpConnection.resources.some((r) => r.uri === invokeTarget)
    ) {
      setInvokeTarget(activeMcpConnection.resources[0].uri);
    } else if (
      invokeKind === 'tools/call' &&
      activeMcpConnection.tools.length > 0 &&
      !activeMcpConnection.tools.some((t) => t.name === invokeTarget)
    ) {
      setInvokeTarget(activeMcpConnection.tools[0].name);
    }
  }, [activeMcpConnection, invokeKind, invokeTarget]);

  const mcpSummary = useMemo(
    () => summarizeMcpCapabilities(mcpConnections),
    [mcpConnections]
  );

  const isVoiceOn = voiceStatus === 'connected';
  const isVoiceConnecting = voiceStatus === 'connecting';

  const activeProviderMeta = useMemo(() => PROVIDER_META[provider], [provider]);

  if (!open) return null;

  const handleSendChat = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      provider,
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const actionSummary = await onExecuteStudioCommand(trimmed);

      let replyText = '';
      if (provider === 'gemini') {
        try {
          const resp = await fetch('/api/ai-hub/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              message: trimmed,
              provider,
              sceneContext: sceneContextSummary,
            }),
          });
          const data = (await resp.json()) as { reply?: string; error?: string };
          if (resp.ok && data.reply) {
            replyText = data.reply;
          } else {
            replyText = actionSummary
              ? `Executed in 3D Studio: ${actionSummary}`
              : data.error || 'Processed in Stark Studio.';
          }
        } catch {
          replyText = actionSummary
            ? `Executed in 3D Studio: ${actionSummary}`
            : 'Command received locally in Stark Studio.';
        }
      } else {
        const targetConn =
          mcpConnections.find((c) =>
            provider === 'claude_mcp' ? c.provider === 'claude' : c.provider === 'chatgpt'
          ) ?? activeMcpConnection;
        const endpointUrl = targetConn?.endpointUrl || '/api/mcp';
        const token = targetConn ? bearerTokens[targetConn.id] : undefined;
        try {
          const rpcResp = await fetch('/api/mcp/connect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              endpointUrl,
              action: 'tools/call',
              toolName: 'create_3d_object',
              toolArgs: { prompt: trimmed },
              bearerToken: token,
            }),
          });
          const rpcData = (await rpcResp.json()) as {
            ok?: boolean;
            latencyMs?: number;
            error?: string;
          };
          if (rpcResp.ok && rpcData.ok) {
            replyText = actionSummary
              ? `[${PROVIDER_META[provider].label} · ${endpointUrl}] Synced & executed (${rpcData.latencyMs ?? 0}ms): ${actionSummary}`
              : `[${PROVIDER_META[provider].label} · ${endpointUrl}] JSON-RPC tool response received (${rpcData.latencyMs ?? 0}ms).`;
          } else {
            replyText = actionSummary
              ? `[Local Fallback] Applied: ${actionSummary} (MCP note: ${rpcData.error ?? 'endpoint unreachable'})`
              : `[${PROVIDER_META[provider].label}] MCP error: ${rpcData.error ?? 'Connection failed.'}`;
          }
        } catch {
          replyText = actionSummary
            ? `Executed locally: ${actionSummary}`
            : 'MCP bridge could not reach the configured endpoint.';
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          provider,
          text: replyText,
          actionSummary: actionSummary ?? undefined,
        },
      ]);
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 40);
    } finally {
      setSending(false);
    }
  };

  const handleAddServerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateMcpEndpointUrl(newServerUrl);
    if (!validation.valid) {
      setAddServerError(validation.error || 'Invalid MCP server URL.');
      return;
    }
    const result = onAddMcpConnection(
      newServerName.trim() || `${newServerProvider.toUpperCase()} External MCP`,
      newServerProvider,
      validation.normalizedUrl
    );
    if (!result.ok) {
      setAddServerError(result.error || 'Unable to add MCP server.');
      return;
    }
    setAddServerError(null);
    setNewServerName('');
    setNewServerUrl('');
    setShowAddForm(false);
    if (result.created) {
      setSelectedMcpId(result.created.id);
      void onConnectMcpServer(result.created.id, result.created.endpointUrl);
    }
  };

  const handleRunLiveFetch = async () => {
    if (!activeMcpConnection || invokingLive) return;
    setInvokeError(null);
    let parsedArgs: Record<string, unknown> = {};
    if (invokeKind === 'tools/call') {
      try {
        const parsed = JSON.parse(invokeArgsJson.trim() || '{}') as unknown;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          setInvokeError('Tool arguments must be a valid JSON object.');
          return;
        }
        parsedArgs = parsed as Record<string, unknown>;
      } catch {
        setInvokeError('Invalid JSON syntax in tool arguments.');
        return;
      }
    }
    if (!invokeTarget.trim()) {
      setInvokeError(
        invokeKind === 'tools/call'
          ? 'Select or enter an MCP tool name.'
          : 'Select or enter an MCP resource URI.'
      );
      return;
    }
    setInvokingLive(true);
    try {
      await onFetchMcpToolOrResource(
        activeMcpConnection.id,
        invokeKind,
        invokeTarget.trim(),
        parsedArgs,
        bearerTokens[activeMcpConnection.id]
      );
    } finally {
      setInvokingLive(false);
    }
  };

  const handleCopySnippet = async (bridge: LocalAppBridgeSpec) => {
    try {
      await navigator.clipboard.writeText(bridge.snippet);
      setCopiedId(bridge.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  const handleDownloadBridgeFile = (bridge: LocalAppBridgeSpec) => {
    const blob = new Blob([bridge.snippet], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = bridge.exportFileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div
      role="dialog"
      aria-label="All-in-One AI Chat, MCP Connection Manager & Local App Connections"
      data-testid="ai-mcp-hub-popup"
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        ref={containerRef}
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-[#071022] border border-sky-400/50 shadow-2xl text-slate-100 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <DragHandleBar label="Drag AI & MCP Hub" />
        {/* Header */}
        <div className="px-4 py-3 bg-[#0a162e] border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Bot className="w-5 h-5 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-sky-100 truncate">
                All-in-One AI Voice &amp; Text Hub · MCP Connection Manager
              </h2>
              <p className="text-[10.5px] text-slate-400 truncate">
                Gemini AI · Claude MCP · ChatGPT MCP · Blender · Paint 3D · KiCad · Arduino IDE
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="ai-hub-voice-toggle"
              onClick={onToggleVoice}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                isVoiceOn
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-sky-500/20 border border-sky-400/60 text-sky-100 hover:bg-sky-500/30'
              }`}
            >
              {isVoiceConnecting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : isVoiceOn ? (
                <MicOff className="w-3.5 h-3.5" />
              ) : (
                <Mic className="w-3.5 h-3.5" />
              )}
              <span>{isVoiceOn ? 'Voice Live ON' : 'Start AI Voice'}</span>
            </button>
            <button
              type="button"
              aria-label="Close AI and MCP Hub"
              data-testid="ai-mcp-hub-close"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3 Popup Mode Tabs */}
        <div
          role="tablist"
          className="grid grid-cols-3 bg-[#081226] border-b border-slate-800 text-xs font-semibold"
        >
          <button
            type="button"
            role="tab"
            data-testid="ai-hub-tab-chat"
            aria-selected={hubTab === 'chat'}
            onClick={() => setHubTab('chat')}
            className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 cursor-pointer whitespace-nowrap ${
              hubTab === 'chat'
                ? 'border-sky-400 text-sky-200 bg-sky-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Voice &amp; Text Chat</span>
          </button>
          <button
            type="button"
            role="tab"
            data-testid="ai-hub-tab-mcp"
            aria-selected={hubTab === 'mcp'}
            onClick={() => setHubTab('mcp')}
            className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 cursor-pointer whitespace-nowrap ${
              hubTab === 'mcp'
                ? 'border-amber-400 text-amber-200 bg-amber-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Plug className="w-3.5 h-3.5" />
            <span>MCP Servers ({mcpSummary.connectedServers}/{mcpSummary.totalServers})</span>
          </button>
          <button
            type="button"
            role="tab"
            data-testid="ai-hub-tab-apps"
            aria-selected={hubTab === 'apps'}
            onClick={() => setHubTab('apps')}
            className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 cursor-pointer whitespace-nowrap ${
              hubTab === 'apps'
                ? 'border-emerald-400 text-emerald-200 bg-emerald-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Local Apps (Blender/Paint 3D)</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {hubTab === 'chat' && (
            <>
              <div className="grid grid-cols-3 gap-2">
                {(['gemini', 'claude_mcp', 'chatgpt_mcp'] as ProviderId[]).map((pid) => {
                  const meta = PROVIDER_META[pid];
                  const active = provider === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      data-testid={`ai-provider-${pid}`}
                      onClick={() => setProvider(pid)}
                      className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? meta.accent
                          : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="text-xs font-bold">{meta.label}</div>
                      <div className="text-[10px] opacity-80">{meta.badge}</div>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-400">{activeProviderMeta.desc}</p>

              <div className="flex flex-wrap gap-1.5">
                {[
                  'Create a sports car',
                  'ESP32 2 LED blink PCB',
                  'Car drive on highway traffic',
                  'Fix fan inside house',
                  'கார் கிரியேட் பண்ணு',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setInput(sample)}
                    className="px-2 py-1 rounded-md bg-slate-900 border border-slate-700 text-[10.5px] text-sky-200 hover:border-sky-400 cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>

              <div
                data-testid="ai-hub-chat-messages"
                className="h-64 overflow-y-auto rounded-xl bg-slate-950/90 border border-slate-800 p-3 space-y-2.5"
              >
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-sky-500/25 border border-sky-400/50 text-sky-50'
                          : 'bg-slate-900 border border-slate-700/80 text-slate-200'
                      }`}
                    >
                      <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                        {m.role === 'user' ? 'You' : PROVIDER_META[m.provider].label}
                      </div>
                      <div className="whitespace-pre-wrap">{m.text}</div>
                      {m.actionSummary && (
                        <div className="mt-1.5 px-2 py-1 rounded bg-emerald-500/15 border border-emerald-400/40 text-[10.5px] text-emerald-200 font-mono-tabular">
                          3D Action Applied: {m.actionSummary}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>

              <form onSubmit={handleSendChat} className="flex items-center gap-2">
                <input
                  type="text"
                  data-testid="ai-hub-chat-input"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type in Tamil or English (e.g., Create car, Build ESP32 PCB, Phone reels)..."
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  data-testid="ai-hub-chat-send"
                  disabled={sending || !input.trim()}
                  className="px-4 py-2 rounded-lg bg-sky-500 text-slate-950 font-bold text-xs hover:bg-sky-400 disabled:opacity-40 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {sending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>Send</span>
                </button>
              </form>
            </>
          )}

          {hubTab === 'mcp' && (
            <div data-testid="mcp-connection-manager" className="space-y-3">
              {/* Top MCP Manager Summary & Actions */}
              <div className="rounded-xl bg-slate-900/90 border border-amber-400/40 p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                    <Terminal className="w-4 h-4 text-amber-400" />
                    <span>MCP Connection Manager (JSON-RPC 2.0)</span>
                  </div>
                  <div className="text-[10.5px] font-mono-tabular text-slate-300 mt-0.5">
                    {mcpSummary.connectedServers}/{mcpSummary.totalServers} active · {mcpSummary.totalTools} tools · {mcpSummary.totalResources} resources
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-testid="mcp-sync-all-btn"
                    disabled={syncingAll}
                    onClick={async () => {
                      setSyncingAll(true);
                      try {
                        await onSyncAllMcpServers();
                      } finally {
                        setSyncingAll(false);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-bold hover:bg-amber-300 disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingAll ? 'animate-spin' : ''}`} />
                    <span>{syncingAll ? 'Syncing...' : 'Sync All'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="mcp-add-server-toggle"
                    onClick={() => {
                      setShowAddForm((prev) => !prev);
                      setAddServerError(null);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-sky-200 hover:border-sky-400 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Server</span>
                  </button>
                </div>
              </div>

              {/* Add External MCP Server Form */}
              {showAddForm && (
                <form
                  onSubmit={handleAddServerSubmit}
                  data-testid="mcp-add-server-form"
                  className="rounded-xl bg-slate-950/90 border border-sky-400/45 p-3 space-y-2"
                >
                  <div className="text-[11px] font-bold text-sky-200">
                    Connect External AI MCP Server (Claude / ChatGPT / Custom HTTPS)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      aria-label="MCP Server Name"
                      data-testid="mcp-new-name-input"
                      value={newServerName}
                      onChange={(e) => setNewServerName(e.target.value)}
                      placeholder="Server Name (e.g. Claude Remote)"
                      className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-slate-100"
                    />
                    <select
                      aria-label="MCP Provider Type"
                      data-testid="mcp-new-provider-select"
                      value={newServerProvider}
                      onChange={(e) => setNewServerProvider(e.target.value as McpProviderKind)}
                      className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-slate-100"
                    >
                      <option value="claude">Claude (MCP)</option>
                      <option value="chatgpt">ChatGPT (MCP)</option>
                      <option value="custom">Custom HTTP/SSE MCP</option>
                    </select>
                    <input
                      type="text"
                      aria-label="MCP Endpoint URL"
                      data-testid="mcp-new-url-input"
                      value={newServerUrl}
                      onChange={(e) => setNewServerUrl(e.target.value)}
                      placeholder="https://mcp.example.com/rpc or /api/mcp"
                      className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 font-mono-tabular text-xs text-sky-200"
                    />
                  </div>
                  {addServerError && (
                    <div
                      data-testid="mcp-add-error"
                      className="text-[11px] text-rose-300 font-medium"
                    >
                      {addServerError}
                    </div>
                  )}
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="px-2.5 py-1 rounded bg-slate-800 text-slate-300 text-[11px] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      data-testid="mcp-add-submit-btn"
                      className="px-3 py-1 rounded bg-sky-500 text-slate-950 text-[11px] font-bold hover:bg-sky-400 cursor-pointer"
                    >
                      Save &amp; Connect
                    </button>
                  </div>
                </form>
              )}

              {/* Connection Cards */}
              <div className="space-y-2">
                {mcpConnections.map((conn) => {
                  const isSelected = activeMcpConnection?.id === conn.id;
                  const statusBadgeCls =
                    conn.status === 'connected'
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : conn.status === 'connecting'
                        ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                        : conn.status === 'error'
                          ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                          : 'bg-slate-800 border-slate-700 text-slate-300';

                  return (
                    <div
                      key={conn.id}
                      data-testid={`mcp-card-${conn.id}`}
                      className={`rounded-xl p-3 border transition-colors space-y-2 ${
                        isSelected
                          ? 'bg-slate-900 border-sky-400/70'
                          : 'bg-slate-900/75 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-100 truncate">
                              {conn.name}
                            </span>
                            <span
                              data-testid={`mcp-status-badge-${conn.id}`}
                              className={`px-1.5 py-0.5 rounded text-[9.5px] font-semibold border whitespace-nowrap ${statusBadgeCls}`}
                            >
                              {conn.status === 'connected'
                                ? `Connected${conn.latencyMs !== undefined ? ` · ${conn.latencyMs}ms` : ''}`
                                : conn.status === 'connecting'
                                  ? 'Connecting...'
                                  : conn.status === 'error'
                                    ? 'Error'
                                    : 'Standby'}
                            </span>
                            {conn.status === 'connected' && (
                              <span className="text-[10px] font-mono-tabular text-sky-300 whitespace-nowrap">
                                {conn.tools.length}T · {conn.resources.length}R
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400 truncate mt-0.5">
                            {conn.description}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setSelectedMcpId(conn.id)}
                            className={`px-2 py-1 rounded text-[10px] font-semibold border cursor-pointer whitespace-nowrap ${
                              isSelected
                                ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                                : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                            }`}
                          >
                            {isSelected ? 'Inspecting' : 'Inspect'}
                          </button>
                          <button
                            type="button"
                            data-testid={`mcp-connect-btn-${conn.id}`}
                            disabled={conn.status === 'connecting'}
                            onClick={() => {
                              setSelectedMcpId(conn.id);
                              void onConnectMcpServer(
                                conn.id,
                                conn.endpointUrl,
                                bearerTokens[conn.id]
                              );
                            }}
                            className="px-2.5 py-1 rounded bg-amber-400 text-slate-950 text-[10.5px] font-bold hover:bg-amber-300 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                          >
                            {conn.status === 'connecting' ? 'Syncing...' : 'Connect & Sync'}
                          </button>
                          {!conn.builtIn && (
                            <button
                              type="button"
                              aria-label={`Remove ${conn.name}`}
                              onClick={() => onRemoveMcpConnection(conn.id)}
                              className="p-1 rounded bg-slate-800 text-slate-400 hover:text-rose-300 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                        <input
                          type="text"
                          aria-label={`${conn.name} Endpoint URL`}
                          data-testid={`mcp-endpoint-input-${conn.id}`}
                          value={conn.endpointUrl}
                          onChange={(e) => onUpdateMcpEndpoint(conn.id, e.target.value)}
                          placeholder="/api/mcp or https://..."
                          className="sm:col-span-2 px-2 py-1 rounded bg-slate-950 border border-slate-800 font-mono-tabular text-[10.5px] text-sky-200"
                        />
                        <input
                          type="password"
                          aria-label={`${conn.name} Optional Bearer Token`}
                          value={bearerTokens[conn.id] ?? ''}
                          onChange={(e) =>
                            setBearerTokens((prev) => ({ ...prev, [conn.id]: e.target.value }))
                          }
                          placeholder="Bearer token (optional)"
                          className="px-2 py-1 rounded bg-slate-950 border border-slate-800 font-mono-tabular text-[10.5px] text-slate-200"
                        />
                      </div>

                      {conn.errorMessage && (
                        <div
                          data-testid={`mcp-error-${conn.id}`}
                          className="text-[10.5px] text-rose-300 font-mono-tabular"
                        >
                          {conn.errorMessage}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Real-Time MCP Tool & Resource Data Fetch Explorer */}
              {activeMcpConnection && (
                <div
                  data-testid="mcp-live-explorer"
                  className="rounded-xl bg-slate-950/90 border border-sky-400/40 p-3 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-sky-200">
                      <Database className="w-4 h-4 text-sky-400" />
                      <span>Real-Time Data Fetch · {activeMcpConnection.name}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setInvokeKind('resources/read');
                          if (activeMcpConnection.resources[0]) {
                            setInvokeTarget(activeMcpConnection.resources[0].uri);
                          }
                        }}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                          invokeKind === 'resources/read'
                            ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                            : 'bg-slate-900 border-slate-700 text-slate-400'
                        }`}
                      >
                        Resources ({activeMcpConnection.resources.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setInvokeKind('tools/call');
                          if (activeMcpConnection.tools[0]) {
                            setInvokeTarget(activeMcpConnection.tools[0].name);
                          }
                        }}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                          invokeKind === 'tools/call'
                            ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                            : 'bg-slate-900 border-slate-700 text-slate-400'
                        }`}
                      >
                        Tools ({activeMcpConnection.tools.length})
                      </button>
                    </div>
                  </div>

                  {/* Discovered Tools / Resources Chips */}
                  {invokeKind === 'tools/call' && activeMcpConnection.tools.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {activeMcpConnection.tools.map((t) => (
                        <button
                          key={t.name}
                          type="button"
                          onClick={() => setInvokeTarget(t.name)}
                          title={t.description}
                          className={`px-2 py-1 rounded text-[10px] font-mono-tabular border cursor-pointer ${
                            invokeTarget === t.name
                              ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-sky-400/50'
                          }`}
                        >
                          {t.name}
                        </button>
                      ))}
                    </div>
                  )}

                  {invokeKind === 'resources/read' && activeMcpConnection.resources.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {activeMcpConnection.resources.map((r) => (
                        <button
                          key={r.uri}
                          type="button"
                          onClick={() => setInvokeTarget(r.uri)}
                          title={r.description || r.name}
                          className={`px-2 py-1 rounded text-[10px] font-mono-tabular border cursor-pointer ${
                            invokeTarget === r.uri
                              ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-sky-400/50'
                          }`}
                        >
                          {r.uri}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      aria-label={invokeKind === 'tools/call' ? 'MCP Tool Name' : 'MCP Resource URI'}
                      data-testid="mcp-invoke-target-input"
                      value={invokeTarget}
                      onChange={(e) => setInvokeTarget(e.target.value)}
                      placeholder={
                        invokeKind === 'tools/call' ? 'Tool name (e.g. create_3d_object)' : 'Resource URI'
                      }
                      className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 font-mono-tabular text-[11px] text-sky-200"
                    />
                    <button
                      type="button"
                      data-testid="mcp-fetch-live-btn"
                      disabled={invokingLive}
                      onClick={() => void handleRunLiveFetch()}
                      className="px-3 py-1.5 rounded bg-emerald-500 text-slate-950 text-[11px] font-bold hover:bg-emerald-400 disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {invokingLive ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      <span>Fetch Real-Time Data</span>
                    </button>
                  </div>

                  {invokeKind === 'tools/call' && (
                    <input
                      type="text"
                      aria-label="MCP Tool JSON Arguments"
                      value={invokeArgsJson}
                      onChange={(e) => setInvokeArgsJson(e.target.value)}
                      placeholder='{"prompt": "sports car"}'
                      className="w-full px-2.5 py-1 rounded bg-slate-900 border border-slate-800 font-mono-tabular text-[10.5px] text-slate-200"
                    />
                  )}

                  {invokeError && (
                    <div className="text-[10.5px] text-rose-300">{invokeError}</div>
                  )}

                  {activeMcpConnection.lastFetch && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-mono-tabular text-slate-400">
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <Activity className="w-3 h-3" />
                          <span>
                            {activeMcpConnection.lastFetch.kind} · {activeMcpConnection.lastFetch.target}
                          </span>
                        </span>
                        <span>
                          {activeMcpConnection.lastFetch.latencyMs ?? 0}ms
                        </span>
                      </div>
                      <pre
                        data-testid="mcp-live-data-output"
                        className="p-2.5 rounded-lg bg-black/70 border border-slate-800 text-[10.5px] font-mono-tabular text-emerald-200 overflow-x-auto max-h-40 whitespace-pre-wrap"
                      >
                        {activeMcpConnection.lastFetch.dataPreview}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              {/* Desktop MCP Client Config Templates */}
              <div className="space-y-2 pt-1">
                {LOCAL_APP_BRIDGES.filter((b) =>
                  ['claude', 'chatgpt', 'gemini_mcp'].includes(b.id)
                ).map((bridge) => (
                  <div
                    key={bridge.id}
                    className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-slate-100">{bridge.name}</div>
                        <div className="text-[10px] text-slate-400">{bridge.protocol}</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopySnippet(bridge)}
                          className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-[10px] text-sky-200 hover:border-sky-400 flex items-center gap-1 cursor-pointer"
                        >
                          {copiedId === bridge.id ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedId === bridge.id ? 'Copied' : 'Copy JSON'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadBridgeFile(bridge)}
                          className="px-2 py-1 rounded bg-sky-500/20 border border-sky-400/50 text-[10px] text-sky-200 hover:bg-sky-500/30 flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>Config</span>
                        </button>
                      </div>
                    </div>
                    <pre className="p-2 rounded bg-slate-950 border border-slate-800 text-[10px] font-mono-tabular text-slate-300 overflow-x-auto max-h-24">
                      {bridge.snippet}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}

          {hubTab === 'apps' && (
            <div data-testid="local-app-bridges-panel" className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {LOCAL_APP_BRIDGES.filter((b) =>
                ['blender', 'paint3d', 'kicad', 'arduino_ide'].includes(b.id)
              ).map((bridge) => (
                <div
                  key={bridge.id}
                  data-testid={`local-bridge-${bridge.id}`}
                  className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-emerald-200">{bridge.name}</span>
                      <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-300">
                        Local Sync
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono-tabular">
                      {bridge.protocol}
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">{bridge.description}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(bridge.id === 'blender' || bridge.id === 'paint3d') && (
                      <button
                        type="button"
                        onClick={() => onExportGlbForLocalApp(bridge.name)}
                        className="flex-1 py-1.5 px-2 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-[10.5px] font-semibold text-emerald-100 hover:bg-emerald-500/30 flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Sync .GLB</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDownloadBridgeFile(bridge)}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-slate-800 border border-slate-700 text-[10.5px] font-semibold text-sky-200 hover:border-sky-400 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>{bridge.exportFileName}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
