const baseURL = process.env.PLAYWRIGHT_BASE_URL;

export default async function globalSetup() {
  if (!baseURL) return;
  const deadline = Date.now() + 90_000;
  let last = 'no response';
  while (Date.now() < deadline) {
    try {
      const response = await fetch(new URL('/api/health', baseURL));
      if (response.ok) return;
      last = `HTTP ${response.status}`;
    } catch (error) {
      last = error instanceof Error ? error.message : String(error);
    }
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  throw new Error(`The site at ${baseURL} did not become ready: ${last}`);
}
