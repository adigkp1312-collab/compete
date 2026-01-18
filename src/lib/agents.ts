/**
 * Agent API adapters for server-side use
 */

import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import type { AgentConfig, AgentResponse, CompetitionImage } from '@/types';

export async function callAgent(
  config: AgentConfig,
  prompt: string,
  systemPrompt: string,
  images?: CompetitionImage[]
): Promise<AgentResponse> {
  const startTime = Date.now();

  try {
    let content: string;
    let tokensUsed = { input: 0, output: 0 };

    switch (config.provider) {
      case 'claude':
        ({ content, tokensUsed } = await callClaude(config, prompt, systemPrompt, images));
        break;
      case 'openai':
        ({ content, tokensUsed } = await callOpenAI(config, prompt, systemPrompt, images));
        break;
      case 'gemini':
        ({ content, tokensUsed } = await callGemini(config, prompt, systemPrompt, images));
        break;
      case 'kimi':
        ({ content, tokensUsed } = await callKimi(config, prompt, systemPrompt));
        break;
      default:
        throw new Error(`Unknown provider: ${config.provider}`);
    }

    return {
      agentId: config.id,
      agentName: config.name,
      content,
      tokensUsed,
      latencyMs: Date.now() - startTime,
    };
  } catch (error) {
    return {
      agentId: config.id,
      agentName: config.name,
      content: '',
      tokensUsed: { input: 0, output: 0 },
      latencyMs: Date.now() - startTime,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

async function callClaude(
  config: AgentConfig,
  prompt: string,
  systemPrompt: string,
  images?: CompetitionImage[]
): Promise<{ content: string; tokensUsed: { input: number; output: number } }> {
  const client = new Anthropic({ apiKey: config.apiKey });

  // Build content with images if provided
  const userContent: Anthropic.MessageParam['content'] = [];

  if (images && images.length > 0) {
    for (const img of images) {
      userContent.push({
        type: 'image',
        source: {
          type: 'base64',
          media_type: img.type as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
          data: img.base64,
        },
      });
      if (img.description) {
        userContent.push({ type: 'text', text: `Image: ${img.description}` });
      }
    }
  }

  userContent.push({ type: 'text', text: prompt });

  const response = await client.messages.create({
    model: config.model,
    max_tokens: config.maxTokens || 4096,
    temperature: config.temperature ?? 0.7,
    system: systemPrompt,
    messages: [{ role: 'user', content: userContent }],
  });

  const content = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === 'text')
    .map((block) => block.text)
    .join('\n');

  return {
    content,
    tokensUsed: {
      input: response.usage.input_tokens,
      output: response.usage.output_tokens,
    },
  };
}

async function callOpenAI(
  config: AgentConfig,
  prompt: string,
  systemPrompt: string,
  images?: CompetitionImage[]
): Promise<{ content: string; tokensUsed: { input: number; output: number } }> {
  const client = new OpenAI({ apiKey: config.apiKey });

  // Build content with images if provided
  const userContent: OpenAI.ChatCompletionContentPart[] = [];

  if (images && images.length > 0) {
    for (const img of images) {
      userContent.push({
        type: 'image_url',
        image_url: {
          url: `data:${img.type};base64,${img.base64}`,
        },
      });
      if (img.description) {
        userContent.push({ type: 'text', text: `Image: ${img.description}` });
      }
    }
  }

  userContent.push({ type: 'text', text: prompt });

  const response = await client.chat.completions.create({
    model: config.model,
    max_tokens: config.maxTokens || 4096,
    temperature: config.temperature ?? 0.7,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
  });

  return {
    content: response.choices[0]?.message?.content || '',
    tokensUsed: {
      input: response.usage?.prompt_tokens || 0,
      output: response.usage?.completion_tokens || 0,
    },
  };
}

async function callGemini(
  config: AgentConfig,
  prompt: string,
  systemPrompt: string,
  images?: CompetitionImage[]
): Promise<{ content: string; tokensUsed: { input: number; output: number } }> {
  const client = new GoogleGenerativeAI(config.apiKey);
  const model = client.getGenerativeModel({
    model: config.model,
    systemInstruction: systemPrompt,
    generationConfig: {
      temperature: config.temperature ?? 0.7,
      maxOutputTokens: config.maxTokens || 4096,
    },
  });

  // Build content with images if provided
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

  if (images && images.length > 0) {
    for (const img of images) {
      parts.push({
        inlineData: {
          mimeType: img.type,
          data: img.base64,
        },
      });
      if (img.description) {
        parts.push({ text: `Image: ${img.description}` });
      }
    }
  }

  parts.push({ text: prompt });

  const result = await model.generateContent(parts);
  const response = result.response;

  return {
    content: response.text(),
    tokensUsed: {
      input: response.usageMetadata?.promptTokenCount || 0,
      output: response.usageMetadata?.candidatesTokenCount || 0,
    },
  };
}

async function callKimi(
  config: AgentConfig,
  prompt: string,
  systemPrompt: string
): Promise<{ content: string; tokensUsed: { input: number; output: number } }> {
  const client = new OpenAI({
    apiKey: config.apiKey,
    baseURL: 'https://api.moonshot.cn/v1',
  });

  const response = await client.chat.completions.create({
    model: config.model,
    max_tokens: config.maxTokens || 4096,
    temperature: config.temperature ?? 0.7,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: prompt },
    ],
  });

  return {
    content: response.choices[0]?.message?.content || '',
    tokensUsed: {
      input: response.usage?.prompt_tokens || 0,
      output: response.usage?.completion_tokens || 0,
    },
  };
}
