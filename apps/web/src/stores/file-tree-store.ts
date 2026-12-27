import { create } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { immer } from "zustand/middleware/immer";
import { toast } from "sonner";

import { LOCAL_ROOT } from "@/lib/fs/fs-roots";
import { publishFileMutation, serializeFileMutation } from "@/lib/fs/mutations";
import {
	ancestorDirPathsForFile,
	dirname,
	isUnder,
} from "@/lib/fs/core/path-utils";

import type { LayeredFS } from "@/lib/fs/layered-fs";
import type { FileNode } from "@/lib/fs/core/file-node.types";
import type { SnapshotFSMutation } from "@/lib/fs/snapshot";
import type { ProjectFileChange } from "@/lib/fs/project-target";

const DEFAULT_MAIN_BAL = `import ballerina/io;

public function main() {
    io:println("Hello, World!");
}`;

const DEFAULT_BALLERINA_TOML = `[package]
org = "playground"
name = "{name}"
version = "0.1.0"`;

export type ActiveFile = {
	path: string;
	content: string;
	dirty: boolean;
	deleted?: boolean;
};

export type FileOperationDialog = {
	type:
		| "new-file"
		| "new-folder"
		| "new-package"
		| "rename-file"
		| "rename-folder"
		| "delete-file"
		| "delete-folder"
		| "fork-file"
		| "fork-folder";
	path: string;
	defaultName?: string;
} | null;

type FileTreeState = {
	tempTree: FileNode[];
	localTree: FileNode[];
	activeFile: ActiveFile | null;
	ready: boolean;

	fileOperationDialog: FileOperationDialog;

	expandedPaths: Set<string>;
};

type FileTreeActions = {
	init(fs: LayeredFS): Promise<void>;
	fs(): LayeredFS;

	openFile(path: string): Promise<void>;
	saveFile(): Promise<boolean>;
	createFile(path: string): Promise<boolean>;
	deleteFile(path: string): Promise<boolean>;
	renameFile(oldPath: string, newPath: string): Promise<boolean>;

	createDir(path: string): Promise<boolean>;
	deleteDir(path: string): Promise<boolean>;
	clearLocalspace(): void;

	updateFileContent(content: string): void;

	exists(path: string): Promise<boolean>;
	existsFile(path: string): Promise<boolean>;

	createNewFile(path: string): Promise<boolean>;
	createNewDir(path: string): Promise<boolean>;

	createNewPackage(path: string, name: string): Promise<boolean>;

	setFileOperationDialog(dialog: FileOperationDialog): void;

	toggleDir(path: string): void;
	expandDir(path: string): void;
	collapseDir(path: string): void;

	_syncTrees(): Promise<void>;

	applyMutation(mutation: SnapshotFSMutation): Promise<void>;

	applyProjectChanges(changes: ProjectFileChange[]): Promise<void>;

	loadSharedFiles(
		root: FileNode,
		openRelativePath?: string | null,
	): Promise<{ loaded: boolean; openPath: string | null }>;
};

