export function isOffer(row){
 return !/\bne[\s_-]*koristi(?:ti?)?\b/i.test(row.title)
}

