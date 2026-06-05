import type { InstallConfig, CopilotSubscription } from "./types"
import type { ProviderAvailability } from "./model-fallback-types"

export function toProviderAvailability(config: InstallConfig): ProviderAvailability {
	return {
		native: {
			claude: config.hasClaude,
			openai: config.hasOpenAI,
			gemini: config.hasGemini,
		},
		opencodeZen: config.hasOpencodeZen,
		copilot: config.copilotTier,
		zai: config.hasZaiCodingPlan,
		kimiForCoding: config.hasKimiForCoding,
		opencodeGo: config.hasOpencodeGo,
		bailianCodingPlan: config.hasBailianCodingPlan,
		minimaxCnCodingPlan: config.hasMinimaxCnCodingPlan,
		minimaxCodingPlan: config.hasMinimaxCodingPlan,
		vercelAiGateway: config.hasVercelAiGateway,
		isMaxPlan: config.isMax20,
	}
}

export function isProviderAvailable(provider: string, availability: ProviderAvailability): boolean {
	const mapping: Record<string, boolean> = {
		anthropic: availability.native.claude,
		openai: availability.native.openai,
		google: availability.native.gemini,
		"github-copilot": availability.copilot !== "no",
		opencode: availability.opencodeZen,
		"zai-coding-plan": availability.zai,
		"kimi-for-coding": availability.kimiForCoding,
		"opencode-go": availability.opencodeGo,
		"bailian-coding-plan": availability.bailianCodingPlan,
		"minimax-cn-coding-plan": availability.minimaxCnCodingPlan,
		"minimax-coding-plan": availability.minimaxCodingPlan,
		vercel: availability.vercelAiGateway,
	}
	return mapping[provider] ?? false
}

export function isModelAvailableForProvider(
	provider: string,
	model: string,
	availability: ProviderAvailability,
): boolean {
	if (!isProviderAvailable(provider, availability)) return false
	if (provider !== "github-copilot") return true
	return isCopilotModelAllowedForTier(model, availability.copilot)
}

export function isCopilotModelAllowedForTier(model: string, tier: CopilotSubscription): boolean {
	if (tier === "no") return false
	if (tier === "pro-plus") return true

	const isOpus = model.includes("claude-opus")
	const isGpt55 = model.includes("gpt-5.5")
	const isGpt54Nano = model.includes("gpt-5.4") && model.includes("nano")

	if (tier === "student") {
		const isSonnet = model.includes("claude-sonnet")
		const isGpt54 = model.includes("gpt-5.4") && !model.includes("mini")
		return !isOpus && !isSonnet && !isGpt54 && !isGpt55 && !isGpt54Nano
	}

	// tier === "pro" ($10/mo): full catalog minus premium-only models
	return !isOpus && !isGpt55 && !isGpt54Nano
}
