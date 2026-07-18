import { errorMessage } from "../messaging/runtime";
import { VocabularyRepository } from "../storage/vocabulary-repository";
import type { BackgroundRequest, BackgroundResponse } from "../types";

export function createBackgroundMessageHandler(
  repository: VocabularyRepository,
): (request: BackgroundRequest) => Promise<BackgroundResponse> {
  return async (request) => {
    try {
      switch (request.type) {
        case "vocabulary:save":
          return { ok: true, data: await repository.save(request.draft) };
        case "vocabulary:list":
          return { ok: true, data: await repository.list() };
        case "vocabulary:count":
          return { ok: true, data: await repository.count() };
        case "vocabulary:delete":
          await repository.delete(request.id);
          return { ok: true, data: undefined };
        case "vocabulary:clear":
          await repository.clear();
          return { ok: true, data: undefined };
      }
    } catch (error) {
      return { ok: false, error: errorMessage(error) };
    }
  };
}
