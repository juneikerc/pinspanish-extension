import type {
  BackgroundRequest,
  BackgroundResponse,
  ContentRequest,
  ContentResponse,
} from "../types";

export function isBackgroundRequest(
  value: unknown,
): value is BackgroundRequest {
  if (!value || typeof value !== "object" || !("type" in value)) return false;
  return [
    "vocabulary:save",
    "vocabulary:list",
    "vocabulary:count",
    "vocabulary:delete",
    "vocabulary:clear",
  ].includes(String(value.type));
}

export async function sendBackgroundMessage(
  request: BackgroundRequest,
): Promise<BackgroundResponse> {
  return chrome.runtime.sendMessage(request) as Promise<BackgroundResponse>;
}

export async function sendContentMessage(
  tabId: number,
  request: ContentRequest,
): Promise<ContentResponse> {
  return chrome.tabs.sendMessage(tabId, request) as Promise<ContentResponse>;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "An unexpected error occurred.";
}
