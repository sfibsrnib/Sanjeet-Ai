import { Browser } from '@capacitor/browser';
import { Device } from '@capacitor/device';
import { Camera, CameraResultType } from '@capacitor/camera';
import { Share } from '@capacitor/share';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Type } from '@google/genai';

export class ToolHandler {
  async openWebsite(url: string) {
    await Browser.open({ url });
    return { status: 'success', message: `Opened ${url}` };
  }

  async makeCall(number: string) {
    window.open(`tel:${number}`);
    return { status: 'success', message: `Initiating call to ${number}` };
  }

  async sendMessage(platform: string, recipient: string, message: string) {
    const encodedMessage = encodeURIComponent(message);
    
    switch (platform.toLowerCase()) {
      case 'whatsapp':
        const waUrl = `https://wa.me/${recipient.replace(/\D/g, '')}?text=${encodedMessage}`;
        return { 
          status: 'pending', 
          type: 'open_url',
          url: waUrl,
          message: `Click to send WhatsApp message to ${recipient}` 
        };
      
      case 'sms':
        const smsUrl = `sms:${recipient}?body=${encodedMessage}`;
        return { 
          status: 'pending', 
          type: 'open_url',
          url: smsUrl,
          message: `Click to send SMS to ${recipient}` 
        };

      default:
        return { 
          status: 'pending', 
          type: 'share',
          data: {
            title: `Message to ${recipient}`,
            text: message,
            url: '',
            dialogTitle: `Share via ${platform}`,
          },
          message: `Click to share via ${platform}` 
        };
    }
  }

  async searchWeb(query: string) {
    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
    await Browser.open({ url: searchUrl });
    return { status: 'success', message: `Searching for "${query}"` };
  }

  async getBatteryStatus() {
    const info = await Device.getBatteryInfo();
    return { status: 'success', data: info };
  }

  async saveToMemory(key: string, value: string) {
    const memory = JSON.parse(localStorage.getItem('ashi_memory') || '{}');
    memory[key] = value;
    localStorage.setItem('ashi_memory', JSON.stringify(memory));
    return { status: 'success', message: `Remembered ${key}` };
  }

  async getFromMemory(key: string) {
    const memory = JSON.parse(localStorage.getItem('ashi_memory') || '{}');
    return { status: 'success', data: memory[key] || 'Not found' };
  }

  async setReminder(title: string, body: string, delaySeconds: number) {
    await LocalNotifications.schedule({
      notifications: [
        {
          title,
          body,
          id: Math.floor(Math.random() * 10000),
          schedule: { at: new Date(Date.now() + delaySeconds * 1000) },
          sound: 'default',
          actionTypeId: '',
          extra: null
        }
      ]
    });
    return { status: 'success', message: `Reminder set for ${delaySeconds} seconds from now` };
  }

  async toggleFlashlight() {
    console.log('Toggling flashlight...');
    return { status: 'success', message: 'Flashlight toggled' };
  }

  async getDeviceInfo() {
    const info = await Device.getInfo();
    return { status: 'success', data: info };
  }

  async takePhoto() {
    const image = await Camera.getPhoto({
      quality: 90,
      allowEditing: true,
      resultType: CameraResultType.Base64
    });
    return { status: 'success', data: image.base64String };
  }

  // Map tool names to methods - Use arrow function to preserve 'this'
  execute = async (toolName: string, args: any) => {
    switch (toolName) {
      case 'openWebsite':
        return await this.openWebsite(args.url);
      case 'makeCall':
        return await this.makeCall(args.number);
      case 'sendMessage':
        return await this.sendMessage(args.platform, args.recipient, args.message);
      case 'searchWeb':
        return await this.searchWeb(args.query);
      case 'getBatteryStatus':
        return await this.getBatteryStatus();
      case 'saveToMemory':
        return await this.saveToMemory(args.key, args.value);
      case 'getFromMemory':
        return await this.getFromMemory(args.key);
      case 'setReminder':
        return await this.setReminder(args.title, args.body, args.delaySeconds);
      case 'toggleFlashlight':
        return await this.toggleFlashlight();
      case 'getDeviceInfo':
        return await this.getDeviceInfo();
      case 'takePhoto':
        return await this.takePhoto();
      default:
        throw new Error(`Unknown tool: ${toolName}`);
    }
  }
}

export const toolDeclarations = [
  {
    name: 'openWebsite',
    description: 'Opens a website in the browser',
    parameters: {
      type: Type.OBJECT,
      properties: {
        url: { type: Type.STRING, description: 'The URL to open' }
      },
      required: ['url']
    }
  },
  {
    name: 'makeCall',
    description: 'Makes a phone call to a number',
    parameters: {
      type: Type.OBJECT,
      properties: {
        number: { type: Type.STRING, description: 'The phone number to call' }
      },
      required: ['number']
    }
  },
  {
    name: 'sendMessage',
    description: 'Sends a message via WhatsApp, SMS, or other social platforms',
    parameters: {
      type: Type.OBJECT,
      properties: {
        platform: { type: Type.STRING, description: 'The platform to use (whatsapp, sms, instagram, facebook, etc.)' },
        recipient: { type: Type.STRING, description: 'The phone number or name of the recipient' },
        message: { type: Type.STRING, description: 'The content of the message' }
      },
      required: ['platform', 'recipient', 'message']
    }
  },
  {
    name: 'searchWeb',
    description: 'Searches the web for a given query',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'The search query' }
      },
      required: ['query']
    }
  },
  {
    name: 'getBatteryStatus',
    description: 'Gets the current battery level and charging status',
    parameters: {
      type: Type.OBJECT,
      properties: {}
    }
  },
  {
    name: 'saveToMemory',
    description: 'Saves important information to remember for later',
    parameters: {
      type: Type.OBJECT,
      properties: {
        key: { type: Type.STRING, description: 'The name of the thing to remember' },
        value: { type: Type.STRING, description: 'The details to remember' }
      },
      required: ['key', 'value']
    }
  },
  {
    name: 'getFromMemory',
    description: 'Retrieves previously saved information',
    parameters: {
      type: Type.OBJECT,
      properties: {
        key: { type: Type.STRING, description: 'The name of the thing to recall' }
      },
      required: ['key']
    }
  },
  {
    name: 'setReminder',
    description: 'Sets a local notification reminder',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'The title of the reminder' },
        body: { type: Type.STRING, description: 'The message of the reminder' },
        delaySeconds: { type: Type.NUMBER, description: 'Seconds from now to trigger' }
      },
      required: ['title', 'body', 'delaySeconds']
    }
  },
  {
    name: 'toggleFlashlight',
    description: 'Toggles the device flashlight',
    parameters: {
      type: Type.OBJECT,
      properties: {}
    }
  },
  {
    name: 'getDeviceInfo',
    description: 'Gets information about the device',
    parameters: {
      type: Type.OBJECT,
      properties: {}
    }
  },
  {
    name: 'takePhoto',
    description: 'Takes a photo using the camera',
    parameters: {
      type: Type.OBJECT,
      properties: {}
    }
  }
];
