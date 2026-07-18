import { createBackgroundMessageHandler } from "./message-handler";
import { isBackgroundRequest } from "../messaging/runtime";
import { VocabularyRepository } from "../storage/vocabulary-repository";

const handleMessage = createBackgroundMessageHandler(
  new VocabularyRepository(),
);

chrome.runtime.onInstalled.addListener(() => {
  console.info("PinSpanish is ready. Vocabulary stays in extension storage.");
});

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (!isBackgroundRequest(request)) return false;
  void handleMessage(request).then(sendResponse);
  return true;
});
