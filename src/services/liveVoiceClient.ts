import type { LiveVoiceStatus, VoiceToolCommand } from '../types/hololab';
import {
  base64Pcm16ToFloat32,
  downsampleFloat32Buffer,
  float32ToPcm16Base64,
} from '../utils/voiceAudioLogic';
import {
  cancelAllBrowserSpeech,
  setGeminiLiveVoiceActive,
} from '../utils/voiceReplySpeaker';

export interface LiveVoiceCallbacks {
  onStatusChange: (status: LiveVoiceStatus, error?: string) => void;
  onUserTranscript: (text: string) => void;
  onAssistantTranscript: (text: string) => void;
  onToolCommand: (command: VoiceToolCommand) => void;
  onSpeakingChange: (speaking: boolean) => void;
}

function createAudioContext(preferredSampleRate?: number): AudioContext {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Web Audio API is unavailable in this browser.');
  }
  if (preferredSampleRate) {
    try {
      return new AudioCtx({ sampleRate: preferredSampleRate });
    } catch {
      return new AudioCtx();
    }
  }
  return new AudioCtx();
}

export class GeminiLiveVoiceClient {
  private callbacks: LiveVoiceCallbacks;
  private ws: WebSocket | null = null;
  private inputCtx: AudioContext | null = null;
  private outputCtx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private silentSink: GainNode | null = null;
  private nextStartTime = 0;
  private scheduledSources = new Set<AudioBufferSourceNode>();
  private active = false;
  private readyForAudio = false;
  private lastError: string | null = null;

  constructor(callbacks: LiveVoiceCallbacks) {
    this.callbacks = callbacks;
  }

  public async connect(initialContext?: string): Promise<void> {
    if (this.active) return;
    this.lastError = null;
    this.readyForAudio = false;
    this.callbacks.onStatusChange('connecting');

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Microphone unavailable in this browser.');
      }

      try {
        this.micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
      } catch {
        this.micStream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
      }

