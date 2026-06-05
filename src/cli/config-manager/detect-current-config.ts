import { existsSync, readFileSync } from "node:fs"
import { parseJsonc, LEGACY_PLUGIN_NAME, PLUGIN_NAME } from "../../shared"
import type { CopilotSubscription, DetectedConfig } from "../types"
import { getOmoConfigPath } from "./config-context"
import { detectConfigFormat } from "./opencode-config-format"
import { parseOpenCodeConfigFileWithError } from "./parse-opencode-config-file"
import { extractVersionFromPluginEntry } from "./version-compatibility"

const COPILOT_TIERS = ["no", "student", "pro", "pro-plus"] as const

function isCopilotSubscription(value: unknown): value is CopilotSubscription {
  return typeof value === "string" && COPILOT_TIERS.includes(value as CopilotSubscription)
}

function collectStringValues(value: unknown, result: string[] = []): string[] {
  if (typeof value === "string") {
    result.push(value)
    return result
  }

  if (Array.isArray(value)) {
    for (const item of value) collectStringValues(item, result)
    return result
  }

  if (value && typeof value === "object") {
    for (const item of Object.values(value as Record<string, unknown>)) collectStringValues(item, result)
  }

  return result
}

function detectCopilotTierFromConfig(omoConfig: Record<string, unknown>): CopilotSubscription {
  const explicitTier = omoConfig.copilotTier ?? omoConfig.copilot_tier
  if (isCopilotSubscription(explicitTier)) return explicitTier

  const stringValues = collectStringValues(omoConfig)
  const hasOpus = stringValues.some((value) => value.startsWith("github-copilot/claude-opus"))
  if (hasOpus) return "pro-plus"

  const hasCopilotModel = stringValues.some((value) => value.startsWith("github-copilot/"))
  if (!hasCopilotModel) return "no"
  return "pro"
}

function detectProvidersFromOmoConfig(): {
  hasOpenAI: boolean
  hasOpencodeZen: boolean
  hasZaiCodingPlan: boolean
  hasKimiForCoding: boolean
  hasOpencodeGo: boolean
  hasBailianCodingPlan: boolean
  hasMinimaxCnCodingPlan: boolean
  hasMinimaxCodingPlan: boolean
  hasVercelAiGateway: boolean
} {
  const omoConfigPath = getOmoConfigPath()
  if (!existsSync(omoConfigPath)) {
    return {
      hasOpenAI: true,
      hasOpencodeZen: true,
      hasZaiCodingPlan: false,
      hasKimiForCoding: false,
      hasOpencodeGo: false,
      hasBailianCodingPlan: false,
      hasMinimaxCnCodingPlan: false,
      hasMinimaxCodingPlan: false,
      hasVercelAiGateway: false,
    }
  }

  try {
    const content = readFileSync(omoConfigPath, "utf-8")
    const omoConfig = parseJsonc<Record<string, unknown>>(content)
    if (!omoConfig || typeof omoConfig !== "object") {
      return {
        hasOpenAI: true,
        hasOpencodeZen: true,
        hasZaiCodingPlan: false,
        hasKimiForCoding: false,
        hasOpencodeGo: false,
        hasBailianCodingPlan: false,
        hasMinimaxCnCodingPlan: false,
        hasMinimaxCodingPlan: false,
        hasVercelAiGateway: false,
      }
    }

    const configStr = JSON.stringify(omoConfig)
    const hasOpenAI = configStr.includes('"openai/')
    const hasOpencodeZen = configStr.includes('"opencode/')
    const hasZaiCodingPlan = configStr.includes('"zai-coding-plan/')
    const hasKimiForCoding = configStr.includes('"kimi-for-coding/')
    const hasOpencodeGo = configStr.includes('"opencode-go/')
    const hasBailianCodingPlan = configStr.includes('"bailian-coding-plan/')
    const hasMinimaxCnCodingPlan = configStr.includes('"minimax-cn-coding-plan/')
    const hasMinimaxCodingPlan = configStr.includes('"minimax-coding-plan/')
    const hasVercelAiGateway = configStr.includes('"vercel/')

    return {
      hasOpenAI,
      hasOpencodeZen,
      hasZaiCodingPlan,
      hasKimiForCoding,
      hasOpencodeGo,
      hasBailianCodingPlan,
      hasMinimaxCnCodingPlan,
      hasMinimaxCodingPlan,
      hasVercelAiGateway,
    }
  } catch {
    return {
      hasOpenAI: true,
      hasOpencodeZen: true,
      hasZaiCodingPlan: false,
      hasKimiForCoding: false,
      hasOpencodeGo: false,
      hasBailianCodingPlan: false,
      hasMinimaxCnCodingPlan: false,
      hasMinimaxCodingPlan: false,
      hasVercelAiGateway: false,
    }
  }
}

