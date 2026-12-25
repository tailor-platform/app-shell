// A minimal GitHub API client. In Actions the token comes from GH_TOKEN;
// locally it falls back to the gh CLI's login.

import { execFileSync } from "node:child_process";

const API = process.env.GITHUB_API_URL ?? "https://api.github.com";

export function resolveToken() {
  const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN;
  if (token) return token;
  return execFileSync("gh", ["auth", "token"], { encoding: "utf8" }).trim();
}

export function createGithub(token = resolveToken()) {
  async function request(method, path, body) {
    const response = await fetch(path.startsWith("http") ? path : `${API}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        accept: "application/vnd.github+json",
        "x-github-api-version": "2022-11-28",
        ...(body ? { "content-type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) {
      throw new Error(`${method} ${path} → ${response.status}: ${await response.text()}`);
    }
    return { data: response.status === 204 ? null : await response.json(), response };
  }

  return {
    rest: async (method, path, body) => (await request(method, path, body)).data,

    async paginate(path) {
      const items = [];
      let next = `${path}${path.includes("?") ? "&" : "?"}per_page=100`;
      while (next) {
        const { data, response } = await request("GET", next);
        items.push(...data);
        next = /<([^>]+)>;\s*rel="next"/.exec(response.headers.get("link") ?? "")?.[1];
      }
      return items;
    },

    async graphql(query, variables) {
      const { data } = await request("POST", "/graphql", { query, variables });
      if (data.errors?.length) throw new Error(`GraphQL: ${JSON.stringify(data.errors)}`);
      return data.data;
    },
  };
}
