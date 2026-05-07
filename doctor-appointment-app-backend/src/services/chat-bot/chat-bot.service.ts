import BaseService from '../base.service';
import { BadRequestError } from '../../errors';
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import logger from '../../logger';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

type AIProvider = 'openai' | 'claude' | 'mock';

class ChatBotService {
  private userLimits = new Map<string, { count: number; resetTime: number }>();

  private providerStatus = {
    openai: { available: true, lastChecked: Date.now() },
    claude: { available: true, lastChecked: Date.now() },
  };

  private readonly RETRY_INTERVAL = 5 * 60 * 1000;

  constructor() {}

  async checkRateLimit(userId: string): Promise<boolean> {
    const now = Date.now();
    const userLimit = this.userLimits.get(userId);
    const DAILY_LIMIT = 10;

    if (userLimit) {
      if (now < userLimit.resetTime) {
        return userLimit.count < DAILY_LIMIT;
      } else {
        this.userLimits.set(userId, {
          count: 0,
          resetTime: now + 24 * 60 * 60 * 1000,
        });
        return true;
      }
    } else {
      this.userLimits.set(userId, {
        count: 0,
        resetTime: now + 24 * 60 * 60 * 1000,
      });
      return true;
    }
  }

  incrementRateLimit(userId: string): void {
    const userLimit = this.userLimits.get(userId);
    if (userLimit) {
      userLimit.count++;
    }
  }

  private shouldRetryProvider(provider: 'openai' | 'claude'): boolean {
    const status = this.providerStatus[provider];
    const now = Date.now();

    if (status.available) return true;

    if (now - status.lastChecked > this.RETRY_INTERVAL) {
      status.available = true;
      status.lastChecked = now;
      return true;
    }

    return false;
  }

  private markProviderFailed(provider: 'openai' | 'claude'): void {
    this.providerStatus[provider].available = false;
    this.providerStatus[provider].lastChecked = Date.now();
    logger.warn(
      `${provider.toUpperCase()} marked as unavailable. Will retry in 5 minutes.`,
    );
  }

  async sendChatMessage(
    messages: Message[],
  ): Promise<{ reply: string; provider: AIProvider }> {
    const conversationMessages = messages.filter((m) => m.role !== 'system');

    if (this.shouldRetryProvider('openai')) {
      try {
        logger.debug('Attempting OpenAI...');
        const reply = await this.sendOpenAIMessage(conversationMessages);
        logger.info('OpenAI success');
        return { reply, provider: 'openai' };
      } catch (error: any) {
        const errorMsg = error?.message || String(error);
        logger.error(`OpenAI failed: ${errorMsg}`);

        if (
          error.status === 429 ||
          error.code === 'insufficient_quota' ||
          errorMsg.includes('quota')
        ) {
          this.markProviderFailed('openai');
        }
      }
    }

    if (this.shouldRetryProvider('claude')) {
      try {
        logger.debug('🤖 Attempting Claude...');
        const reply = await this.sendClaudeMessage(conversationMessages);
        logger.info('Claude success');
        return { reply, provider: 'claude' };
      } catch (error: any) {
        const errorMsg = error?.message || String(error);
        logger.error(`Claude failed: ${errorMsg}`);

        if (
          error.status === 429 ||
          error.status === 401 ||
          errorMsg.includes('authentication')
        ) {
          this.markProviderFailed('claude');
        }
      }
    }

    logger.info('Using mock responses');
    const reply = this.getMockResponse(conversationMessages);
    return { reply, provider: 'mock' };
  }