export const useFileTreeStore = create<FileTreeState & FileTreeActions>()(
	immer((set, get) => {
		let fs: LayeredFS | null = null;

		const _fs = (): LayeredFS => {
			if (!fs) throw new Error("[FileTreeStore] FS not initialised");
			return fs;
		};

		const writeAndPublish = (path: string, content: string) =>
			serializeFileMutation(async () => {
				const modTime = Date.now();
				if (!(await _fs().writeFile(path, content, modTime))) return false;
				publishFileMutation({ type: "writeFile", path, content, modTime });
				return true;
			});

		const mkdirAndPublish = (path: string) =>
			serializeFileMutation(async () => {
				if (!(await _fs().mkdirAll(path))) return false;
				publishFileMutation({ type: "mkdirAll", path });
				return true;
			});

		const removeAndPublish = (path: string) =>
			serializeFileMutation(async () => {
				if (!(await _fs().remove(path))) return false;
				publishFileMutation({ type: "remove", path });
				return true;
			});

		return {
			tempTree: [],
			localTree: [],
			activeFile: null,
			ready: false,
			fileOperationDialog: null,
			expandedPaths: new Set<string>(),

			async init(instance) {
				if (fs) return;
				fs = instance;
				const tempTree = await fs.tempTree();
				const localTree = await fs.localTree();
				set((s) => {
					if (!fs) return;
					s.tempTree = tempTree;
					s.localTree = localTree;
					s.ready = true;
				});
			},

			fs() {
				return _fs();
			},

			async openFile(path) {
				const file = await _fs().open(path);
				if (!file) return;
				const dirs = ancestorDirPathsForFile(path);
				set((s) => {
					s.activeFile = {
						path,
						content: file.content,
						dirty: false,
					};
					for (const d of dirs) s.expandedPaths.add(d);
				});
			},

			async saveFile() {
				if (!get().activeFile?.dirty) return false;
				const saved = await serializeFileMutation(async () => {
					const activeFile = get().activeFile;
					if (!activeFile?.dirty) return null;
					if (activeFile.deleted) {
						toast.error("This file was deleted by the running program.");
						return null;
					}
					const { path, content } = activeFile;
					const modTime = Date.now();
					if (!(await _fs().writeFile(path, content, modTime))) return null;
					publishFileMutation({ type: "writeFile", path, content, modTime });
					return { path, content };
				});
				if (!saved) return false;
				set((s) => {
					if (
						s.activeFile?.path === saved.path &&
						s.activeFile.content === saved.content
					) {
						s.activeFile.dirty = false;
					}
				});
				await get()._syncTrees();
				return true;
			},

			async createFile(path) {
				if (!(await writeAndPublish(path, ""))) return false;
				await get()._syncTrees();
				return true;
			},

			async deleteFile(path) {
				if (!(await removeAndPublish(path))) return false;
				set((s) => {
					if (s.activeFile?.path === path) s.activeFile = null;
				});
				await get()._syncTrees();
				return true;
			},

			async renameFile(oldPath, newPath) {
				const result = await serializeFileMutation(async () => {
					if (!(await _fs().move(oldPath, newPath))) return false;
					publishFileMutation({ type: "move", oldPath, newPath });
					return true;
				});
				if (!result) return false;
				set((s) => {
					if (!s.activeFile) return;
					const currentPath = s.activeFile.path;
					let moved = false;
					if (currentPath === oldPath) {
						s.activeFile.path = newPath;
						moved = true;
					} else if (currentPath.startsWith(`${oldPath}/`)) {
						const suffix = currentPath.slice(oldPath.length);
						s.activeFile.path = newPath + suffix;
						moved = true;
					}
					if (moved) {
						for (const d of ancestorDirPathsForFile(s.activeFile.path)) {
							s.expandedPaths.add(d);
						}
					}
				});
				await get()._syncTrees();
				return true;
			},

			async createDir(path) {
				if (!(await mkdirAndPublish(path))) return false;
				await get()._syncTrees();
				return true;
			},

			async deleteDir(path) {
				if (!(await removeAndPublish(path))) return false;
				set((s) => {
					const activePath = s.activeFile?.path;
					if (activePath === path || activePath?.startsWith(`${path}/`)) {
						s.activeFile = null;
					}
				});
				await get()._syncTrees();
				return true;
			},

			clearLocalspace() {
				void serializeFileMutation(async () => {
					const removedPaths = (await _fs().localTree()).map(
						(entry) => `${LOCAL_ROOT}/${entry.name}`,
					);
					_fs().clearLocalspace();
					for (const path of removedPaths) {
						publishFileMutation({ type: "remove", path });
					}
				}).catch(() => {
					toast.error("Failed to clear the local workspace.");
				});
				set((s) => {
					s.localTree = [];
					s.expandedPaths = new Set(
						[...s.expandedPaths].filter((path) => !isUnder(path, LOCAL_ROOT)),
					);
					if (s.activeFile && isUnder(s.activeFile.path, LOCAL_ROOT)) {
						s.activeFile = null;
					}
				});
			},

			updateFileContent(content) {
				set((s) => {
					if (s.activeFile) {
						s.activeFile.content = content;
						s.activeFile.dirty = true;
					}
				});
			},

			async exists(path) {
				try {
					return !!(await _fs().stat(path));
				} catch {
					return false;
				}
			},

			async existsFile(path) {
				try {
					const info = await _fs().stat(path);
					return !!info && !info.isDir;
				} catch {
					return false;
				}
			},

			async createNewFile(path) {
				if (!(await writeAndPublish(path, ""))) return false;
				await get()._syncTrees();
				await get().openFile(path);
				return true;
			},

			async createNewDir(path) {
				if (!(await mkdirAndPublish(path))) return false;
				await get()._syncTrees();
				return true;
			},

			async createNewPackage(path, name) {
				const dirPath = `${path}/${name}`;
				const tomlPath = `${dirPath}/Ballerina.toml`;
				const balPath = `${dirPath}/main.bal`;
				const tomlContent = DEFAULT_BALLERINA_TOML.replace("{name}", name);
				const result = await serializeFileMutation(async () => {
					if (!(await _fs().mkdirAll(dirPath))) return false;
					const modTime = Date.now();
					const [tomlResult, balResult] = await Promise.all([
						_fs().writeFile(tomlPath, tomlContent, modTime),
						_fs().writeFile(balPath, DEFAULT_MAIN_BAL, modTime),
					]);
					if (!tomlResult || !balResult) {
						await _fs().remove(dirPath);
						return false;
					}
					publishFileMutation({ type: "mkdirAll", path: dirPath });
					publishFileMutation({
						type: "writeFile",
						path: tomlPath,
						content: tomlContent,
						modTime,
					});
					publishFileMutation({
						type: "writeFile",
						path: balPath,
						content: DEFAULT_MAIN_BAL,
						modTime,
					});
					return true;
				});
				if (!result) {
					await get()._syncTrees();
					return false;
				}
				await get()._syncTrees();
				await get().openFile(balPath);
				return true;
			},

			setFileOperationDialog(dialog) {
				set((s) => {
					s.fileOperationDialog = dialog;
				});
			},

			toggleDir(path) {
				set((s) => {
					if (s.expandedPaths.has(path)) {
						s.expandedPaths.delete(path);
					} else {
						s.expandedPaths.add(path);
					}
				});
			},

			expandDir(path) {
				set((s) => {
					s.expandedPaths.add(path);
				});
			},

			collapseDir(path) {
				set((s) => {
					s.expandedPaths.delete(path);
				});
			},

			async _syncTrees() {
				const fs = _fs();
				const tempTree = await fs.tempTree();
				const localTree = await fs.localTree();
				set((s) => {
					s.tempTree = tempTree;
					s.localTree = localTree;
				});
			},

			async applyMutation(mutation: SnapshotFSMutation) {
				const fs = _fs();
				switch (mutation.type) {
					case "writeFile": {
						const existing = await fs.open(mutation.path);
						const changed = existing?.content !== mutation.content;
						const result = await fs.writeFile(
							mutation.path,
							mutation.content,
							mutation.modTime,
						);
						if (!result) {
							throw new Error(`writeFile failed: ${mutation.path}`);
						}
						const dirs = ancestorDirPathsForFile(mutation.path);
						let conflicted = false;
						set((s) => {
							for (const d of dirs) s.expandedPaths.add(d);
							if (s.activeFile?.path !== mutation.path) return;
							s.activeFile.deleted = false;
							if (s.activeFile.dirty) {
								conflicted = changed;
							} else {
								s.activeFile.content = mutation.content;
							}
						});
						if (conflicted) {
							toast.warning(
								"The running program changed this file; saving will overwrite its changes.",
							);
						}
						break;
					}
					case "mkdirAll": {
						const result = await fs.mkdirAll(mutation.path);
						if (!result) {
							throw new Error(`mkdirAll failed: ${mutation.path}`);
						}
						set((s) => {
							s.expandedPaths.add(mutation.path);
							for (const path of ancestorDirPathsForFile(mutation.path)) {
								s.expandedPaths.add(path);
							}
						});
						break;
					}
					case "remove": {
						const result = await fs.remove(mutation.path);
						if (!result) throw new Error(`remove failed: ${mutation.path}`);
						let preservedDraft = false;
						set((s) => {
							s.expandedPaths = new Set(
								[...s.expandedPaths].filter(
									(path) =>
										path !== mutation.path &&
										!path.startsWith(`${mutation.path}/`),
								),
							);
							const activeFile = s.activeFile;
							if (
								!activeFile ||
								(activeFile.path !== mutation.path &&
									!activeFile.path.startsWith(`${mutation.path}/`))
							)
								return;
							if (activeFile.dirty) {
								activeFile.deleted = true;
								preservedDraft = true;
							} else {
								s.activeFile = null;
							}
						});
						if (preservedDraft) {
							toast.warning(
								"The running program deleted this file; its unsaved changes are still open.",
							);
						}
						break;
					}
					case "move": {
						if (
							mutation.oldPath !== mutation.newPath &&
							(await fs.stat(mutation.newPath))
						) {
							throw new Error(`move destination exists: ${mutation.newPath}`);
						}
						const result = await fs.move(mutation.oldPath, mutation.newPath);
						if (!result) {
							throw new Error(
								`move failed: ${mutation.oldPath} to ${mutation.newPath}`,
							);
						}
						set((s) => {
							if (!s.activeFile) return;
							const currentPath = s.activeFile.path;
							let moved = false;
							if (currentPath === mutation.oldPath) {
								s.activeFile.path = mutation.newPath;
								moved = true;
							} else if (currentPath.startsWith(`${mutation.oldPath}/`)) {
								s.activeFile.path =
									mutation.newPath + currentPath.slice(mutation.oldPath.length);
								moved = true;
							}
							if (moved) {
								for (const path of ancestorDirPathsForFile(s.activeFile.path)) {
									s.expandedPaths.add(path);
								}
							}
						});
						break;
					}
				}
				await get()._syncTrees();
			},

			async applyProjectChanges(changes) {
				const fs = _fs();
				try {
					await serializeFileMutation(async () => {
						for (const change of changes) {
							const { path } = change;
							if (change.kind === "write") {
								const { content } = change;
								const dir = dirname(path);
								if (!(await fs.stat(dir))) {
									if (!(await fs.mkdirAll(dir)))
										throw new Error(`${path}: could not write file`);
									publishFileMutation({ type: "mkdirAll", path: dir });
								}
								const modTime = Date.now();
								if (!(await fs.writeFile(path, content, modTime)))
									throw new Error(`${path}: could not write file`);
								publishFileMutation({
									type: "writeFile",
									path,
									content,
									modTime,
								});
							} else {
								if (!(await fs.remove(path)))
									throw new Error(`${path}: could not delete file`);
								publishFileMutation({ type: "remove", path });
							}
							set((s) => {
								if (s.activeFile?.path !== path) return;
								if (change.kind === "delete") {
									s.activeFile = null;
									return;
								}
								s.activeFile.deleted = false;
								if (!s.activeFile.dirty) s.activeFile.content = change.content;
							});
						}
					});
				} finally {
					await get()._syncTrees();
				}
			},

			async loadSharedFiles(
				root: FileNode,
				openRelativePath?: string | null,
			): Promise<{ loaded: boolean; openPath: string | null }> {
				try {
					const openPath = await _fs().graftSharedTree(root, openRelativePath);
					const tempTree = await _fs().tempTree();
					const localTree = await _fs().localTree();
					set((s) => {
						s.tempTree = tempTree;
						s.localTree = localTree;
					});
					return { loaded: true, openPath };
				} catch {
					return { loaded: false, openPath: null };
				}
			},
		};
	}),
);

