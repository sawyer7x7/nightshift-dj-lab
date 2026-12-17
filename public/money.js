// A dollar in Nightshift is a whole unit of game cash. The numeric 'credits'
// field stays compatible with earlier saves, ledgers and recorded prices.
const amount=new Intl.NumberFormat('en-US',{maximumFractionDigits:0})
export const dollars=n=>(n<0?'−$':'$')+amount.format(Math.abs(n))
export const signedDollars=n=>(n>0?'+':'')+dollars(n)
export const dollarRange=(a,b)=>a===b?dollars(a):dollars(a)+'–'+dollars(b)

// Only apply to game-authored notices from earlier careers. Player names,
// titles, captions, outgoing messages and ledger descriptions stay verbatim.
export function oldReceipt(line){
  // A record title can occur earlier in a perk, before the real payment.
  // Match just the amount following a receipt sign or the battle result.
  return line.replace(/(^[+−-]| · [−+]|, \+| · won )(\d{1,9}) CR\b(?!.* · [−+]\$?\d)/,
    (_,prefix,n)=>prefix+dollars(Number(n)))
}

export function oldNotice(line){
  return line.replace(/(I left |Sent your bonus of |I’ve added )(\d{1,9}) CR(?= for your first upgrade| and shared your set| to a rain check)/,
    (_,prefix,n)=>prefix+dollars(Number(n)))
}
