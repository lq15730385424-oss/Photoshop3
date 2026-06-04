import { describe, expect, test } from "bun:test"
import {
  isClaudeOpus47Model,
  isClaudeOpus47OrLaterModel,
  isDeepSeekR1Model,
  isDeepSeekV4FlashModel,
  isDeepSeekV4Model,
  isDeepSeekV4ProModel,
  isGeminiModel,
  isGlmModel,
  isGptModel,
  isKimiK2Model,
  isMiniMaxModel,
} from "./model-family-detectors"

describe("model family detectors", () => {
  test("#given GPT model ids #then detects GPT family only", () => {
    expect(isGptModel("openai/gpt-5.5")).toBe(true)
    expect(isGptModel("github-copilot/gpt-4o")).toBe(true)
    expect(isGptModel("openai/o3-mini")).toBe(false)
    expect(isGptModel("anthropic/claude-opus-4-7")).toBe(false)
  })

  test("#given Gemini model ids #then detects Gemini family only", () => {
    expect(isGeminiModel("google/gemini-3.1-pro")).toBe(true)
    expect(isGeminiModel("google-vertex/gemini-3-flash")).toBe(true)
    expect(isGeminiModel("github-copilot/gemini-3.1-pro")).toBe(true)
    expect(isGeminiModel("openai/gpt-5.5")).toBe(false)
  })

  test("#given Kimi K2 model ids #then detects Kimi K2 family only", () => {
    expect(isKimiK2Model("moonshotai/kimi-k2.6")).toBe(true)
    expect(isKimiK2Model("opencode/k2p5")).toBe(true)
    expect(isKimiK2Model("opencode/k2-p6")).toBe(true)
    expect(isKimiK2Model("anthropic/claude-opus-4-7")).toBe(false)
  })

  test("#given GLM model ids #then detects GLM family only", () => {
    expect(isGlmModel("z-ai/glm-5.1")).toBe(true)
    expect(isGlmModel("opencode/glm-4.6v")).toBe(true)
    expect(isGlmModel("google/gemini-3.1-pro")).toBe(false)
  })

  test("#given Claude Opus 4.7 model ids #then detects Opus 4.7 only", () => {
    expect(isClaudeOpus47Model("anthropic/claude-opus-4-7")).toBe(true)
    expect(isClaudeOpus47Model("anthropic/claude-opus-4.7")).toBe(true)
    expect(isClaudeOpus47Model("anthropic/claude-sonnet-4-6")).toBe(false)
  })

  test("#given Claude Opus 4.7+ model ids #then detects 4.7 and later only", () => {
    expect(isClaudeOpus47OrLaterModel("anthropic/claude-opus-4-7")).toBe(true)
    expect(isClaudeOpus47OrLaterModel("anthropic/claude-opus-4-8")).toBe(true)
    expect(isClaudeOpus47OrLaterModel("anthropic/claude-opus-4.8")).toBe(true)
    expect(isClaudeOpus47OrLaterModel("anthropic/claude-opus-5-0")).toBe(true)
    expect(isClaudeOpus47OrLaterModel("claude-opus-4-7")).toBe(true)
    expect(isClaudeOpus47OrLaterModel("anthropic/claude-opus-4-6")).toBe(false)
    expect(isClaudeOpus47OrLaterModel("anthropic/claude-sonnet-4-6")).toBe(false)
    expect(isClaudeOpus47OrLaterModel("openai/gpt-5.5")).toBe(false)
  })

  test("#given MiniMax model ids #then detects MiniMax family only", () => {
    expect(isMiniMaxModel("opencode/minimax-m2.7")).toBe(true)
    expect(isMiniMaxModel("minimax-m2.7-highspeed")).toBe(true)
    expect(isMiniMaxModel("moonshotai/kimi-k2.6")).toBe(false)
  })

  describe("DeepSeek-V4 model detection", () => {
    test("#given DeepSeek-V4 models with provider prefix #then returns true", () => {
      expect(isDeepSeekV4Model("llmgateway/deepseek-v4-pro")).toBe(true)
      expect(isDeepSeekV4Model("llmgateway/deepseek-v4-flash")).toBe(true)
      expect(isDeepSeekV4Model("deepseek/deepseek-v4-pro")).toBe(true)
      expect(isDeepSeekV4Model("openrouter/deepseek-v4-pro")).toBe(true)
      expect(isDeepSeekV4Model("opencode/deepseek-v4-flash")).toBe(true)
    })

    test("#given DeepSeek-V4 models without provider prefix #then returns true", () => {
      expect(isDeepSeekV4Model("deepseek-v4-pro")).toBe(true)
      expect(isDeepSeekV4Model("deepseek-v4-flash")).toBe(true)
      expect(isDeepSeekV4Model("deepseek-v4")).toBe(true)
    })

    test("#given non-V4 DeepSeek models #then returns false", () => {
      expect(isDeepSeekV4Model("deepseek/deepseek-v3")).toBe(false)
      expect(isDeepSeekV4Model("deepseek/deepseek-chat")).toBe(false)
      expect(isDeepSeekV4Model("deepseek/deepseek-r1")).toBe(false)
    })

    test("#given other models #then returns false", () => {
      expect(isDeepSeekV4Model("openai/gpt-5.4")).toBe(false)
      expect(isDeepSeekV4Model("anthropic/claude-opus-4-7")).toBe(false)
      expect(isDeepSeekV4Model("google/gemini-3.1-pro")).toBe(false)
    })
  })

  describe("DeepSeek-V4 Pro model detection", () => {
    test("#given DeepSeek-V4-Pro models #then returns true", () => {
      expect(isDeepSeekV4ProModel("llmgateway/deepseek-v4-pro")).toBe(true)
      expect(isDeepSeekV4ProModel("deepseek/deepseek-v4-pro")).toBe(true)
      expect(isDeepSeekV4ProModel("deepseek-v4-pro")).toBe(true)
    })

    test("#given DeepSeek-V4-Flash models #then returns false", () => {
      expect(isDeepSeekV4ProModel("llmgateway/deepseek-v4-flash")).toBe(false)
      expect(isDeepSeekV4ProModel("deepseek-v4-flash")).toBe(false)
    })

    test("#given other models #then returns false", () => {
      expect(isDeepSeekV4ProModel("openai/gpt-5.4")).toBe(false)
      expect(isDeepSeekV4ProModel("deepseek/deepseek-r1")).toBe(false)
    })
  })

  describe("DeepSeek-V4 Flash model detection", () => {
    test("#given DeepSeek-V4-Flash models #then returns true", () => {
      expect(isDeepSeekV4FlashModel("llmgateway/deepseek-v4-flash")).toBe(true)
      expect(isDeepSeekV4FlashModel("deepseek/deepseek-v4-flash")).toBe(true)
      expect(isDeepSeekV4FlashModel("deepseek-v4-flash")).toBe(true)
    })

    test("#given DeepSeek-V4-Pro models #then returns false", () => {
      expect(isDeepSeekV4FlashModel("llmgateway/deepseek-v4-pro")).toBe(false)
      expect(isDeepSeekV4FlashModel("deepseek-v4-pro")).toBe(false)
    })

    test("#given other models #then returns false", () => {
      expect(isDeepSeekV4FlashModel("openai/gpt-5.4")).toBe(false)
      expect(isDeepSeekV4FlashModel("deepseek/deepseek-r1")).toBe(false)
    })
  })

  describe("DeepSeek-R1 model detection", () => {
    test("#given DeepSeek-R1 models #then returns true", () => {
      expect(isDeepSeekR1Model("deepseek/deepseek-r1")).toBe(true)
      expect(isDeepSeekR1Model("deepseek-reasoner")).toBe(true)
      expect(isDeepSeekR1Model("llmgateway/deepseek-r1")).toBe(true)
      expect(isDeepSeekR1Model("openrouter/deepseek-r1")).toBe(true)
    })

    test("#given DeepSeek-V4 models #then returns false", () => {
      expect(isDeepSeekR1Model("llmgateway/deepseek-v4-pro")).toBe(false)
      expect(isDeepSeekR1Model("deepseek-v4-flash")).toBe(false)
    })

    test("#given other models #then returns false", () => {
      expect(isDeepSeekR1Model("openai/gpt-5.4")).toBe(false)
      expect(isDeepSeekR1Model("anthropic/claude-opus-4-7")).toBe(false)
    })
  })
})
