export const aiProviders = ["claude", "openai", "codex"] as const;
export type AiProvider = typeof aiProviders[number];
export const aiLabels = {
  claude: "Claude API 키",
  openai: "OpenAI API 키",
  codex: "Codex 액세스 토큰",
} as const;
