const Contest = require("../models/Contest");

/**
 * Upsert contests keyed by URL (stable per contest), not title.
 * Platforms rename contests after announcing them (e.g. Codeforces
 * "Codeforces Round (Div. 2)" -> "Codeforces Round 1136 (Div. 2)"), which
 * used to leave stale duplicates. Duplicates for the same URL are removed,
 * keeping the copy that already has a solution link.
 */
const storeContests = async (contests) => {
    const unique = [...new Map(contests.map((c) => [c.url, c])).values()];
    if (unique.length === 0) return;

    const existing = await Contest.find({ url: { $in: unique.map((c) => c.url) } }).lean();
    const byUrl = {};
    for (const doc of existing) (byUrl[doc.url] = byUrl[doc.url] || []).push(doc);

    const ops = [];
    const duplicateIds = [];
    for (const contest of unique) {
        const docs = byUrl[contest.url] || [];
        if (docs.length === 0) {
            ops.push({ insertOne: { document: contest } });
            continue;
        }
        const keep = docs.find((d) => d.solution_link) || docs[0];
        ops.push({ updateOne: { filter: { _id: keep._id }, update: { $set: contest } } });
        docs.filter((d) => d !== keep).forEach((d) => duplicateIds.push(d._id));
    }
    if (duplicateIds.length) ops.push({ deleteMany: { filter: { _id: { $in: duplicateIds } } } });

    await Contest.bulkWrite(ops, { ordered: false });
};

module.exports = storeContests;
