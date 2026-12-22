import { afterEach, expect, test, vi } from "vitest";
import { codexResult, runCodex } from "./codex-runner";

const { execute, end } = vi.hoisted(() => ({ execute: vi.fn(), end: vi.fn() }));
vi.mock("node:child_process", () => ({ execFile: execute }));
vi.mock("server-only", () => ({}));
afterEach(() => { vi.resetAllMocks(); vi.unstubAllEnvs(); });

const output = [
  { type: "thread.started" },
  { type: "item.completed", item: { type: "agent_message", text: "앞선 메시지" } },
  { type: "item.completed", item: { type: "agent_message", text: "결과" } },
  { type: "turn.completed", usage: { input_tokens: 30, output_tokens: 40 } },
].map((x) => JSON.stringify(x)).join("\n");

test("마지막 답과 사용량만 읽고 중간에 끊긴 답과 오류는 버린다", () => {
  expect(codexResult('{"type":"error"}\n' + output).text).toBe("결과");
  expect(codexResult(output)).toEqual({ text: "결과", usage: { input_tokens: 30, output_tokens: 40 } });
  expect(() => codexResult(output.slice(0, output.lastIndexOf("\n")))).toThrow();
  expect(() => codexResult(output + '\n{"type":"turn.failed"}')).toThrow();
});

test("외부 실행에는 명령행과 부모 환경 변수에 비밀 값을 넣지 않는다", async () => {
  vi.stubEnv("MORAK_CODEX_IMAGE", "sha256:" + "0".repeat(64));
  vi.stubEnv("TOKEN_KEY", "private-encryption-value");
  const token = crypto.randomUUID();
  execute.mockImplementation((_file, _args, _options, cb) => {
    cb(null, output);
    return { stdin: { on: vi.fn(), end } };
  });
  expect((await runCodex(token, "내용")).text).toBe("결과");
  const [file, args, options] = execute.mock.calls[0];
  expect(file).toBe("docker");
  expect(args).toEqual(expect.arrayContaining(["--read-only", "--rm", "--pull=never", "--cap-drop=ALL"]));
  expect(JSON.stringify([args, options])).not.toContain(token);
  expect(options.env.TOKEN_KEY).toBeUndefined();
  expect(end).toHaveBeenCalledWith(token + "\n내용");
  await expect(runCodex("줄\n바꿈", "내용")).rejects.toThrow();
  expect(execute).toHaveBeenCalledTimes(1);
});
