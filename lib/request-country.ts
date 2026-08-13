export function getRequestCountry(request: Request): string | null {
  const value =
    request.headers.get("cf-ipcountry") ??
    request.headers.get("x-viewer-country");
  return value && /^[a-z]{2}$/i.test(value) ? value.toUpperCase() : null;
}
