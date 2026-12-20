// Cloudflare の設定。"morita-hirofumi" が公開アドレスの前半になります（https://morita-hirofumi.<アカウントのサブドメイン>.workers.dev）。
// D1（内容のデータベース）と R2（写真の置き場所）は、初めて公開したときに自動で作られます。
import { bindings, defineConfig, exports, triggers } from "cf/config";

export default defineConfig({
	worker: {
		name: "morita-hirofumi",
		compatibilityDate: "2026-02-24",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "./src/worker.ts",
		// Site imports and exports need Workers Paid; Free's 10 ms CPU limit is unsuitable for media hashing.
		// For larger transfers, optionally set a higher CPU limit and redeploy after changing the plan or setting.
		// limits: {
		// 	cpuMs: 300000,
		// },
		triggers: [
			triggers.scheduled({
				schedule: "* * * * *",
			}),
		],
		env: {
			DB: bindings.d1({
				name: "morita-hirofumi",
			}),
			MEDIA: bindings.r2({
				name: "morita-hirofumi-media",
			}),
			EMDASH_ROOMS: bindings.durableObject({
				worker: "morita-hirofumi",
				exportName: "EmDashRoom",
			}),
			// Sandboxed plugins require Worker Loader, available on Workers paid plans. Uncomment to enable:
			// LOADER: bindings.workerLoader(),
		},
		exports: {
			EmDashRoom: exports.durableObject({
				storage: "sqlite",
			}),
		},
	},
});
