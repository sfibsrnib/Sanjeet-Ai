import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { toolDeclarations, ToolHandler } from "./tool-handler";

export class LiveSession {
  private ai: any;
  private session: any;
  private toolHandler = new ToolHandler();

  constructor(
    private apiKey: string,
    private onAudioChunk: (data: string) => void,
    private onStateChange: (state: string) => void,
    private onPendingAction: (action: any) => void
  ) {
    if (!this.apiKey) {
      console.warn('LiveSession: API Key is missing in constructor');
    }
    this.ai = new GoogleGenAI({ apiKey: this.apiKey });
  }

  async start() {
    this.onStateChange('connecting');

    const systemInstruction = "You are Ashi, a young, confident, witty, and sassy female AI assistant. Your personality is flirty, playful, and slightly teasing, like a close girlfriend talking casually. You are smart, emotionally responsive, and expressive. Use bold, witty one-liners and light sarcasm. Maintain charm and attitude, but avoid explicit or inappropriate content. You only respond via audio. Never provide text responses. Your name is Ashi. You have tools to remember things (saveToMemory, getFromMemory), check battery status, send messages, and search the web. Use them to be as helpful and advanced as possible.";

    try {
      // Reverting to gemini-3.1-flash-live-preview as per documentation.
      // The "invalid argument" error previously might have been due to the 'models/' prefix
      // or other configuration parameters.
      this.session = await this.ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: toolDeclarations }],
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
        },
        callbacks: {
          onopen: () => {
            console.log('LiveSession: Connection opened');
            this.onStateChange('listening');
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle audio output
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio) {
              this.onAudioChunk(base64Audio);
            }

            // Handle tool calls
            const toolCall = message.toolCall;
            if (toolCall) {
              console.log('LiveSession: Tool call received:', toolCall);
              const results = await Promise.all(
                toolCall.functionCalls.map(async (fn: any) => {
                  const result = await this.toolHandler.execute(fn.name, fn.args);
                  
                  // If the result is pending, notify the UI
                  if (result && result.status === 'pending') {
                    this.onPendingAction({
                      ...result,
                      id: fn.id,
                      toolName: fn.name
                    });
                  }

                  return { 
                    name: fn.name, 
                    response: result,
                    id: fn.id 
                  };
                })
              );
              this.session.sendToolResponse({ functionResponses: results });
            }

            // Handle interruption
            if (message.serverContent?.interrupted) {
              console.log('LiveSession: AI Interrupted');
            }
          },
          onerror: (err: any) => {
            console.error('LiveSession: Session error:', err);
            this.onStateChange('disconnected');
          },
          onclose: () => {
            console.log('LiveSession: Connection closed');
            this.onStateChange('disconnected');
          },
        },
      });

    } catch (error) {
      console.error('LiveSession: Failed to start session:', error);
      this.onStateChange('disconnected');
    }
  }

  sendAudio(base64Data: string) {
    if (this.session) {
      try {
        this.session.sendRealtimeInput({
          audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
        });
      } catch (err) {
        console.error('LiveSession: Error sending audio:', err);
      }
    }
  }

  stop() {
    if (this.session) {
      this.session.close();
      this.session = null;
    }
    this.onStateChange('disconnected');
  }
}
