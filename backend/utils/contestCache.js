const crypto = require("crypto");
const fetchContests = require("./fetchContests");
const { isPast } = require("./contestTime");

// In-memory copy of the latest contests fetched from the platforms.
// Used to keep the API serving contests when MongoDB is unreachable.
let contests = [];
let lastUpdated = null;

// Stable id per contest so bookmarks keep working while serving from the cache
const makeId = (contest) =>
    crypto.createHash("md5").update(`${contest.platform}|${contest.title}`).digest("hex").slice(0, 24);

const set = (list) => {
    if (!Array.isArray(list) || list.length === 0) return;
    contests = list.map((c) => ({ ...c, _id: makeId(c) }));
    lastUpdated = new Date();
};

const refresh = async () => {
    const list = await fetchContests();
    set(list);
    return list;
};

const isEmpty = () => contests.length === 0;

// Mirrors the filtering and sorting of GET /api/contests
const query = ({ platform, past } = {}) => {
    const now = Date.now();
    let result = contests.map((c) => ({ ...c, past: isPast(c, now) }));
    if (platform) result = result.filter((c) => c.platform === platform);
    if (past !== undefined) result = result.filter((c) => c.past === (past === "true"));
    const order = past === "true" ? -1 : 1;
    return result.sort((a, b) => order * (new Date(a.start_time) - new Date(b.start_time)));
};

const between = (start, end) =>
    query().filter((c) => {
        const t = new Date(c.start_time);
        return t >= start && t <= end;
    });

module.exports = { set, refresh, isEmpty, query, between, lastUpdated: () => lastUpdated };
