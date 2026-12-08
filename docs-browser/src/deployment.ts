export function deploymentBadge(
  dev: boolean,
  { version, repositoryUrl }: { version: string; repositoryUrl: string },
  previewPrNumber?: string,
) {
  if (dev) return { label: "Local" };

  const prNumber = Number(previewPrNumber);
  if (Number.isSafeInteger(prNumber) && prNumber > 0) {
    return { label: `Preview #${prNumber}`, href: `${repositoryUrl}/pull/${prNumber}` };
  }

  return { label: `v${version}` };
}
