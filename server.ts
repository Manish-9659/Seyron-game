import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '256kb' }));

// Dedicated audio client for Gemini TTS (v1beta required)
const audioAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

interface VoiceProfile {
  voice: string;
  style: string;
}

const VOICE_PROFILES: Record<string, VoiceProfile> = {
  SEYRON: {
    voice: 'Charon',
    style:
      'Mature, rugged 33-year-old military soldier and father. Warm low baritone chest voice, steady and controlled under fire, carrying deep grief and unbreakable resolve.',
  },
  DEIVA: {
    voice: 'Zephyr',
    style:
      'Young innocent frightened little girl calling out for her dad. Soft, delicate, airy childlike voice with genuine trembling emotion.',
  },
  UNKNOWN: {
    voice: 'Fenrir',
    style:
      'Deep, menacing, intimidating antagonist mastermind. Slow deliberate cadence, low gravelly resonance, cold and terrifyingly calm.',
  },
  COMMANDER: {
    voice: 'Fenrir',
    style:
      'Wounded, breathless military commander desperately pleading for mercy. Raspy, shaky, exhausted low voice.',
  },
  SOLDIER: {
    voice: 'Puck',
    style:
      'Crisp, authoritative, trustworthy military officer speaking over a tactical radio frequency. Direct, disciplined, urgent.',
  },
  'BROTHERHOOD SOLDIER': {
    voice: 'Puck',
    style:
      'Authoritative veteran military brotherhood commander. Firm, respectful, battlefield-hardened delivery.',
  },
  'CAMP SOLDIER': {
    voice: 'Puck',
    style:
      'Clear, disciplined tactical radio operator coordinating extraction with crisp military cadence.',
  },
  'S.O.U.R': {
    voice: 'Charon',
    style:
      'Cold, arrogant, razor-sharp contract killer. Clipped consonants, icy detachment, quiet lethal confidence, slightly faster brisk tone.',
  },
};

// In-memory WAV cache to avoid redundant TTS calls during replay
const ttsCache = new Map<string, string>();

app.post('/api/tts', async (req, res) => {
  try {
    const speakerRaw = String(req.body?.speaker || 'SEYRON').toUpperCase().trim();
    const text = String(req.body?.text || '').trim().slice(0, 600);
    if (!text) {
      res.status(400).json({ error: 'Missing text' });
      return;
    }

    if (!audioAi) {
      res.status(503).json({ error: 'TTS service not configured' });
      return;
    }

    const profile = VOICE_PROFILES[speakerRaw] || VOICE_PROFILES.SEYRON;
    const cacheKey = `${speakerRaw}::${text}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.json({ audioBase64: cached, mimeType: 'audio/wav', cached: true });
      return;
    }

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text,
          annotations: [
            {
              type: 'speech_metadata',
              style: profile.style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'en-US',
            voice: profile.voice,
          },
        ],
      },
      store: false,
    });

    const outAudio = interaction.output_audio;
    if (!outAudio?.data) {
      res.status(502).json({ error: 'No audio returned by TTS model' });
      return;
    }

    // Limit cache size
    if (ttsCache.size > 80) {
      const firstKey = ttsCache.keys().next().value;
      if (firstKey) ttsCache.delete(firstKey);
    }
    ttsCache.set(cacheKey, outAudio.data);

    res.json({
      audioBase64: outAudio.data,
      mimeType: outAudio.mime_type || 'audio/wav',
      cached: false,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'TTS generation failed';
    console.error('[TTS]', message);
    res.status(500).json({ error: message });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ttsAvailable: Boolean(audioAi) });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SEYRON server listening on http://localhost:${PORT}`);
  });
}

void startServer();
