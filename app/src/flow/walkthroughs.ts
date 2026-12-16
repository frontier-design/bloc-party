import type { Ctx, Script } from '../walkthrough/engine'

// Where each step starts, set up directly so the walkthrough can open on any step.
const booking = '/app/?venue=rogers-centre&wall=1'
const phone = (src: string) => (c: Ctx) => c.frame('supporter', { src, device: 'phone' })
const venue = (src: string) => (c: Ctx) => c.frame('venue', { src, device: 'desktop' })
// Yorkville Florist printed, then open on its wall, where the install steps pick up.
const printedYorkville = ['text^=Dec 28', 'text*=Yorkville Florist', 'text=Mark printed']
const yorkvilleOnWall = (c: Ctx) => c.frame('fabricator', { src: '/fabricator/#/wall/galleria/a2', device: 'desktop' })
const fabricator = async (c: Ctx, ...clicks: string[]) => {
  await c.frame('fabricator', { src: '/fabricator/#/calendar', device: 'desktop' })
  for (const target of clicks) await c.click(target)
}

// The whole flow, as far as there are screens for it: a supporter books a bloc on their phone, the
// venue approves it, the fabricator prints it, and it goes live on the venue's wall until its term
// ends. Renewal and removal have no screens yet, so the minimap passes over them.
// Each step's node is where the minimap sits while it plays.
export const supporterToVenue: Script = {
  title: 'Book, approve, print, go live',
  // Typed business details carry across reloads in this tab; start every run blank.
  reset: () => sessionStorage.removeItem('blocparty.business'),
  steps: [
    {
      title: 'Scan the QR at the wall',
      node: 'scan',
      run: (c) => c.frame('supporter', { src: '/app/?venue=rogers-centre&wall=1', device: 'phone', enter: 'fade' }),
    },
    {
      title: 'Find your bloc',
      node: 'find',
      from: phone(booking),
      run: async (c) => {
        await c.click('text=Join the party')
        await c.click('text=Confirm')
        await c.click('[aria-label="b3"]')
        await c.click('text=Continue')
      },
    },
    {
      title: 'Add business details',
      node: 'details',
      from: phone(`${booking}&spot=b3&step=business`),
      run: async (c) => {
        await c.type('[placeholder="Northside Coffee Inc."]', 'Northside Coffee Inc.')
        // The app's own autofill fills the rest of whichever section is open.
        await c.key('Meta+Shift+Enter')
        await c.click('text=Next')
        await c.waitFor('text=Use the logo maker')
        await c.key('Meta+Shift+Enter')
        await c.click('text=Next')
        await c.click('.term-card:has([aria-label="6 months"])')
        await c.click('text=Continue')
      },
    },
    {
      title: 'Review and pay',
      node: 'pay',
      from: phone(`${booking}&spot=b3&term=6m&step=review`),
      run: async (c) => {
        await c.click('text^=Pay $')
        await c.click('text=Continue with Google')
        await c.waitFor("text=You're booked!", 15000)
      },
    },
    {
      title: 'Booked: waiting on the venue',
      node: 'confirmation',
      from: phone(`${booking}&spot=b3&term=6m&step=booked`),
      run: async (c) => { await c.move('text^=Venue reviewing your mark'); await c.wait(600) },
    },
    {
      title: 'Venue: a bloc to review',
      node: 'review',
      from: phone(`${booking}&spot=b3&term=6m&step=booked`),
      run: async (c) => {
        await c.frame('venue', { src: '/dashboard/#/home', device: 'desktop', enter: 'right' })
        await c.move('text=Blocs to approve')
      },
    },
    {
      title: 'Review Bloc',
      node: 'review',
      from: venue('/dashboard/#/home'),
      run: async (c) => {
        await c.click('text=Kensington Bikes · b5')
        await c.waitFor('text=Awaiting approval')
        await c.wait(600)
      },
    },
    {
      title: 'Decline: the supporter is refunded',
      node: 'decline',
      from: venue('/dashboard/#/walls/entrance-a/b5'),
      run: async (c) => {
        await c.click('text=Decline')
        await c.type('.decline textarea', 'Logo is too small to read from the concourse.')
        await c.click('text=Decline and refund')
        await c.waitFor('text^=Declined')
        await c.wait(900)
        // Undo puts it back, to take the approval path instead.
        await c.click('text=Undo')
        await c.waitFor('text=Approve')
      },
    },
    {
      title: 'Approve: added to the next install',
      node: 'approved',
      from: venue('/dashboard/#/walls/entrance-a/b5'),
      run: async (c) => {
        await c.click('text=Approve')
        await c.waitFor('text=Approved, awaiting install')
        await c.move('text=Approved, awaiting install')
        await c.wait(600)
      },
    },
    {
      title: 'Supporter: My account',
      node: 'account',
      // The booking only lives in the page that paid for it, so pay again to get there directly.
      from: async (c) => {
        await phone(`${booking}&spot=b3&term=6m&step=review`)(c)
        await c.click('text^=Pay $')
        await c.click('text=Continue with Google')
        await c.waitFor("text=You're booked!", 15000)
        await venue('/dashboard/#/walls/entrance-a/b5')(c)
        await c.click('text=Approve')
      },
      run: async (c) => {
        // Back to the phone that paid, then home and into the account. Opened past the payment,
        // there's no signed-in phone to go back to, so the account page loads directly.
        const account = '/app/?step=account'
        const has = (target: string) => c.waitFor(target, 300).then(() => true, () => false)
        await c.frame('supporter', { src: account, device: 'phone', enter: 'left', keep: true })
        if (await has("text=You're booked!")) await c.click('text=Done')
        if (await has('text=Account')) await c.click('text=Account')
        else if (!(await has('text=My account'))) await c.frame('supporter', { src: account, device: 'phone' })
        await c.move('text=My account')
        await c.wait(600)
      },
    },
    {
      title: 'Fabricator: install calendar',
      node: 'calendar',
      from: async (c) => { await venue('/dashboard/#/walls/entrance-a/b5')(c); await c.click('text=Approve') },
      run: async (c) => {
        await c.frame('fabricator', { src: '/fabricator/#/calendar', device: 'desktop', enter: 'right' })
        await c.click('text^=Dec 28')
        await c.waitFor('text*=Yorkville Florist')
      },
    },
    {
      title: 'Download artwork',
      node: 'artwork',
      from: (c) => fabricator(c, 'text^=Dec 28'),
      run: async (c) => {
        await c.click('text*=Yorkville Florist')
        // Moving, not clicking: a click would really download the file.
        await c.move('text=Download artwork')
        await c.wait(600)
      },
    },
    {
      title: 'Print',
      node: 'print',
      from: (c) => fabricator(c, 'text^=Dec 28', 'text*=Yorkville Florist'),
      run: async (c) => {
        await c.click('text=Mark printed')
        await c.waitFor('text^=Printed Yorkville Florist')
        await c.wait(600)
        // Printing moves the panel on to the next mark; open this one on its wall to install it.
        await yorkvilleOnWall(c)
        await c.waitFor('text=Take photo')
      },
    },
    {
      title: 'Problem at the wall',
      node: 'report',
      from: (c) => fabricator(c, ...printedYorkville).then(() => yorkvilleOnWall(c)),
      run: async (c) => {
        await c.click('text=Report a problem')
        await c.click('text=Wrong colour for the wall')
        await c.move('text=Send report')
        await c.wait(600)
        // Back out: the print is fine, so on to install it.
        await c.click('[aria-label="Back"]')
        await c.waitFor('text=Take photo')
      },
    },
    {
      title: 'Install: take a photo',
      node: 'photo',
      from: (c) => fabricator(c, ...printedYorkville).then(() => yorkvilleOnWall(c)),
      run: async (c) => {
        await c.click('text=Take photo')
        // A click can't take a real photo, so a stand-in goes straight into the camera input.
        await c.photo('input[type=file]')
        await c.waitFor('text=Photo added')
        await c.wait(600)
      },
    },
    {
      title: 'Mark installed',
      node: 'installed',
      from: async (c) => {
        await fabricator(c, ...printedYorkville).then(() => yorkvilleOnWall(c))
        await c.photo('input[type=file]')
      },
      run: async (c) => {
        await c.click('text=Mark installed')
        await c.waitFor('text^=Installed Yorkville Florist')
        await c.wait(900)
      },
    },
    {
      title: 'Live: on the venue\'s wall',
      node: 'live-venue',
      from: (c) => fabricator(c, 'text^=Dec 28'),
      run: async (c) => {
        await c.frame('venue', { src: '/dashboard/#/walls/entrance-a', device: 'desktop', enter: 'left' })
        await c.move('text=Installed')
        await c.wait(600)
      },
    },
    {
      title: 'Term ends: pending removal',
      node: 'pending-remove',
      from: venue('/dashboard/#/walls/entrance-a'),
      run: async (c) => {
        await c.click('[aria-label="e5, Harbour Yoga"]')
        await c.waitFor('text*=Remov')
        await c.wait(600)
      },
    },
  ],
}
