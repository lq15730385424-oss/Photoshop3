const { afterAll, beforeEach, describe, expect, mock, test } = require("bun:test")

const wakeOpenClaw = mock(async (config: { hooks?: Record<string, { enabled?: boolean }> }, event: string) => {
	if (config.hooks?.[event]?.enabled) {
		return { gateway: "discord", success: true }
	}
	return null
})

mock.module("../openclaw", () => ({
	wakeOpenClaw,
}))

afterAll(() => {
	mock.restore()
})

const { createEventHandler } = await import("./event")
const {
	_resetForTesting,
	setMainSession,
	subagentSessions,
} = await import("../features/claude-code-session-state")

type EventHandlerManagers = Parameters<typeof createEventHandler>[0]["managers"]

function createEventHandlerContext() {
	return {
		directory: "/repo",
		client: {
			session: {},
		},
	} as never
}

function createManagers(): EventHandlerManagers {
	return {
		backgroundManager: {
			getTasksByParentSession: () => [],
			getAllDescendantTasks: () => [],
			hasPendingParentNotificationWork: () => false,
			setOnParentNotificationWorkSettled: () => {},
		},
		skillMcpManager: {
			disconnectSession: async () => {},
		},
		tmuxSessionManager: {
			onSessionCreated: async () => {},
			onSessionDeleted: async () => {},
		},
		configHandler: {},
	} as unknown as EventHandlerManagers
}

function wakeCallsFor(event: string): unknown[][] {
	return wakeOpenClaw.mock.calls.filter((call: unknown[]) => call[1] === event)
}

function expectOpenClawWake(
	event: string,
	config: unknown,
	context: { sessionId: string; projectPath: string },
): void {
	const calls = wakeCallsFor(event)
	expect(calls).toHaveLength(1)
	expect(calls[0]?.[0]).toBe(config)
	expect(calls[0]?.[2]).toMatchObject(context)
}

function expectNoOpenClawWake(event: string): void {
	expect(wakeCallsFor(event)).toHaveLength(0)
}