export const useTempTree = () => useFileTreeStore((s) => s.tempTree);
export const useLocalTree = () => useFileTreeStore((s) => s.localTree);

export const useActiveFile = () => useFileTreeStore((s) => s.activeFile);
export const useActiveFilePath = () =>
	useFileTreeStore((s) => s.activeFile?.path ?? null);

export const useFileOperationDialog = () =>
	useFileTreeStore((s) => s.fileOperationDialog);

export const useExpandedPaths = () => useFileTreeStore((s) => s.expandedPaths);

export const useFileTreeActions = () =>
	useFileTreeStore(
		useShallow((s) => ({
			openFile: s.openFile,
			saveFile: s.saveFile,
			createFile: s.createFile,
			deleteFile: s.deleteFile,
			renameFile: s.renameFile,
			createDir: s.createDir,
			deleteDir: s.deleteDir,
			clearLocalspace: s.clearLocalspace,
			updateFileContent: s.updateFileContent,
			exists: s.exists,
			existsFile: s.existsFile,
			createNewFile: s.createNewFile,
			createNewDir: s.createNewDir,
			createNewPackage: s.createNewPackage,
			setFileOperationDialog: s.setFileOperationDialog,
			toggleDir: s.toggleDir,
			expandDir: s.expandDir,
			collapseDir: s.collapseDir,
			loadSharedFiles: s.loadSharedFiles,
			applyProjectChanges: s.applyProjectChanges,
		})),
	);