  private async sendOpenAIMessage(messages: Message[]): Promise<string> {
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content:
            'You are a helpful health assistant. Answer basic health-related questions. For serious medical issues, advise consulting a doctor. Keep responses concise and under 150 words.',
        },
        ...messages,
      ],
      max_tokens: 200,
      temperature: 0.7,
    });

    return (
      response.choices[0]?.message?.content || "Sorry, I couldn't process that."
    );
  }

  private async sendClaudeMessage(messages: Message[]): Promise<string> {
    const response = await anthropic.messages.create({
      model: 'claude-3-5-haiku-20241022',
      max_tokens: 200,
      messages: messages.map((msg) => ({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content,
      })),
      system:
        'You are a helpful health assistant. Answer basic health-related questions. For serious medical issues, advise consulting a doctor. Keep responses concise and under 150 words.',
    });

    return response.content[0].type === 'text'
      ? response.content[0].text
      : "Sorry, I couldn't process that.";
  }

  private getMockResponse(messages: Message[]): string {
    const lastMessage =
      messages[messages.length - 1]?.content.toLowerCase() || '';

    if (lastMessage.match(/^(hi|hello|hey|good morning|good afternoon)/i)) {
      return "Hello! I'm here to help with basic health questions. However, I'm currently operating in limited mode. For detailed medical advice, please book an appointment with one of our healthcare professionals.";
    }

    if (lastMessage.includes('appointment') || lastMessage.includes('book')) {
      return "I'd be happy to help you book an appointment! Please use the 'Book Appointment' button below to schedule a consultation with one of our healthcare professionals.";
    }

    if (lastMessage.includes('headache') || lastMessage.includes('migraine')) {
      return 'For persistent headaches or migraines, I recommend booking an appointment with a doctor for proper evaluation. In the meantime, ensure you stay hydrated, rest in a quiet dark room, and avoid triggers. If pain is severe or accompanied by fever, vision changes, or neck stiffness, seek immediate medical attention.';
    }

    if (lastMessage.includes('fever') || lastMessage.includes('temperature')) {
      return 'If you have a fever above 100.4°F (38°C) that persists for more than 2 days, or if accompanied by severe symptoms like difficulty breathing, chest pain, or confusion, please seek immediate medical care. Otherwise, book an appointment for proper evaluation. Stay hydrated and rest.';
    }

    if (lastMessage.includes('cough') || lastMessage.includes('cold')) {
      return 'For coughs and colds, rest and stay hydrated. Over-the-counter medications may help with symptoms. If symptoms persist beyond 10 days, worsen, or include high fever or difficulty breathing, please book an appointment for proper diagnosis.';
    }

    if (
      lastMessage.includes('stomach') ||
      lastMessage.includes('nausea') ||
      lastMessage.includes('vomit')
    ) {
      return 'For stomach issues, try eating bland foods (rice, bananas, toast) and stay hydrated with small sips of water. If symptoms persist beyond 24 hours or include severe pain, blood, or high fever, book an appointment or seek immediate care.';
    }

    if (lastMessage.includes('pain') || lastMessage.includes('hurt')) {
      return 'For pain management, over-the-counter pain relievers may help temporarily. However, persistent or severe pain should be evaluated by a healthcare professional. Please book an appointment for proper diagnosis and treatment.';
    }

    if (lastMessage.includes('allergy') || lastMessage.includes('allergic')) {
      return 'For allergies, antihistamines may provide relief. Avoid known triggers when possible. If experiencing severe allergic reactions (difficulty breathing, swelling of face/throat), seek emergency care immediately. For ongoing allergy management, book an appointment.';
    }

    if (lastMessage.includes('sleep') || lastMessage.includes('insomnia')) {
      return 'For better sleep, maintain a regular sleep schedule, avoid screens before bed, keep your room cool and dark, and limit caffeine. If sleep problems persist, book an appointment to discuss potential underlying causes.';
    }

    if (lastMessage.includes('stress') || lastMessage.includes('anxiety')) {
      return 'For stress and anxiety, try deep breathing exercises, regular physical activity, and adequate sleep. If these feelings are persistent or interfering with daily life, please book an appointment to discuss support options and potential treatments.';
    }

    if (
      lastMessage.includes('emergency') ||
      lastMessage.includes('urgent') ||
      lastMessage.includes('chest pain') ||
      lastMessage.includes("can't breathe")
    ) {
      return 'WARNING: If you are experiencing a medical emergency (chest pain, difficulty breathing, severe bleeding, or other life-threatening symptoms), please call emergency services immediately or go to the nearest emergency room. Do not wait for an appointment.';
    }

    return "I'm currently operating in limited mode. For personalized medical advice and detailed health information, I recommend booking an appointment with one of our qualified healthcare professionals using the button below. They can provide comprehensive care tailored to your specific needs.";
  }
}

export default new ChatBotService();