describe("createEventHandler OpenClaw wiring", () => {
	beforeEach(() => {
		_resetForTesting()
		wakeOpenClaw.mockClear()
	})

	test("#given main session idle #when event handler runs #then openclaw stop hook is triggered", async () => {
		//#given
		setMainSession("ses_main")
		const openclawConfig = {
			enabled: true,
			gateways: {},
			hooks: {
				stop: {
					enabled: true,
					gateway: "discord",
					instruction: "notify",
				},
			},
		}
		const eventHandler = createEventHandler({
			ctx: createEventHandlerContext(),
			pluginConfig: { openclaw: openclawConfig } as never,
			firstMessageVariantGate: {
				markSessionCreated: () => {},
				clear: () => {},
			},
			managers: createManagers(),
			hooks: {} as never,
		})

		//#when
		await eventHandler({
			event: { type: "session.idle", properties: { sessionID: "ses_main" } },
		} as never)

		//#then
		expectOpenClawWake("stop", openclawConfig, {
			sessionId: "ses_main",
			projectPath: "/repo",
		})
	})

	test("#given synthetic idle before real idle #when both events arrive #then openclaw stop hook is triggered once", async () => {
		//#given
		setMainSession("ses_main")
		const openclawConfig = {
			enabled: true,
			gateways: {},
			hooks: {
				stop: {
					enabled: true,
					gateway: "discord",
					instruction: "notify",
				},
			},
		}
		const eventHandler = createEventHandler({
			ctx: createEventHandlerContext(),
			pluginConfig: { openclaw: openclawConfig } as never,
			firstMessageVariantGate: {
				markSessionCreated: () => {},
				clear: () => {},
			},
			managers: createManagers(),
			hooks: {} as never,
		})

		//#when
		await eventHandler({
			event: { type: "session.status", properties: { sessionID: "ses_main", status: { type: "idle" } } },
		} as never)
		await eventHandler({
			event: { type: "session.idle", properties: { sessionID: "ses_main" } },
		} as never)

		//#then
		expectOpenClawWake("stop", openclawConfig, {
			sessionId: "ses_main",
			projectPath: "/repo",
		})
	})

	test("#given real idle before synthetic idle #when both events arrive #then openclaw stop hook is triggered once", async () => {
		//#given
		setMainSession("ses_main")
		const openclawConfig = {
			enabled: true,
			gateways: {},
			hooks: {
				stop: {
					enabled: true,
					gateway: "discord",
					instruction: "notify",
				},
			},
		}
		const eventHandler = createEventHandler({
			ctx: createEventHandlerContext(),
			pluginConfig: { openclaw: openclawConfig } as never,
			firstMessageVariantGate: {
				markSessionCreated: () => {},
				clear: () => {},
			},
			managers: createManagers(),
			hooks: {} as never,
		})

		//#when
		await eventHandler({
			event: { type: "session.idle", properties: { sessionID: "ses_main" } },
		} as never)
		await eventHandler({
			event: { type: "session.status", properties: { sessionID: "ses_main", status: { type: "idle" } } },
		} as never)

		//#then
		expectOpenClawWake("stop", openclawConfig, {
			sessionId: "ses_main",
			projectPath: "/repo",
		})
	})

	test("#given subagent idle #when event handler runs #then openclaw stop hook is not triggered", async () => {
		//#given
		setMainSession("ses_main")
		subagentSessions.add("ses_sub")
		const eventHandler = createEventHandler({
			ctx: createEventHandlerContext(),
			pluginConfig: {
				openclaw: {
					enabled: true,
					gateways: {},
					hooks: {
						stop: {
							enabled: true,
							gateway: "discord",
							instruction: "notify",
						},
					},
				},
			} as never,
			firstMessageVariantGate: {
				markSessionCreated: () => {},
				clear: () => {},
			},
			managers: createManagers(),
			hooks: {} as never,
		})

		//#when
		await eventHandler({
			event: { type: "session.idle", properties: { sessionID: "ses_sub" } },
		} as never)

		//#then
		expectNoOpenClawWake("stop")
	})

	test("#given main session idle with running background tasks #when event handler runs #then openclaw stop hook is not triggered", async () => {
		//#given
		setMainSession("ses_main")
		const openclawConfig = {
			enabled: true,
			gateways: {},
			hooks: {
				stop: {
					enabled: true,
					gateway: "discord",
					instruction: "notify",
				},
			},
		}
		const eventHandler = createEventHandler({
			ctx: createEventHandlerContext(),
			pluginConfig: { openclaw: openclawConfig } as never,
			firstMessageVariantGate: {
				markSessionCreated: () => {},
				clear: () => {},
			},
			managers: {
				...createManagers(),
				backgroundManager: {
					getAllDescendantTasks: () => [{ id: "bg_1", status: "running" }],
					hasPendingParentNotificationWork: () => false,
				},
			} as never,
			hooks: {} as never,
		})

		//#when
		await eventHandler({
			event: { type: "session.idle", properties: { sessionID: "ses_main" } },
		} as never)

		//#then
		expectNoOpenClawWake("stop")
	})

	test("#given main session idle with pending descendant background tasks #when event handler runs #then openclaw stop hook is not triggered", async () => {
		//#given
		setMainSession("ses_main")
		const openclawConfig = {
			enabled: true,
			gateways: {},
			hooks: {
				stop: {
					enabled: true,
					gateway: "discord",
					instruction: "notify",
				},
			},
		}
		const eventHandler = createEventHandler({
			ctx: createEventHandlerContext(),
			pluginConfig: { openclaw: openclawConfig } as never,
			firstMessageVariantGate: {
				markSessionCreated: () => {},
				clear: () => {},
			},
			managers: {
				...createManagers(),
				backgroundManager: {
					getAllDescendantTasks: () => [{ id: "bg_nested", status: "pending" }],
					hasPendingParentNotificationWork: () => false,
				},
			} as never,
			hooks: {} as never,
		})

		//#when
		await eventHandler({
			event: { type: "session.idle", properties: { sessionID: "ses_main" } },
		} as never)

		//#then
		expectNoOpenClawWake("stop")
	})

	test("#given main session idle suppressed by active background tasks #when notification work settles after task completion #then openclaw stop hook is retried once", async () => {
		//#given
		setMainSession("ses_main")
		const openclawConfig = {
			enabled: true,
			gateways: {},
			hooks: {
				stop: {
					enabled: true,
					gateway: "discord",
					instruction: "notify",
				},
			},
		}
		let hasActiveBackgroundTask = true
		let onParentNotificationWorkSettled: ((sessionID: string) => void | Promise<void>) | undefined
		const eventHandler = createEventHandler({
			ctx: createEventHandlerContext(),
			pluginConfig: { openclaw: openclawConfig } as never,
			firstMessageVariantGate: {
				markSessionCreated: () => {},
				clear: () => {},
			},
			managers: {
				...createManagers(),
				backgroundManager: {
					getAllDescendantTasks: () => hasActiveBackgroundTask ? [{ id: "bg_1", status: "running" }] : [],
					hasPendingParentNotificationWork: () => false,
					setOnParentNotificationWorkSettled: (callback: (sessionID: string) => void | Promise<void>) => {
						onParentNotificationWorkSettled = callback
					},
				},
			} as never,
			hooks: {} as never,
		})

		await eventHandler({
			event: { type: "session.idle", properties: { sessionID: "ses_main" } },
		} as never)
		expectNoOpenClawWake("stop")

		//#when
		hasActiveBackgroundTask = false
		await onParentNotificationWorkSettled?.("ses_main")

		//#then
		expectOpenClawWake("stop", openclawConfig, {
			sessionId: "ses_main",
			projectPath: "/repo",
		})
	})

	test("#given main session idle with unsettled background notification work #when event handler runs #then openclaw stop hook is not triggered", async () => {
		//#given
		setMainSession("ses_main")
		const openclawConfig = {
			enabled: true,
			gateways: {},
			hooks: {
				stop: {
					enabled: true,
					gateway: "discord",
					instruction: "notify",
				},
			},
		}
		const eventHandler = createEventHandler({
			ctx: createEventHandlerContext(),
			pluginConfig: { openclaw: openclawConfig } as never,
			firstMessageVariantGate: {
				markSessionCreated: () => {},
				clear: () => {},
			},
			managers: {
				...createManagers(),
				backgroundManager: {
					getAllDescendantTasks: () => [],
					hasPendingParentNotificationWork: () => true,
				},
			} as never,
			hooks: {} as never,
		})

		//#when
		await eventHandler({
			event: { type: "session.idle", properties: { sessionID: "ses_main" } },
		} as never)

		//#then
		expectNoOpenClawWake("stop")
	})

	test("#given main session idle suppressed by unsettled notifications #when notification work settles #then openclaw stop hook is retried once", async () => {
		//#given
		setMainSession("ses_main")
		const openclawConfig = {
			enabled: true,
			gateways: {},
			hooks: {
				stop: {
					enabled: true,
					gateway: "discord",
					instruction: "notify",
				},
			},
		}
		let hasPendingNotificationWork = true
		let onParentNotificationWorkSettled: ((sessionID: string) => void | Promise<void>) | undefined
		const eventHandler = createEventHandler({
			ctx: createEventHandlerContext(),
			pluginConfig: { openclaw: openclawConfig } as never,
			firstMessageVariantGate: {
				markSessionCreated: () => {},
				clear: () => {},
			},
			managers: {
				...createManagers(),
				backgroundManager: {
					getAllDescendantTasks: () => [],
					hasPendingParentNotificationWork: () => hasPendingNotificationWork,
					setOnParentNotificationWorkSettled: (callback: (sessionID: string) => void | Promise<void>) => {
						onParentNotificationWorkSettled = callback
					},
				},
			} as never,
			hooks: {} as never,
		})

		//#when
		await eventHandler({
			event: { type: "session.idle", properties: { sessionID: "ses_main" } },
		} as never)

		//#then
		expectNoOpenClawWake("stop")
		expect(onParentNotificationWorkSettled).toBeDefined()

		//#when
		hasPendingNotificationWork = false
		await onParentNotificationWorkSettled?.("ses_main")

		//#then
		expectOpenClawWake("stop", openclawConfig, {
			sessionId: "ses_main",
			projectPath: "/repo",
		})
	})

	test("#given synthetic idle suppressed by unsettled notifications #when notification work settles #then openclaw stop hook is retried once", async () => {
		//#given
		setMainSession("ses_main")
		const openclawConfig = {
			enabled: true,
			gateways: {},
			hooks: {
				stop: {
					enabled: true,
					gateway: "discord",
					instruction: "notify",
				},
			},
		}
		let hasPendingNotificationWork = true
		let onParentNotificationWorkSettled: ((sessionID: string) => void | Promise<void>) | undefined
		const eventHandler = createEventHandler({
			ctx: createEventHandlerContext(),
			pluginConfig: { openclaw: openclawConfig } as never,
			firstMessageVariantGate: {
				markSessionCreated: () => {},
				clear: () => {},
			},
			managers: {
				...createManagers(),
				backgroundManager: {
					getAllDescendantTasks: () => [],
					hasPendingParentNotificationWork: () => hasPendingNotificationWork,
					setOnParentNotificationWorkSettled: (callback: (sessionID: string) => void | Promise<void>) => {
						onParentNotificationWorkSettled = callback
					},
				},
			} as never,
			hooks: {} as never,
		})

		//#when
		await eventHandler({
			event: {
				type: "session.status",
				properties: { sessionID: "ses_main", status: { type: "idle" } },
			},
		} as never)

		//#then
		expectNoOpenClawWake("stop")
		expect(onParentNotificationWorkSettled).toBeDefined()

		//#when
		hasPendingNotificationWork = false
		await onParentNotificationWorkSettled?.("ses_main")

		//#then
		expectOpenClawWake("stop", openclawConfig, {
			sessionId: "ses_main",
			projectPath: "/repo",
		})
	})

	test("#given deferred stop wake session is deleted #when notification work settles later #then no stale stop hook is retried", async () => {
		//#given
		setMainSession("ses_main")
		const openclawConfig = {
			enabled: true,
			gateways: {},
			hooks: {
				stop: {
					enabled: true,
					gateway: "discord",
					instruction: "notify",
				},
				"session-end": {
					enabled: true,
					gateway: "discord",
					instruction: "notify",
				},
			},
		}
		let hasPendingNotificationWork = true
		let onParentNotificationWorkSettled: ((sessionID: string) => void | Promise<void>) | undefined
		const eventHandler = createEventHandler({
			ctx: createEventHandlerContext(),
			pluginConfig: { openclaw: openclawConfig } as never,
			firstMessageVariantGate: {
				markSessionCreated: () => {},
				clear: () => {},
			},
			managers: {
				...createManagers(),
				backgroundManager: {
					getAllDescendantTasks: () => [],
					hasPendingParentNotificationWork: () => hasPendingNotificationWork,
					setOnParentNotificationWorkSettled: (callback: (sessionID: string) => void | Promise<void>) => {
						onParentNotificationWorkSettled = callback
					},
				},
			} as never,
			hooks: {} as never,
		})

		await eventHandler({
			event: { type: "session.idle", properties: { sessionID: "ses_main" } },
		} as never)

		await eventHandler({
			event: { type: "session.deleted", properties: { info: { id: "ses_main" } } },
		} as never)

		//#when
		hasPendingNotificationWork = false
		await onParentNotificationWorkSettled?.("ses_main")

		//#then
		expectOpenClawWake("session-end", openclawConfig, {
			sessionId: "ses_main",
			projectPath: "/repo",
		})
	})

	test("#given deferred stop wake and active info sessionID event #when notification work settles later #then no stale stop hook is retried", async () => {
		//#given
		setMainSession("ses_main")
		const openclawConfig = {
			enabled: true,
			gateways: {},
			hooks: {
				stop: {
					enabled: true,
					gateway: "discord",
					instruction: "notify",
				},
			},
		}
		let hasPendingNotificationWork = true
		let onParentNotificationWorkSettled: ((sessionID: string) => void | Promise<void>) | undefined
		const eventHandler = createEventHandler({
			ctx: createEventHandlerContext(),
			pluginConfig: { openclaw: openclawConfig } as never,
			firstMessageVariantGate: {
				markSessionCreated: () => {},
				clear: () => {},
			},
			managers: {
				...createManagers(),
				backgroundManager: {
					getAllDescendantTasks: () => [],
					hasPendingParentNotificationWork: () => hasPendingNotificationWork,
					setOnParentNotificationWorkSettled: (callback: (sessionID: string) => void | Promise<void>) => {
						onParentNotificationWorkSettled = callback
					},
				},
			} as never,
			hooks: {} as never,
		})

		await eventHandler({
			event: { type: "session.idle", properties: { sessionID: "ses_main" } },
		} as never)
		expectNoOpenClawWake("stop")

		//#when
		await eventHandler({
			event: { type: "message.updated", properties: { info: { sessionID: "ses_main", role: "user" } } },
		} as never)
		hasPendingNotificationWork = false
		await onParentNotificationWorkSettled?.("ses_main")

		//#then
		expectNoOpenClawWake("stop")
	})

	test("#given main session deleted #when event handler runs #then openclaw session-end hook is triggered", async () => {
		//#given
		setMainSession("ses_main")
		const openclawConfig = {
			enabled: true,
			gateways: {},
			hooks: {
				"session-end": {
					enabled: true,
					gateway: "discord",
					instruction: "notify",
				},
			},
		}
		const eventHandler = createEventHandler({
			ctx: createEventHandlerContext(),
			pluginConfig: { openclaw: openclawConfig } as never,
			firstMessageVariantGate: {
				markSessionCreated: () => {},
				clear: () => {},
			},
			managers: createManagers(),
			hooks: {} as never,
		})

		//#when
		await eventHandler({
			event: { type: "session.deleted", properties: { info: { id: "ses_main" } } },
		} as never)

		//#then
		expectOpenClawWake("session-end", openclawConfig, {
			sessionId: "ses_main",
			projectPath: "/repo",
		})
	})
})

export {}
