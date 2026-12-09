import test from 'node:test'
import assert from 'node:assert/strict'
import { notify, notifySaved, subscribeNotifications } from './notifications.js'

test('feedback reaches subscribers, ignores clears, and cleans up subscriptions', () => {
  const received = []
  const unsubscribe = subscribeNotifications(item => received.push(item))
  notify('Saved', 'success')
  notify('Could not save')
  notify('')
  assert.deepEqual(received.map(({ message, type }) => ({ message, type })), [
    { message: 'Saved', type: 'success' }, { message: 'Could not save', type: 'error' },
  ])
  assert.notEqual(received[0].id, received[1].id)
  unsubscribe()
  notify('After unmount')
  assert.equal(received.length, 2)
})

test('saving the same record twice emits two outcomes and uses the selected language', () => {
  const previous = globalThis.document
  globalThis.document = { documentElement: { lang: 'fa' } }
  const received = []
  const unsubscribe = subscribeNotifications(item => received.push(item))
  try {
    notifySaved()
    notifySaved()
    assert.equal(received.length, 2)
    assert.equal(received[0].message, 'ریکارد موفقانه ذخیره شد.')
    assert.equal(received[0].type, 'success')
    assert.notEqual(received[0].id, received[1].id)
  } finally {
    unsubscribe()
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  }
})
