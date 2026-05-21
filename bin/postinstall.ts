import { execSync } from "node:child_process"
import { createRequire } from "node:module"
import { getPlatformPackageCandidates, getBinaryPath } from "./platform.js"
import { getLibcFamily, getPackageBaseName } from "./shared-helpers.js"

const require = createRequire(import.meta.url)

const MIN_OPENCODE_VERSION = "1.4.0"

function parseVersion(version: string): number[] {
  return version
    .replace(/^v/, "")
    .split("-")[0]
    .split(".")
    .map((part) => Number.parseInt(part, 10) || 0)
}

function compareVersions(current: string, minimum: string): boolean {
  const currentParts = parseVersion(current)
  const minimumParts = parseVersion(minimum)
  const length = Math.max(currentParts.length, minimumParts.length)

  for (let index = 0; index < length; index++) {
    const currentPart = currentParts[index] ?? 0
    const minimumPart = minimumParts[index] ?? 0
    if (currentPart > minimumPart) return true
    if (currentPart < minimumPart) return false
  }

  return true
}

function checkOpenCodeVersion(): { ok: boolean; version: string | null } {
  try {
    const result = execSync("opencode --version", {
      encoding: "utf-8",
      stdio: ["pipe", "pipe", "ignore"],
    })
    const version = result.trim()
    const ok = compareVersions(version, MIN_OPENCODE_VERSION)
    return { ok, version }
  } catch {
    return { ok: true, version: null }
  }
}

function main(): void {
  const { platform, arch } = process
  const libcFamily = getLibcFamily()
  const packageBaseName = getPackageBaseName(new URL("../../package.json", import.meta.url))

  const versionCheck = checkOpenCodeVersion()
  if (versionCheck.version && !versionCheck.ok) {
    console.warn(`\u26a0 oh-my-opencode requires OpenCode >= ${MIN_OPENCODE_VERSION}`)
    console.warn(`  Detected: ${versionCheck.version}`)
    console.warn(`  Please update OpenCode to avoid compatibility issues.`)
  }

  try {
    const packageCandidates = getPlatformPackageCandidates({
      platform,
      arch,
      libcFamily,
      packageBaseName,
    })

    const resolvedPackage = packageCandidates.find((pkg) => {
      try {
        require.resolve(getBinaryPath(pkg, platform))
        return true
      } catch {
        return false
      }
    })

    if (!resolvedPackage) {
      throw new Error(
        `No platform binary package installed. Tried: ${packageCandidates.join(", ")}`
      )
    }

    console.log(`\u2713 oh-my-opencode binary installed for ${platform}-${arch} (${resolvedPackage})`)
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error)
    console.warn(`\u26a0 oh-my-opencode: ${message}`)
    console.warn(`  The CLI may not work on this platform.`)
  }
}

main()
