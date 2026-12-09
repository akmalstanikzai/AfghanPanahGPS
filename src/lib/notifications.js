const listeners = new Set()
let nextId = 0

export const notificationText = {
  en: { success: 'Success', error: 'Something went wrong', dismiss: 'Dismiss notification', saved: 'Record saved successfully.' },
  fa: { success: 'موفقانه', error: 'خطایی رخ داد', dismiss: 'بستن پیام', saved: 'ریکارد موفقانه ذخیره شد.' },
  ps: { success: 'بریالی', error: 'ستونزه رامنځته شوه', dismiss: 'پیغام بند کړئ', saved: 'ریکارډ په بریالیتوب خوندي شو.' },
}

export function notify(message, type = 'error') {
  if (!message) return
  const notification = { id: ++nextId, message: String(message), type }
  listeners.forEach(listener => listener(notification))
}

export function subscribeNotifications(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function notifySaved() {
  const language = document.documentElement.lang || 'en'
  notify((notificationText[language] || notificationText.en).saved, 'success')
}
