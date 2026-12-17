// A "sample" listing is a demo property (the ten starter rows p1-p12, or any property the admin marks as sample).
// A sample is never shown as "Admin-verified" and is tagged "Sample listing". Real listings carry sample:false (or no flag).
const SEED_ID = /^p([1-9]|1[0-2])$/;
export const isSample = (p) => !!p && (p.sample === true || (p.sample === undefined && SEED_ID.test(String(p.id))));
// What visitors see: same property, but the verified flag only survives on a real listing.
export const publicProp = (p) => (p && isSample(p) && p.verified ? Object.assign({}, p, { verified: false, sample: true }) : p && isSample(p) && p.sample !== true ? Object.assign({}, p, { sample: true }) : p);
