chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ ritualActionInstalledAt: Date.now() })
})
