export function deploymentBadge(
  dev: boolean,
  { name, version, repositoryUrl }: { name: string; version: string; repositoryUrl: string },
  deployment?: string,
  previewPrNumber?: string,
) {
  if (dev) return { label: "Local", variant: "subtle-neutral" } as const;

  const prNumber = Number(previewPrNumber);
  if (deployment === "pr" && Number.isSafeInteger(prNumber) && prNumber > 0) {
    return {
      label: `Preview #${prNumber}`,
      variant: "subtle-warning",
      href: `${repositoryUrl}/pull/${prNumber}`,
    } as const;
  }

  if (deployment === "main") {
    return {
      label: "Main preview",
      variant: "subtle-warning",
      href: `${repositoryUrl}/tree/main`,
    } as const;
  }

  return {
    label: `v${version}`,
    variant: "subtle-info",
    href: `${repositoryUrl}/releases#release-${encodeURIComponent(`${name}@${version}`)}`,
  } as const;
}
