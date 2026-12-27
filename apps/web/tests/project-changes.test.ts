import { expect, test } from "bun:test";

import { EphemeralFS } from "../src/lib/fs/ephemeral-fs";
import { LayeredFS } from "../src/lib/fs/layered-fs";
import {
	serializeFileMutation,
	subscribeFileMutations,
} from "../src/lib/fs/mutations";
import { useFileTreeStore } from "../src/stores/file-tree-store";

import type { SnapshotFSMutation } from "../src/lib/fs/snapshot";

test("project changes wait for queued mutations and are published in order", async () => {
	const fs = new LayeredFS(new EphemeralFS(), new EphemeralFS());
	await fs.mkdirAll("/tmp/p");
	await fs.writeFile("/tmp/p/old.bal", "old");
	const store = useFileTreeStore.getState();
	await store.init(fs);

	const published: SnapshotFSMutation[] = [];
	const unsubscribe = subscribeFileMutations((m) => published.push(m));
	const release = Promise.withResolvers<void>();
	try {
		const blocker = serializeFileMutation(() => release.promise);
		const applied = store.applyProjectChanges([
			{ kind: "delete", path: "/tmp/p/old.bal" },
			{ kind: "write", path: "/tmp/p/main.bal", content: "main" },
			{ kind: "write", path: "/tmp/p/modules/a/a.bal", content: "a" },
		]);
		await Bun.sleep(5);
		expect(await fs.stat("/tmp/p/old.bal")).not.toBeNull();
		release.resolve();
		await Promise.all([blocker, applied]);

		expect(published).toEqual([
			{ type: "remove", path: "/tmp/p/old.bal" },
			{
				type: "writeFile",
				path: "/tmp/p/main.bal",
				content: "main",
				modTime: expect.any(Number),
			},
			{ type: "mkdirAll", path: "/tmp/p/modules/a" },
			{
				type: "writeFile",
				path: "/tmp/p/modules/a/a.bal",
				content: "a",
				modTime: expect.any(Number),
			},
		]);
		expect((await fs.open("/tmp/p/modules/a/a.bal"))?.content).toBe("a");
	} finally {
		release.resolve();
		unsubscribe();
	}
});
