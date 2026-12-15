export type FlowNode = { id: string; text: string; x: number; y: number; shape?: 'decision' | 'end'; alternate?: boolean; screen?: string; next: [string, string][] }
export const nodes: FlowNode[] = [
 {id:'scan',text:'Scan QR or URL',x:200,y:205,shape:'end',next:[['Find your bloc','find']]},
 {id:'find',text:'Find your bloc',x:390,y:205,screen:'choose',next:[['Add details','details']]},
 {id:'details',text:'Supporter details',x:620,y:205,screen:'business',next:[['Review and pay','pay']]},
 {id:'pay',text:'Review and pay',x:850,y:205,screen:'checkout',next:[['Payment taken','payment']]},
 {id:'confirmation',text:'Confirmation',x:1080,y:205,screen:'paid',next:[['Continue to review','needs']]},
 {id:'account',text:'My account',x:2140,y:205,screen:'paid',next:[['Added automatically','batch']]},
 {id:'live-business',text:'On the wall',x:4480,y:205,next:[['Renew?','renew-decision']]},
 {id:'renew-decision',text:'Renew?',x:4710,y:205,shape:'decision',next:[['Yes · renew','renew'],['No · term ends','term-end']]},
 {id:'renew',text:'Renew',x:4940,y:205,next:[['Renewal complete','renewed']]},
 {id:'renewed',text:'Renewed',x:5170,y:205,shape:'end',next:[]},
 {id:'term-end',text:'Term ends',x:4710,y:335,alternate:true,next:[['Pending removal','pending-remove']]},
 {id:'refund-email',text:'Refund email',x:1840,y:335,alternate:true,next:[['Find another bloc','find']]},
 {id:'needs',text:'Bloc to approve',x:1440,y:475,screen:'venue-walls',next:[['Review mark','review']]},
 {id:'review',text:'Review mark',x:1660,y:475,screen:'review',next:[['Make decision','approve']]},
 {id:'approve',text:'Approve?',x:1900,y:475,shape:'decision',next:[['Yes · approve','approved'],['No · decline','decline']]},
 {id:'approved',text:'Approved',x:2140,y:475,screen:'approved',next:[['Update customer account','account']]},
 {id:'installs',text:'Delivery progress',x:2420,y:475,screen:'venue-walls',next:[['Progress updates as marks are printed','delivery-day']]},
 {id:'delivery-day',text:'Delivery day',x:3520,y:475,next:[['Install at the wall','install']]},
 {id:'live-venue',text:'On the wall',x:4480,y:475,screen:'venue-wall',next:[['Notify supporter','live-business']]},
 {id:'pending-remove',text:'Pending removal',x:4710,y:605,alternate:true,screen:'venue-wall',next:[['Create removal job','remove']]},
 {id:'decline',text:'Decline',x:1900,y:605,alternate:true,screen:'declined',next:[['Automatic refund','refund']]},
 {id:'payment',text:'Payment held',x:850,y:745,next:[['Confirm booking','confirmation']]},
 {id:'batch',text:'Auto-added to delivery',x:2420,y:745,next:[['Open delivery calendar','calendar']]},
 {id:'refund',text:'Automatic refund',x:1900,y:865,alternate:true,next:[['Send refund email','refund-email']]},
 {id:'problem-handling',text:'Problem handling',x:3390,y:865,alternate:true,next:[['Resolved · prepare again','artwork'],['Refund customer','refund']]},
 {id:'status',text:'Status: on the wall',x:4480,y:725,next:[['Update venue','live-venue'],['Monthly payouts','payout']]},
 {id:'payout',text:'Monthly payouts',x:4940,y:725,screen:'fabricator-money',next:[['Continue booked term','renew-decision']]},
 {id:'calendar',text:'Delivery calendar',x:2420,y:1045,screen:'calendar',next:[['Download artwork','artwork']]},
 {id:'artwork',text:'Download artwork',x:2670,y:1045,screen:'install',next:[['Print','print']]},
 {id:'print',text:'Print',x:2910,y:1045,next:[['Check print','draft-right']]},
 {id:'draft-right',text:'Print right?',x:3150,y:1045,shape:'decision',next:[['Yes · deliver','deliver'],['No · report','report']]},
 {id:'deliver',text:'Deliver to venue',x:3650,y:1045,next:[['Confirm delivery day','delivery-day']]},
 {id:'install',text:'Install at the wall',x:3890,y:815,next:[['Take photo','photo'],['Problem at the wall','problem-handling']]},
 {id:'photo',text:'Take photo',x:4130,y:815,next:[['Mark installed','installed']]},
 {id:'installed',text:'Mark installed',x:4370,y:815,next:[['Update status','status']]},
 {id:'remove',text:'Remove mark',x:4710,y:905,alternate:true,next:[['Mark removed','removed']]},
 {id:'removed',text:'Mark removed',x:4940,y:905,alternate:true,next:[['Release spot','open']]},
 {id:'open',text:'Bloc opens',x:5170,y:905,shape:'end',next:[['New booking','find']]},
 {id:'report',text:'Report a problem',x:3150,y:1175,alternate:true,screen:'problem',next:[['Follow up','problem-handling']]},
]
// Messages sent to someone (email or notification): drawn purple.
// Top of each lane, then the bottom of the last. Rows are packed to fit the diamonds and the return gutter.
export const laneEdges = [120, 390, 660, 960, 1290]
export const notifications = new Set(['live-venue>live-business', 'refund>refund-email', 'refund-email', 'live-business'])
export const getNode = (id: string) => nodes.find((node) => node.id === id)!
export const phases = [{text:'Book',x:160},{text:'Approve',x:1340},{text:'Fabricate',x:2320},{text:'Deliver & install',x:3520},{text:'Live · end of term',x:4480}]
export const lanes = ['Supporter','Venue','Blocparty','Fabricator']
const pages: Record<string, string> = {
  choose: '/app/?venue=rogers-centre&wall=1&step=bloc', business: '/app/?venue=rogers-centre&wall=1&spot=a4&step=business',
  checkout: '/app/?venue=rogers-centre&wall=1&spot=a4&term=6m&step=review', paid: '/app/?venue=rogers-centre&wall=1&spot=a4&term=6m&step=booked',
  'venue-walls': '/dashboard/#/walls', 'venue-wall': '/dashboard/#/walls/entrance-a',
  review: '/dashboard/#/walls/entrance-a', approved: '/dashboard/#/walls/entrance-a', declined: '/dashboard/#/walls/entrance-a',
  calendar: '/fabricator/#/calendar', install: '/fabricator/#/wall/north-concourse/b2',
  problem: '/fabricator/#/wall/north-concourse/b2/report', 'fabricator-money': '/fabricator/#/money',
}
export const pageFor = (node: FlowNode) => node.screen ? pages[node.screen] : undefined
