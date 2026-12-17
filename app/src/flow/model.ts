export type FlowNode = { id: string; text: string; x: number; y: number; shape?: 'decision' | 'end'; alternate?: boolean; screen?: string; next: [string, string][] }
export const nodes: FlowNode[] = [
 {id:'scan',text:'Scan QR or URL',x:200,y:130,shape:'end',next:[['Find your bloc','find']]},
 {id:'find',text:'Find your bloc',x:390,y:130,screen:'choose',next:[['Add details','details']]},
 {id:'details',text:'Supporter details',x:620,y:130,screen:'business',next:[['Review and pay','pay']]},
 {id:'pay',text:'Review and pay',x:850,y:130,screen:'checkout',next:[['Pre-authorise payment','confirmation']]},
 {id:'confirmation',text:'Confirmation',x:1080,y:130,screen:'paid',next:[['Send for approval','review']]},
 {id:'account',text:'My account',x:2140,y:130,screen:'paid',next:[]},
 {id:'live-business',text:'On the wall',x:3635,y:130,next:[['Secure renewal','renew-decision']]},
 {id:'renew-decision',text:'Renew?',x:3865,y:130,shape:'decision',next:[['Yes · renew','renew'],['No · term ends','term-end']]},
 {id:'renew',text:'Renew',x:4095,y:130,next:[['Renewal complete','renewed']]},
 {id:'renewed',text:'Renewed',x:4325,y:130,shape:'end',next:[]},
 {id:'released',text:'Payment released',x:1080,y:260,alternate:true,next:[['Find another bloc','find']]},
 {id:'changes',text:'Change logo',x:1900,y:260,alternate:true,next:[['Back to review','review']]},
 {id:'resubmit',text:'Resubmit logo',x:2420,y:260,alternate:true,next:[['Into next batch, no venue review','venues']]},
 {id:'term-end',text:'Term ends',x:3865,y:260,alternate:true,next:[['Add to that install day\'s batch','remove']]},
 {id:'review',text:'Review logo',x:1590,y:400,screen:'review',next:[['Decide','approve']]},
 {id:'approve',text:'Approve?',x:1900,y:400,shape:'decision',screen:'review',next:[['Approve','approved'],['Ask for changes · with a note','changes'],['Decline · with a reason','decline']]},
 {id:'approved',text:'Approved',x:2140,y:400,screen:'review',next:[['Update supporter account','account'],['Release batch at cutoff','venues']]},
 {id:'live-venue',text:'On the wall',x:3635,y:400,screen:'venue-wall',next:[]},
 {id:'decline',text:'Decline with reason',x:1900,y:530,alternate:true,screen:'review',next:[['Release payment','released']]},
 {id:'venues',text:'Batch',x:2420,y:670,screen:'venues',next:[['Download logos','download']]},
 {id:'download',text:'Download logos',x:2670,y:670,screen:'install',next:[['Confirm batch: blocs Scheduled','print']]},
 {id:'print',text:'Print',x:2910,y:670,next:[['Check print','draft-right']]},
 {id:'draft-right',text:'Print right?',x:3150,y:670,shape:'decision',next:[['Yes · install','install'],['No · report','report']]},
 {id:'install',text:'Install at the wall',x:3390,y:670,next:[['Take wall photo','photo'],['Problem at the wall','report']]},
 {id:'photo',text:'Wall photo',x:3635,y:670,next:[['Match logos, notify venue','live-venue'],['Notify supporter','live-business']]},
 {id:'report',text:'Report a problem',x:3150,y:800,alternate:true,screen:'problem',next:[['Ask supporter to resubmit','resubmit']]},
 {id:'remove',text:'Remove logo',x:3865,y:800,alternate:true,next:[['On the install day','open']]},
 {id:'open',text:'Open or next logo',x:4095,y:800,shape:'end',next:[]},
]
// Messages sent to someone (email or notification): drawn purple.
// Top of each lane, then the bottom of the last. Rows are packed to fit the diamonds and the return gutter.
export const laneEdges = [45, 315, 585, 915]
export const notifications = new Set(['photo>live-venue', 'photo>live-business', 'approve>changes', 'decline>released', 'report>resubmit', 'released', 'live-venue', 'live-business'])
export const getNode = (id: string) => nodes.find((node) => node.id === id)!
export const phases = [{text:'Book',x:120},{text:'Approve',x:1240},{text:'Fabricate',x:2320},{text:'Install',x:3290},{text:'Live · end of term',x:3755}]
// Only people get a lane: what the platform does by itself is the label on the line between their steps.
export const lanes = ['Supporter','Venue','Fabricator']
const pages: Record<string, string> = {
  choose: '/app/?venue=rogers-centre&wall=1&step=bloc', business: '/app/?venue=rogers-centre&wall=1&spot=a4&step=business',
  checkout: '/app/?venue=rogers-centre&wall=1&spot=a4&term=annual&step=review', paid: '/app/?venue=rogers-centre&wall=1&spot=a4&term=annual&step=booked',
  'venue-wall': '/dashboard/#/walls/entrance-a',
  review: '/dashboard/#/walls/entrance-a/b5',
  venues: '/fabricator/', install: '/fabricator/#/wall/north-concourse/b2',
  problem: '/fabricator/#/wall/north-concourse/b2/report',
}
export const pageFor = (node: FlowNode) => node.screen ? pages[node.screen] : undefined