      this.inputCtx = createAudioContext(16000);
      this.outputCtx = createAudioContext(24000);
      if (this.inputCtx.state === 'suspended') {
        await this.inputCtx.resume();
      }
      if (this.outputCtx.state === 'suspended') {
        await this.outputCtx.resume();
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/live`;
      const ws = new WebSocket(wsUrl);
      this.ws = ws;
      this.active = true;

      ws.onopen = () => {
        // Wait for server { type: 'ready' } before streaming mic audio
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as Record<string, unknown>;
          if (msg.type === 'ready') {
            if (!this.readyForAudio) {
              this.readyForAudio = true;
              setGeminiLiveVoiceActive(true);
              cancelAllBrowserSpeech();
              this.startMicStreaming();
              this.callbacks.onStatusChange('connected');
              if (initialContext) {
                this.sendContextUpdate(initialContext);
              }
            }
          } else if (msg.type === 'audio' && typeof msg.data === 'string') {
            cancelAllBrowserSpeech();
            this.scheduleAudioChunk(msg.data);
          } else if (msg.type === 'interrupted') {
            this.clearPlaybackQueue();
          } else if (msg.type === 'inputTranscript' && typeof msg.text === 'string') {
            this.callbacks.onUserTranscript(msg.text);
          } else if (msg.type === 'outputTranscript' && typeof msg.text === 'string') {
            this.callbacks.onAssistantTranscript(msg.text);
          } else if (msg.type === 'toolCommand' && msg.command) {
            this.callbacks.onToolCommand(msg.command as VoiceToolCommand);
          } else if (msg.type === 'error' && typeof msg.message === 'string') {
            this.lastError = msg.message;
            this.callbacks.onStatusChange('error', msg.message);
          }
        } catch {
          // ignore malformed frame
        }
      };

      ws.onerror = () => {
        if (!this.lastError) {
          this.lastError = 'Live voice connection failed.';
          this.callbacks.onStatusChange('error', this.lastError);
        }
      };

      ws.onclose = () => {
        const hadError = Boolean(this.lastError);
        this.cleanupResources();
        if (!hadError) {
          this.callbacks.onStatusChange('disconnected');
        }
      };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to start Gemini Live voice.';
      this.lastError = message;
      this.cleanupResources();
      this.callbacks.onStatusChange('error', message);
    }
  }

  public sendContextUpdate(text: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.readyForAudio) {
      this.ws.send(JSON.stringify({ type: 'text', text }));
    }
  }

  private cleanupResources(): void {
    this.active = false;
    this.readyForAudio = false;
    setGeminiLiveVoiceActive(false);
    this.clearPlaybackQueue();

    if (this.processor) {
      try {
        this.processor.disconnect();
      } catch {
        // ignore
      }
      this.processor.onaudioprocess = null;
      this.processor = null;
    }
    if (this.silentSink) {
      try {
        this.silentSink.disconnect();
      } catch {
        // ignore
      }
      this.silentSink = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.inputCtx) {
      void this.inputCtx.close();
      this.inputCtx = null;
    }
    if (this.outputCtx) {
      void this.outputCtx.close();
      this.outputCtx = null;
    }
    if (this.ws) {
      const socket = this.ws;
      this.ws = null;
      try {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onerror = null;
        socket.onclose = null;
        if (
          socket.readyState === WebSocket.OPEN ||
          socket.readyState === WebSocket.CONNECTING
        ) {
          socket.close();
        }
      } catch {
        // ignore close error
      }
    }
    this.callbacks.onSpeakingChange(false);
  }

  public disconnect(): void {
    this.lastError = null;
    this.cleanupResources();
    this.callbacks.onStatusChange('disconnected');
  }

  private startMicStreaming(): void {
    if (!this.inputCtx || !this.micStream || this.processor) return;

    const source = this.inputCtx.createMediaStreamSource(this.micStream);
    const processor = this.inputCtx.createScriptProcessor(4096, 1, 1);
    // Zero-gain sink keeps ScriptProcessor ticking WITHOUT routing mic to speakers (zero echo/feedback)
    const silentSink = this.inputCtx.createGain();
    silentSink.gain.value = 0;

    this.processor = processor;
    this.silentSink = silentSink;

    source.connect(processor);
    processor.connect(silentSink);
    silentSink.connect(this.inputCtx.destination);

    const actualSampleRate = this.inputCtx.sampleRate;

    processor.onaudioprocess = (e) => {
      if (
        !this.active ||
        !this.readyForAudio ||
        !this.ws ||
        this.ws.readyState !== WebSocket.OPEN
      ) {
        return;
      }
      const rawSamples = e.inputBuffer.getChannelData(0);
      const resampled = downsampleFloat32Buffer(rawSamples, actualSampleRate, 16000);
      const base64 = float32ToPcm16Base64(resampled);
      this.ws.send(JSON.stringify({ type: 'audio', data: base64 }));
    };
  }

  private scheduleAudioChunk(base64Pcm: string): void {
    if (!this.outputCtx) return;
    if (this.outputCtx.state === 'suspended') {
      void this.outputCtx.resume();
    }
    const float32 = base64Pcm16ToFloat32(base64Pcm);
    if (float32.length === 0) return;

    const audioBuffer = this.outputCtx.createBuffer(1, float32.length, 24000);
    audioBuffer.copyToChannel(new Float32Array(float32), 0);

    const source = this.outputCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.outputCtx.destination);

    const now = this.outputCtx.currentTime;
    if (this.nextStartTime < now) {
      this.nextStartTime = now + 0.03;
    }

    source.start(this.nextStartTime);
    this.nextStartTime += audioBuffer.duration;
    this.scheduledSources.add(source);
    this.callbacks.onSpeakingChange(true);

    source.onended = () => {
      this.scheduledSources.delete(source);
      if (this.scheduledSources.size === 0) {
        this.callbacks.onSpeakingChange(false);
      }
    };
  }

  private clearPlaybackQueue(): void {
    for (const src of this.scheduledSources) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    this.scheduledSources.clear();
    this.nextStartTime = 0;
    this.callbacks.onSpeakingChange(false);
  }
}