function isOurPlugin(plugin: string): boolean {
  return plugin === PLUGIN_NAME || plugin.startsWith(`${PLUGIN_NAME}@`) ||
         plugin === LEGACY_PLUGIN_NAME || plugin.startsWith(`${LEGACY_PLUGIN_NAME}@`)
}

function findOurPluginEntry(plugins: string[]): string | null {
  return plugins.find(isOurPlugin) ?? null
}

export function detectCurrentConfig(): DetectedConfig {
  const result: DetectedConfig = {
    isInstalled: false,
    installedVersion: null,
    hasClaude: true,
    isMax20: true,
    hasOpenAI: true,
    hasGemini: false,
    copilotTier: "no",
    hasCodex: false,
    hasOpencodeZen: true,
    hasZaiCodingPlan: false,
    hasKimiForCoding: false,
    hasOpencodeGo: false,
    hasBailianCodingPlan: false,
    hasMinimaxCnCodingPlan: false,
    hasMinimaxCodingPlan: false,
    hasVercelAiGateway: false,
  }

  const { format, path } = detectConfigFormat()
  if (format === "none") {
    return result
  }

  const parseResult = parseOpenCodeConfigFileWithError(path)
  if (!parseResult.config) {
    return result
  }

  const openCodeConfig = parseResult.config
  const plugins = openCodeConfig.plugin ?? []
  const ourPluginEntry = findOurPluginEntry(plugins)
  result.isInstalled = !!ourPluginEntry

  if (ourPluginEntry) {
    result.installedVersion = extractVersionFromPluginEntry(ourPluginEntry)
  }

  if (!result.isInstalled) {
    return result
  }

  const providers = openCodeConfig.provider as Record<string, unknown> | undefined
  result.hasGemini = providers ? "google" in providers : false

  const {
    hasOpenAI,
    hasOpencodeZen,
    hasZaiCodingPlan,
    hasKimiForCoding,
    hasOpencodeGo,
    hasBailianCodingPlan,
    hasMinimaxCnCodingPlan,
    hasMinimaxCodingPlan,
    hasVercelAiGateway,
  } = detectProvidersFromOmoConfig()
  result.hasOpenAI = hasOpenAI
  result.hasOpencodeZen = hasOpencodeZen
  result.hasZaiCodingPlan = hasZaiCodingPlan
  result.hasKimiForCoding = hasKimiForCoding
  result.hasOpencodeGo = hasOpencodeGo
  result.hasBailianCodingPlan = hasBailianCodingPlan
  result.hasMinimaxCnCodingPlan = hasMinimaxCnCodingPlan
  result.hasMinimaxCodingPlan = hasMinimaxCodingPlan
  result.hasVercelAiGateway = hasVercelAiGateway

  const omoConfigPath = getOmoConfigPath()
  if (existsSync(omoConfigPath)) {
    try {
      const content = readFileSync(omoConfigPath, "utf-8")
      const omoConfig = parseJsonc<Record<string, unknown>>(content)
      result.copilotTier = omoConfig && typeof omoConfig === "object"
        ? detectCopilotTierFromConfig(omoConfig)
        : "no"
    } catch {
      result.copilotTier = "no"
    }
  }

  return result
}
