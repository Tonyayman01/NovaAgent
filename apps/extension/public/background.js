chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ ritualActionInstalledAt: Date.now() })
})

chrome.runtime.onMessageExternal.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'NOVA_AGENT_RITUAL_RECORDED') {
    sendResponse({ ok: false })
    return
  }

  chrome.storage.local.get({ novaAgentRitualRecords: [] }, (result) => {
    const records = Array.isArray(result.novaAgentRitualRecords) ? result.novaAgentRitualRecords : []
    chrome.storage.local.set({
      novaAgentRitualRecords: [
        {
          txHash: message.txHash,
          executionTxHash: message.executionTxHash,
          actionId: message.actionId,
          actionType: message.actionType,
          action: message.action,
          status: 'recorded',
          time: new Date().toLocaleString(),
        },
        ...records,
      ].slice(0, 25),
    }, () => sendResponse({ ok: true }))
  })

  return true
})
