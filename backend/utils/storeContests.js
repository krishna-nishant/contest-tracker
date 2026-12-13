const axios = require("axios");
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
    await cleanupContests(new Set(unique.map((c) => c.url)));
};


/**
 * Clean up records stored before contests were keyed by URL:
 * - remove duplicate documents for the same URL anywhere in the collection
 * - rename old Codeforces rounds still stored with their pre-announcement
 *   placeholder title, e.g. "Codeforces Round (Div. 2)"
 */
const cleanupContests = async (justStoredUrls) => {
    try {
        const groups = await Contest.aggregate([
            { $group: { _id: "$url", docs: { $push: { _id: "$_id", title: "$title", solution_link: "$solution_link" } }, n: { $sum: 1 } } },
            { $match: { n: { $gt: 1 } } },
        ]);
        const extraIds = [];
        for (const { docs } of groups) {
            // Prefer the copy with a solution link, then the most descriptive title
            docs.sort((a, b) => (b.solution_link ? 1 : 0) - (a.solution_link ? 1 : 0) || (b.title || "").length - (a.title || "").length);
            extraIds.push(...docs.slice(1).map((d) => d._id));
        }
        if (extraIds.length) {
            await Contest.deleteMany({ _id: { $in: extraIds } });
            console.log(`🧹 Removed ${extraIds.length} duplicate contests`);
        }

        // CodeChef durations used to be stored in hours (minutes / 60) by mistake.
        // Real CodeChef contests run at least an hour, so values <= 50 are hours.
        const fixed = await Contest.updateMany(
            { platform: "CodeChef", duration: { $gt: 0, $lte: 50 }, url: { $nin: [...justStoredUrls] } },
            [{ $set: { duration: { $multiply: ["$duration", 60] } } }]
        );
        if (fixed.modifiedCount) console.log(`🧹 Converted ${fixed.modifiedCount} CodeChef durations from hours to minutes`);

        const stale = await Contest.find({ platform: "Codeforces", title: /^Codeforces Round \(/ }).lean();
        const toRename = stale.filter((c) => !justStoredUrls.has(c.url));
        if (toRename.length === 0) return;
        const { data } = await axios.get("https://codeforces.com/api/contest.list");
        const names = new Map(data.result.map((c) => [`https://codeforces.com/contest/${c.id}`, c.name]));
        const renames = toRename
            .filter((c) => names.has(c.url) && names.get(c.url) !== c.title)
            .map((c) => ({ updateOne: { filter: { _id: c._id }, update: { $set: { title: names.get(c.url) } } } }));
        if (renames.length) {
            await Contest.bulkWrite(renames);
            console.log(`🧹 Renamed ${renames.length} Codeforces rounds with placeholder titles`);
        }
    } catch (error) {
        console.error("⚠️ Contest cleanup failed:", error.message);
    }
};

module.exports = storeContests;
