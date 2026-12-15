export type FlowNode = { id: string; text: string; x: number; y: number; shape?: 'decision' | 'end'; alternate?: boolean; screen?: string; next: [string, string][] }
export const nodes: FlowNode[] = [
 {id:'scan',text:'Scan QR or URL',x:220,y:200,shape:'end',next:[['Find your bloc','find']]},
 {id:'find',text:'Find your bloc',x:390,y:200,screen:'choose',next:[['Add details','details']]},
 {id:'details',text:'Business details',x:620,y:200,screen:'business',next:[['Review and pay','pay']]},
 {id:'pay',text:'Review and pay',x:850,y:200,screen:'checkout',next:[['Payment taken','payment']]},
 {id:'confirmation',text:'Confirmation',x:1080,y:200,screen:'paid',next:[['Continue to review','needs']]},
 {id:'account',text:'My account',x:2140,y:200,screen:'paid',next:[['Added automatically','batch']]},
 {id:'live-business',text:'On the wall',x:4480,y:200,next:[['Renew?','renew-decision']]},
 {id:'renew-decision',text:'Renew?',x:4710,y:200,shape:'decision',next:[['Yes · renew','renew'],['No · term ends','term-end']]},
 {id:'renew',text:'Renew',x:4940,y:200,next:[['Renewal complete','renewed']]},
 {id:'renewed',text:'Renewed',x:5170,y:200,shape:'end',next:[]},
 {id:'term-end',text:'Term ends',x:4710,y:350,alternate:true,next:[['Pending removal','pending-remove']]},
 {id:'refund-email',text:'Refund email',x:1840,y:350,alternate:true,next:[['Find another bloc','find']]},
 {id:'needs',text:'Bloc to approve',x:1440,y:560,screen:'venue-walls',next:[['Review mark','review']]},
 {id:'review',text:'Review mark',x:1660,y:560,screen:'review',next:[['Make decision','approve']]},
 {id:'approve',text:'Approve?',x:1900,y:560,shape:'decision',next:[['Yes · approve','approved'],['No · decline','decline']]},
 {id:'approved',text:'Approved',x:2140,y:560,screen:'approved',next:[['Update customer account','account']]},
 {id:'installs',text:'Delivery progress',x:2420,y:560,screen:'venue-walls',next:[['Progress updates as marks are printed','delivery-day']]},
 {id:'delivery-day',text:'Delivery day',x:3520,y:560,next:[['Install at the wall','install']]},
 {id:'live-venue',text:'On the wall',x:4480,y:560,screen:'venue-wall',next:[['Notify business','live-business']]},
 {id:'pending-remove',text:'Pending removal',x:4710,y:710,alternate:true,screen:'venue-wall',next:[['Create removal job','remove']]},
 {id:'decline',text:'Decline',x:1900,y:710,alternate:true,screen:'declined',next:[['Automatic refund','refund']]},
 {id:'payment',text:'Payment held',x:850,y:920,next:[['Confirm booking','confirmation']]},
 {id:'batch',text:'Auto-added to delivery',x:2420,y:920,next:[['Open delivery calendar','calendar']]},
 {id:'refund',text:'Automatic refund',x:1900,y:1070,alternate:true,next:[['Send refund email','refund-email']]},
 {id:'problem-handling',text:'Problem handling',x:3390,y:1070,alternate:true,next:[['Resolved · prepare again','artwork'],['Refund customer','refund']]},
 {id:'status',text:'Status: on the wall',x:4480,y:900,next:[['Update venue','live-venue'],['Monthly payouts','payout']]},
 {id:'payout',text:'Monthly payouts',x:4940,y:920,screen:'fabricator-money',next:[['Continue booked term','renew-decision']]},
 {id:'calendar',text:'Delivery calendar',x:2420,y:1280,screen:'calendar',next:[['Download artwork','artwork']]},
 {id:'artwork',text:'Download artwork',x:2670,y:1280,screen:'install',next:[['Print','print']]},
 {id:'print',text:'Print',x:2910,y:1280,next:[['Check print','draft-right']]},
 {id:'draft-right',text:'Print right?',x:3150,y:1280,shape:'decision',next:[['Yes · deliver','deliver'],['No · report','report']]},
 {id:'deliver',text:'Deliver to venue',x:3650,y:1280,next:[['Confirm delivery day','delivery-day']]},
 {id:'install',text:'Install at the wall',x:3890,y:1010,next:[['Take photo','photo'],['Problem at the wall','problem-handling']]},
 {id:'photo',text:'Take photo',x:4130,y:1010,next:[['Mark installed','installed']]},
 {id:'installed',text:'Mark installed',x:4370,y:1010,next:[['Update status','status']]},
 {id:'remove',text:'Remove mark',x:4710,y:1110,alternate:true,next:[['Mark removed','removed']]},
 {id:'removed',text:'Mark removed',x:4940,y:1110,alternate:true,next:[['Release spot','open']]},
 {id:'open',text:'Bloc opens',x:5170,y:1110,shape:'end',next:[['New booking','find']]},
 {id:'report',text:'Report a problem',x:3150,y:1440,alternate:true,screen:'problem',next:[['Follow up','problem-handling']]},
]
// Messages sent to someone (email or notification): drawn purple.
export const notifications = new Set(['live-venue>live-business', 'refund>refund-email', 'confirmation>needs', 'refund-email', 'live-business', 'needs'])
export const getNode = (id: string) => nodes.find((node) => node.id === id)!
export const phases = [{text:'Book',x:160},{text:'Approve',x:1340},{text:'Make',x:2320},{text:'Deliver & install',x:3520},{text:'Live · end of term',x:4480}]
export const lanes = ['Business','Venue','Blocparty','Fabricator']
export const notes = [
 {x:390,y:350,text:'Spot held 10 min; sign up before paying'},
 {x:1440,y:710,text:'Rules flag a conflict; they never block'},
 {x:2670,y:1070,text:'One delivery a month per venue, same day'},
 {x:4940,y:350,text:'Reminders 30 · 14 · 3 days before term ends'},
 {x:3890,y:1130,text:'Blocparty installs and removes; the fabricator only delivers'},
 {x:3890,y:1440,text:'Fabricator paid $45 per mark delivered'},
]

const pages: Record<string, string> = {
  choose: '/app/?venue=rogers-centre&wall=1&step=bloc', business: '/app/?venue=rogers-centre&wall=1&spot=a4&step=business',
  checkout: '/app/?venue=rogers-centre&wall=1&spot=a4&term=6m&step=review', paid: '/app/?venue=rogers-centre&wall=1&spot=a4&term=6m&step=booked',
  'venue-walls': '/dashboard/#/walls', 'venue-wall': '/dashboard/#/walls/entrance-a',
  review: '/dashboard/#/walls/entrance-a', approved: '/dashboard/#/walls/entrance-a', declined: '/dashboard/#/walls/entrance-a',
  calendar: '/fabricator/#/calendar', install: '/fabricator/#/wall/north-concourse/b2',
  problem: '/fabricator/#/wall/north-concourse/b2/report', 'fabricator-money': '/fabricator/#/money',
}
export const pageFor = (node: FlowNode) => node.screen ? pages[node.screen] : undefined
