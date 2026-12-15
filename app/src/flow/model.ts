export type FlowNode = { id: string; text: string; x: number; y: number; shape?: 'decision' | 'end'; alternate?: boolean; screen?: string; next: [string, string][] }
export const nodes: FlowNode[] = [
 {id:'scan',text:'Scan QR or URL',x:200,y:205,shape:'end',next:[['Find your bloc','find']]},
 {id:'find',text:'Find your bloc',x:390,y:205,screen:'choose',next:[['Add details','details']]},
 {id:'details',text:'Supporter details',x:620,y:205,screen:'business',next:[['Review and pay','pay']]},
 {id:'pay',text:'Review and pay',x:850,y:205,screen:'checkout',next:[['Payment held','confirmation']]},
 {id:'confirmation',text:'Confirmation',x:1080,y:205,screen:'paid',next:[['Continue to review','needs']]},
 {id:'account',text:'My account',x:2140,y:205,screen:'paid',next:[]},
 {id:'live-business',text:'On the wall',x:3880,y:205,next:[['Renew?','renew-decision']]},
 {id:'renew-decision',text:'Renew?',x:4110,y:205,shape:'decision',next:[['Yes · renew','renew'],['No · term ends','term-end']]},
 {id:'renew',text:'Renew',x:4340,y:205,next:[['Renewal complete','renewed']]},
 {id:'renewed',text:'Renewed',x:4570,y:205,shape:'end',next:[]},
 {id:'term-end',text:'Term ends',x:4110,y:335,alternate:true,next:[['Pending removal','pending-remove']]},
 {id:'resubmit',text:'Resubmit mark',x:2420,y:335,next:[['Back to delivery calendar','calendar']]},
 {id:'print-supporter',text:'Printed',x:2910,y:335,next:[]},
 {id:'refund-email',text:'Refund email',x:1760,y:335,alternate:true,next:[['Find another bloc','find']]},
 {id:'needs',text:'Bloc to approve',x:1380,y:475,screen:'review',next:[['Review mark','review']]},
 {id:'review',text:'Review mark',x:1590,y:475,screen:'review',next:[['Make decision','approve']]},
 {id:'approve',text:'Approve?',x:1900,y:475,shape:'decision',screen:'review',next:[['Yes · approve','approved'],['No · decline','decline']]},
 {id:'approved',text:'Approved',x:2140,y:475,screen:'review',next:[['Update customer account','account'],['Auto-added to delivery','calendar']]},
 {id:'live-venue',text:'On the wall',x:3880,y:475,screen:'venue-wall',next:[]},
 {id:'pending-remove',text:'Pending removal',x:4110,y:605,alternate:true,screen:'venue-wall',next:[['Create removal job','remove']]},
 {id:'print-venue',text:'Printed',x:2910,y:605,next:[]},
 {id:'decline',text:'Decline',x:1900,y:605,alternate:true,screen:'review',next:[['Automatic refund','refund-email']]},
 {id:'calendar',text:'Delivery calendar',x:2420,y:745,screen:'calendar',next:[['Download artwork','artwork']]},
 {id:'artwork',text:'Download artwork',x:2670,y:745,screen:'install',next:[['Print','print']]},
 {id:'print',text:'Print',x:2910,y:745,next:[['Check print','draft-right'],['Notify venue','print-venue'],['Notify supporter','print-supporter']]},
 {id:'draft-right',text:'Print right?',x:3150,y:745,shape:'decision',next:[['Yes · install','install'],['No · report','report']]},
 {id:'install',text:'Install at the wall',x:3390,y:745,next:[['Take photo','photo'],['Problem at the wall','report']]},
 {id:'photo',text:'Take photo',x:3635,y:745,next:[['Mark installed','installed']]},
 {id:'installed',text:'Mark installed',x:3880,y:745,next:[['Notify venue','live-venue'],['Notify supporter','live-business']]},
 {id:'report',text:'Report a problem',x:3150,y:875,alternate:true,screen:'problem',next:[['Ask supporter to resubmit','resubmit']]},
 {id:'remove',text:'Remove mark',x:4110,y:875,alternate:true,next:[['Mark removed','removed']]},
 {id:'removed',text:'Mark removed',x:4340,y:875,alternate:true,next:[['Release spot','open']]},
 {id:'open',text:'Bloc opens',x:4570,y:875,shape:'end',next:[]},
]
// Messages sent to someone (email or notification): drawn purple.
// Top of each lane, then the bottom of the last. Rows are packed to fit the diamonds and the return gutter.
export const laneEdges = [120, 390, 660, 990]
export const notifications = new Set(['print>print-venue', 'print>print-supporter', 'print-venue', 'print-supporter', 'installed>live-venue', 'installed>live-business', 'decline>refund-email', 'refund-email', 'live-venue', 'live-business'])
export const getNode = (id: string) => nodes.find((node) => node.id === id)!
export const phases = [{text:'Book',x:160},{text:'Approve',x:1340},{text:'Fabricate',x:2320},{text:'Deliver & install',x:3290},{text:'Live · end of term',x:3880}]
// Only people get a lane: what the platform does by itself is the label on the line between their steps.
export const lanes = ['Supporter','Venue','Fabricator']
const pages: Record<string, string> = {
  choose: '/app/?venue=rogers-centre&wall=1&step=bloc', business: '/app/?venue=rogers-centre&wall=1&spot=a4&step=business',
  checkout: '/app/?venue=rogers-centre&wall=1&spot=a4&term=6m&step=review', paid: '/app/?venue=rogers-centre&wall=1&spot=a4&term=6m&step=booked',
  'venue-wall': '/dashboard/#/walls/entrance-a',
  review: '/dashboard/#/walls/entrance-a/b5',
  calendar: '/fabricator/#/calendar', install: '/fabricator/#/wall/north-concourse/b2',
  problem: '/fabricator/#/wall/north-concourse/b2/report',
}
export const pageFor = (node: FlowNode) => node.screen ? pages[node.screen] : undefined
