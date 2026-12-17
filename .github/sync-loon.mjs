// 在 Actions 的一次性检出中运行。只读上游文件内容，不执行上游代码或安装脚本。
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const plugin = "Siri.LLM.lpx";
const files = [plugin, "src/module.mjs", "test/platforms.test.mjs"];
const read = (ref, file) => git("show", `${ref}:${file}`);

function system(ref) {
	const headers = read(ref, plugin).match(/^#!system[ \t]*=[ \t]*[^\r\n]+/gim);
	if (headers?.length !== 1) throw Error(`${ref} 的 Loon 系统声明缺失或重复`);
	const header = headers[0].trimEnd();
	const native = header.split("=")[1].split(",").some(os => os.trim().toLowerCase() === "ipados");
	return { header, native };
}

// 生成器和对应测试引用同一条声明。遇到歧义时停下，避免改到 Shadowrocket。
function patched(ref, file, { header, native }) {
	const content = read(ref, file);
	if (native) return content;
	const literal = value => file === plugin ? value : JSON.stringify(value);
	const parts = content.split(literal(header));
	if (parts.length !== 2) throw Error(`${ref} 的 ${file} 中找不到唯一的 ${header}`);
	return parts.join(literal(header + ",iPadOS"));
}

const upstream = git("rev-parse", "--verify", `${process.argv[2]}^{commit}`).trim();
const base = git("merge-base", "HEAD", upstream).trim();
const previous = system(base);
if (previous.native || base === upstream) {
	console.log(previous.native ? "已同步原生支持 iPadOS 的版本，停止同步。" : "上游没有新提交。");
	process.exit(0);
}

if (git("status", "--porcelain")) throw Error("需要干净的工作区");
if (git("diff", "--name-only", base, upstream, "--", ".github/workflows", ".github/sync-loon.mjs")) {
	throw Error("上游改动了自动化脚本，请人工审核。");
}

const next = system(upstream);
const updates = new Map();
for (const file of files) {
	// 只有分支相对于共同祖先的差异恰好是我们的补丁，才允许自动覆盖该文件。
	if (read("HEAD", file) !== patched(base, file, previous)) throw Error(`请人工合并本地改动：${file}`);
	if (!git("ls-tree", upstream, "--", file).startsWith("100644 ")) throw Error(`上游文件类型变化：${file}`);
	updates.set(file, patched(upstream, file, next));
}

try {
	git("merge", "--no-ff", "--no-commit", upstream);
} catch (error) {
	const conflicts = git("diff", "--name-only", "--diff-filter=U").trim().split("\n");
	if (!conflicts.every(file => updates.has(file))) throw error;
}
git("restore", "--source", upstream, "--staged", "--worktree", "--", ...files);
for (const [file, content] of updates) writeFileSync(file, content);
git("add", "--", ...files);
const message = next.native ? "采用上游原生 iPadOS 支持，结束同步" : "保留 Loon iPadOS 支持";
git("commit", "-m", `同步 SirilLM/siri-llm@${upstream.slice(0, 12)}，${message}`);
console.log(message);
