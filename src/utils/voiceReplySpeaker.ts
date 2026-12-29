import {
  findPbrSurfaceTextureByVoiceQuery,
  PBR_SURFACE_TEXTURE_CATALOG,
} from './pbrSurfaceTextureCatalog';

const TAMIL_UNICODE_RE = /[\u0B80-\u0BFF]/;

export function detectSpeechLocale(text: string): 'ta-IN' | 'en-US' {
  return TAMIL_UNICODE_RE.test(text) ? 'ta-IN' : 'en-US';
}

export function sanitizeVoiceReplyForSpeech(rawText: string): string {
  return rawText
    .replace(/\[[^\]]+\]/g, ' ')
    .replace(/[*_`#~>|]/g, ' ')
    .replace(/\bM:\d+\.\d+\b|\bR:\d+\.\d+\b|\bCC:\d+\.\d+\b/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface ConversationalVoiceContext {
  modelName: string;
  partCount: number;
  selectedPartName: string;
  drawnCount: number;
}

/**
 * Generates an instant conversational answer when the user speaks a question or greeting
 * (in Tamil or English) so voice communication always replies with a helpful spoken answer.
 */
export function buildLocalConversationalVoiceAnswer(
  input: string,
  context: ConversationalVoiceContext
): {
  reply: string;
  pbrTextureId?: string;
} | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  const isTamil = TAMIL_UNICODE_RE.test(trimmed);

  // 1. Check if the user is asking to apply one of the 50+ PBR Surface Textures by voice
  if (
    /(apply|set|use|change\s+to|make\s+it|texture|material|finish|டெக்ஸ்சர்|மெட்டீரியல்|மாத்து)/i.test(
      lower
    )
  ) {
    const matchedTex = findPbrSurfaceTextureByVoiceQuery(trimmed);
    if (matchedTex) {
      const targetLabel =
        context.selectedPartName && context.selectedPartName !== 'None'
          ? context.selectedPartName
          : context.modelName;
      return {
        pbrTextureId: matchedTex.id,
        reply: isTamil
          ? `${targetLabel} பகுதிக்கு ${matchedTex.name} பிபிஆர் சர்பேஸ் டெக்ஸ்சர் வெற்றிகரமாகப் பொருத்தப்பட்டது.`
          : `Applied ${matchedTex.name} PBR surface texture to ${targetLabel}.`,
      };
    }
  }

  // 2. Greetings / "Can you hear me?" / "Why are you not replying?"
  if (
    /^(hi|hello|hey|jarvis|vanakkam|வணக்கம்|ஹலோ|ஹாய்)\b/i.test(lower) ||
    /(can you hear me|are you there|speak to me|reply to me|answer me|கேக்குதா|பதில் சொல்லு|பேசு)/i.test(
      lower
    )
  ) {
    return {
      reply: isTamil
        ? `வணக்கம்! நான் ஸ்டார்க் ஹாலோலேப் குரல் உதவியாளர். தற்போது ${context.modelName} மாடல் (${context.partCount} பாகங்கள்) தயாராக உள்ளது. நான் உங்களுக்கு எப்படி உதவட்டும்?`
        : `Hello! Stark HoloLab Voice Assistant is online and replying clearly. You are viewing ${context.modelName} with ${context.partCount} parts. How can I help you engineer today?`,
    };
  }

  // 3. Questions about the active 3D model or part count
  if (
    /(what is this model|which model|current model|how many parts|what object is this|இது என்ன மாடல்|எத்தனை பாகங்கள்|என்ன ஆப்ஜெக்ட்)/i.test(
      lower
    )
  ) {
    const selInfo =
      context.selectedPartName && context.selectedPartName !== 'None'
        ? ` Selected part: ${context.selectedPartName}.`
        : '';
    return {
      reply: isTamil
        ? `தற்போது ஆய்வகத்தில் ${context.modelName} மாடல் உள்ளது. இதில் ${context.partCount} 3D பாகங்களும் ${context.drawnCount} வரையப்பட்ட பொருட்களும் உள்ளன.`
        : `The active 3D model is ${context.modelName}, containing ${context.partCount} precision parts and ${context.drawnCount} studio objects.${selInfo}`,
    };
  }

  // 4. Questions about available surface textures / materials
  if (
    /(how many textures|what textures|list textures|surface textures|pbr library|என்ன டெக்ஸ்சர்)/i.test(
      lower
    )
  ) {
    return {
      reply: isTamil
        ? `ஸ்டுடியோவில் பிரஷ்ட் மெட்டல், கார்பன் ஃபைபர், வெதர்டு ரஸ்ட் உட்பட ${PBR_SURFACE_TEXTURE_CATALOG.length} பிபிஆர் சர்பேஸ் டெக்ஸ்சர்கள் உள்ளன. அவற்றை எந்த 3D பாகத்தின் மீதும் இழுத்துப் போடலாம்.`
        : `The Hand Draw Studio provides ${PBR_SURFACE_TEXTURE_CATALOG.length} pre-defined PBR surface textures including Brushed Metal, Carbon Fiber, and Weathered Rust that you can drag and drop onto any 3D part.`,
    };
  }

  return null;
}

let sharedConfirmAudioCtx: AudioContext | null = null;

function playSubtleReplyChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedConfirmAudioCtx) {
      sharedConfirmAudioCtx = new AudioCtx();
    }
    if (sharedConfirmAudioCtx.state === 'suspended') {
      void sharedConfirmAudioCtx.resume();
    }
    const now = sharedConfirmAudioCtx.currentTime;
    const osc = sharedConfirmAudioCtx.createOscillator();
    const gain = sharedConfirmAudioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.09); // A5
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(sharedConfirmAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  } catch {
    // ignore Web Audio restriction
  }
}

let geminiLiveVoiceActive = false;

export function setGeminiLiveVoiceActive(active: boolean): void {
  geminiLiveVoiceActive = active;
  if (active) {
    cancelAllBrowserSpeech();
  }
}

export function isGeminiLiveVoiceActive(): boolean {
  return geminiLiveVoiceActive;
}

export function cancelAllBrowserSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore speech cancel restrictions
  }
}

export function speakVoiceReply(
  rawText: string,
  options?: {
    enabled?: boolean;
    onStart?: () => void;
    onEnd?: () => void;
    forceBrowserFallback?: boolean;
  }
): boolean {
  if (options?.enabled === false) return false;
  const cleaned = sanitizeVoiceReplyForSpeech(rawText);
  if (!cleaned) return false;

  // SINGLE VOICE RULE: When Gemini Live voice is active, NEVER also speak via browser speechSynthesis!
  // Otherwise both Gemini's male voice ("Charon") and the browser's female voice talk simultaneously.
  if (geminiLiveVoiceActive && !options?.forceBrowserFallback) {
    cancelAllBrowserSpeech();
    return false;
  }

  playSubtleReplyChime();

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options?.onStart?.();
    options?.onEnd?.();
    return false;
  }

  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    if (synth.paused) {
      synth.resume();
    }

    const locale = detectSpeechLocale(cleaned);
    const utter = new SpeechSynthesisUtterance(cleaned);
    utter.lang = locale;
    utter.rate = locale === 'ta-IN' ? 0.98 : 1.03;
    utter.pitch = 1.0;
    utter.volume = 1.0;

    const voices = synth.getVoices();
    if (voices.length > 0) {
      const langPrefix = locale === 'ta-IN' ? 'ta' : 'en';
      const preferred =
        voices.find((v) => v.lang.toLowerCase().startsWith(locale.toLowerCase())) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
      if (preferred) {
        utter.voice = preferred;
      }
    }

    utter.onstart = () => {
      options?.onStart?.();
    };
    utter.onend = () => {
      options?.onEnd?.();
    };
    utter.onerror = () => {
      options?.onEnd?.();
    };

    options?.onStart?.();
    synth.speak(utter);
    return true;
  } catch {
    options?.onEnd?.();
    return false;
  }
}
