export function getAuthenticatedMediaUrl(imageUrl: string) {
  if (
    !imageUrl.startsWith("/uploads/") ||
    imageUrl.startsWith("//")
  ) {
    return null;
  }

  const searchParams = new URLSearchParams({
    path: imageUrl,
  });

  return `/api/media?${searchParams.toString()}`;
}