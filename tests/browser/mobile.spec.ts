import { expect, test } from '@playwright/test'
test('360 × 640: create, restore draft, edit, report, back up, and reload offline', async ({ page, context }) => {
  await page.goto('/')
  await page.getByRole('button',{name:'Add customer'}).click()
  await page.getByLabel('Name',{exact:true}).fill('Ramesh')
  await page.getByRole('button',{name:'Save',exact:true}).click()
  await page.getByRole('button',{name:'You Gave'}).click()
  await page.getByRole('button',{name:'5',exact:true}).click()
  await page.getByRole('button',{name:'0',exact:true}).click()
  await expect(page.getByLabel('Amount')).toHaveValue('50')
  await page.reload()
  await expect(page.getByLabel('Amount')).toHaveValue('50')
  await page.getByRole('button',{name:'Save',exact:true}).click()
  await expect(page.getByText('Transaction saved')).toBeVisible()
  await page.getByRole('button',{name:'Edit',exact:true}).click()
  await page.getByLabel('Amount').fill('55.25')
  await page.getByRole('button',{name:'Save',exact:true}).click()
  await page.getByRole('button',{name:'You Got'}).click()
  await page.getByLabel('Amount').fill('5')
  await page.getByRole('button',{name:'Save',exact:true}).click()
  await page.getByRole('button',{name:'Back'}).click()
  await page.getByRole('button',{name:'Reports'}).click()
  await expect(page.getByLabel('₹50.25')).toBeVisible()
  await page.getByRole('button',{name:'Settings'}).click()
  const pendingDownload = page.waitForEvent('download')
  await page.getByRole('button',{name:'Export backup'}).click()
  expect((await pendingDownload).suggestedFilename()).toMatch(/^udhaar-khata-.*\.json$/)
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button',{name:'Customers'}).click()
  await expect(page.getByRole('button',{name:/Ramesh/})).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
})


test('hold to speak shows a final recognition result only after release', async ({ page }) => {
  await page.addInitScript(() => {
    class MockRecognition {
      onresult?: (event: unknown) => void
      onend?: () => void
      start() {
        const result = Object.assign([{ transcript: 'Ramesh paid 500', confidence: .98 }], { isFinal: true })
        setTimeout(() => { this.onresult?.({ resultIndex: 0, results: [result] }); this.onend?.() }, 100)
      }
      stop() { this.onend?.() }
      abort() {}
    }
    Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: MockRecognition })
  })
  await page.goto('/')
  const mic = page.getByRole('button', { name: 'Hold to speak' })
  await mic.hover()
  await page.mouse.down()
  await expect(page.getByText('Ramesh paid 500')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.mouse.up()
  await expect(page.getByRole('dialog', { name: 'Review voice entry' })).toBeVisible()
})


test('records and reverses a text command with confirmation and no phone number', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button',{name:'Add customer'}).click()
  await page.getByLabel('Name',{exact:true}).fill('Ravi')
  await expect(page.getByLabel('Mobile number')).toHaveCount(0)
  await page.getByRole('button',{name:'Save',exact:true}).click()
  await page.getByRole('button',{name:'Back'}).click()
  await page.getByRole('button',{name:'Command or answer'}).click()
  const input=page.getByLabel('Command or answer')
  const interpret=page.getByRole('button',{name:'Interpret'})
  await input.fill('Ravi 500')
  await interpret.click()
  await expect(page.getByText('Is this credit or repayment?')).toBeVisible()
  await input.fill('Credit')
  await interpret.click()
  await expect(page.getByText(/After this change ₹500/)).toBeVisible()
  await input.fill('Yes')
  await interpret.click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button',{name:'Command or answer'}).click()
  await input.fill('Cancel the last transaction')
  await interpret.click()
  await expect(page.getByText(/Reverse transaction ₹500/)).toBeVisible()
  await page.getByRole('button',{name:'Confirm',exact:true}).click()
  await page.getByRole('button',{name:/Ravi/}).click()
  await expect(page.getByText('Reverse transaction',{exact:true})).toBeVisible()
})
