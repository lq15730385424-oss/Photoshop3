/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"

import { generateOmoConfig } from "../config-manager"
import type { InstallConfig } from "../types"

function createConfig(overrides: Partial<InstallConfig> = {}): InstallConfig {
  return {
    platform: "opencode",
    hasOpenCode: true,
    hasClaude: false,
    isMax20: false,
    hasOpenAI: false,
    hasGemini: false,
    copilotTier: "no",
    hasCodex: false,
    hasOpencodeZen: false,
    hasZaiCodingPlan: false,
    hasKimiForCoding: false,
    hasOpencodeGo: false,
    hasBailianCodingPlan: false,
    hasMinimaxCnCodingPlan: false,
    hasMinimaxCodingPlan: false,
    hasVercelAiGateway: false,
    codexAutonomous: false,
    ...overrides,
  }
}

describe("generateOmoConfig - model fallback system", () => {
  test("does not use premium github-copilot models for Pro tier", () => {
    //#given
    const config = createConfig({
      copilotTier: "pro",
    })

    //#when
    const result = generateOmoConfig(config)

    //#then
    const agents = result.agents as Record<string, { model: string } | undefined>
    expect(agents.sisyphus).toBeUndefined()
    expect(agents.hephaestus).toBeUndefined()
    expect(agents.oracle?.model).toBe("github-copilot/gemini-3.1-pro-preview")
  })

  test("uses ultimate fallback when no providers configured", () => {
    //#given
    const config = createConfig()

    //#when
    const result = generateOmoConfig(config)

    //#then
    expect(result.$schema).toBe("https://raw.githubusercontent.com/code-yeongyu/oh-my-openagent/dev/assets/oh-my-opencode.schema.json")
    expect((result.agents as Record<string, { model: string }>).sisyphus).toBeUndefined()
  })

  test("uses Claude fallback for librarian when Z.ai is available with Claude", () => {
    //#given
    const config = createConfig({
      hasClaude: true,
      isMax20: true,
      hasZaiCodingPlan: true,
    })

    //#when
    const result = generateOmoConfig(config)

    //#then
    expect((result.agents as Record<string, { model: string }>).librarian.model).toBe("anthropic/claude-haiku-4-5")
    expect(JSON.stringify(result)).not.toContain("zai-coding-plan/glm-4.7")
    expect((result.agents as Record<string, { model: string }>).sisyphus.model).toBe("anthropic/claude-opus-4-7")
  })

  test("uses native OpenAI models when only ChatGPT available", () => {
    //#given
    const config = createConfig({
      hasOpenAI: true,
    })

    //#when
    const result = generateOmoConfig(config)

    //#then
    expect((result.agents as Record<string, { model: string; variant?: string }>).sisyphus.model).toBe("openai/gpt-5.5")
    expect((result.agents as Record<string, { model: string; variant?: string }>).sisyphus.variant).toBe("medium")
    expect((result.agents as Record<string, { model: string }>).oracle.model).toBe("openai/gpt-5.5")
    expect((result.agents as Record<string, { model: string }>)['multimodal-looker'].model).toBe("openai/gpt-5.5")
  })

  test("adds fallback_models when multiple providers are available", () => {
    //#given
    const config = createConfig({
      hasClaude: true,
      hasOpenAI: true,
    })

    //#when
    const result = generateOmoConfig(config)
    const agents = result.agents as Record<string, {
      model: string
      variant?: string
      fallback_models?: Array<{ model: string; variant?: string }>
    }>
    const categories = result.categories as Record<string, {
      model: string
      variant?: string
      fallback_models?: Array<{ model: string; variant?: string }>
    }>

    //#then
    expect(agents.sisyphus.model).toBe("anthropic/claude-opus-4-7")
    expect(agents.sisyphus.fallback_models).toEqual([
      {
        model: "openai/gpt-5.5",
        variant: "medium",
      },
    ])
    expect(categories.deep.model).toBe("openai/gpt-5.5")
    expect(categories.deep.fallback_models).toEqual([
      {
        model: "anthropic/claude-opus-4-7",
        variant: "max",
      },
    ])
  })

  test("uses haiku for explore when Claude max20", () => {
    //#given
    const config = createConfig({
      hasClaude: true,
      isMax20: true,
    })

    //#when
    const result = generateOmoConfig(config)

    //#then
    expect((result.agents as Record<string, { model: string }>).explore.model).toBe("anthropic/claude-haiku-4-5")
  })

  test("uses haiku for explore regardless of max20 flag", () => {
    //#given
    const config = createConfig({
      hasClaude: true,
    })

    //#when
    const result = generateOmoConfig(config)

    //#then
    expect((result.agents as Record<string, { model: string }>).explore.model).toBe("anthropic/claude-haiku-4-5")
  })
})
