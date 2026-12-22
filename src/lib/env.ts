function required(name: "SUPABASE_URL" | "SUPABASE_PUBLISHABLE_KEY"): string {
  const value = process.env[name];
  if (!value) throw new Error(`환경 변수 ${name} 이 없습니다. .env.example 을 보세요.`);
  return value;
}

export function supabaseEnv() {
  return { url: required("SUPABASE_URL"), key: required("SUPABASE_PUBLISHABLE_KEY") };
}
