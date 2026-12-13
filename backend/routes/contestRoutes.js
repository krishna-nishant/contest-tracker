const express = require("express");
const mongoose = require("mongoose");
const Contest = require("../models/Contest");
const fetchContests = require("../utils/fetchContests");
const storeContests = require("../utils/storeContests");
const contestCache = require("../utils/contestCache");
const { isPast, pastExpr } = require("../utils/contestTime");

const router = express.Router();

const dbReady = () => mongoose.connection.readyState === 1;

// Only YouTube links are accepted as solutions
const YOUTUBE_HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"];
const isYouTubeUrl = (link) => {
    try {
        const url = new URL(link);
        return url.protocol === "https:" && YOUTUBE_HOSTS.includes(url.hostname);
    } catch {
        return false;
    }
};

// /fetch hits three external APIs, so limit how often it can be triggered
const FETCH_COOLDOWN_MS = 10 * 60 * 1000;
let lastManualFetch = 0;

// Serve from the in-memory cache when MongoDB is down, fetching once if it is empty
const cachedContests = async () => {
    if (contestCache.isEmpty()) await contestCache.refresh();
    return contestCache;
};

// ✅ Fetch & Store Contests in MongoDB
router.get("/fetch", async (req, res) => {
    if (process.env.NODE_ENV !== "test" && Date.now() - lastManualFetch < FETCH_COOLDOWN_MS) {
        return res.status(429).json({ error: "Contests were refreshed recently, try again in a few minutes" });
    }
    lastManualFetch = Date.now();
    try {
        const contests = await fetchContests();
        contestCache.set(contests);
        if (!dbReady()) {
            return res.json({ message: `Fetched ${contests.length} contests (database unavailable, served from memory)` });
        }
        await storeContests(contests);
        res.json({ message: "Contests fetched and stored successfully!" });
    } catch (error) {
        console.error("❌ Error storing contests:", error.message);
        res.status(500).json({ error: "Failed to fetch and store contests" });
    }
});

// ✅ Get Contests with Filtering
router.get("/", async (req, res) => {
    try {
        const { platform, past } = req.query;
        const filter = {};
        if (platform) filter.platform = platform;
        if (past === "true") filter.$expr = pastExpr();
        if (past === "false") filter.$expr = { $not: [pastExpr()] };

        if (!dbReady()) {
            const cache = await cachedContests();
            return res.json(cache.query({ platform, past }));
        }

        const sortOrder = past === "true" ? -1 : 1; // 🔹 Descending for past, Ascending for upcoming

        const now = Date.now();
        const contests = await Contest.find(filter).sort({ start_time: sortOrder }).lean();
        res.json(contests.map((c) => ({ ...c, past: isPast(c, now) })));
    } catch (error) {
        console.error("❌ Error fetching contests:", error.message);
        res.status(500).json({ error: "Failed to retrieve contests" });
    }
});

router.get("/today", async (req, res) => {
    try {
        // Get current date in user's local timezone
        const now = new Date();
        
        // Create start and end times for the current day with a wider range
        // to ensure we capture contests on the same day
        const todayStart = new Date(now);
        todayStart.setHours(0, 0, 0, 0);
        
        const todayEnd = new Date(now);
        todayEnd.setHours(23, 59, 59, 999);
        
        if (!dbReady()) {
            const cache = await cachedContests();
            return res.json(cache.between(todayStart, todayEnd));
        }

        console.log(`Looking for contests between ${todayStart.toISOString()} and ${todayEnd.toISOString()}`);
        console.log(`Current server time: ${now.toISOString()}`);

        const todaysContests = await Contest.find({
            start_time: { $gte: todayStart, $lte: todayEnd }
        }).sort({ start_time: 1 });

        // Log each contest we found for debugging
        console.log(`Found ${todaysContests.length} contests for today (${now.toDateString()})`);
        if (todaysContests.length > 0) {
            todaysContests.forEach(contest => {
                console.log(`- ${contest.title} (${contest.platform}) at ${new Date(contest.start_time).toISOString()}`);
            });
        }
        
        // If we didn't find any contests today, try finding contests in a wider range
        if (todaysContests.length === 0) {
            // Get all contests
            const allContests = await Contest.find({});
            console.log(`Total contests in database: ${allContests.length}`);
            
            // Find the closest upcoming contest
            const upcoming = await Contest.find({
                start_time: { $gte: now }
            }).sort({ start_time: 1 }).limit(1);
            
            if (upcoming.length > 0) {
                console.log(`Next upcoming contest: ${upcoming[0].title} on ${new Date(upcoming[0].start_time).toISOString()}`);
            }
        }
        
        res.json(todaysContests);
    } catch (error) {
        console.error("❌ Error fetching today's contests:", error.message);
        res.status(500).json({ error: "Failed to retrieve today's contests" });
    }
});

// ✅ Add Solution Link
router.post("/solution/:id", async (req, res) => {
    try {
        if (!dbReady()) {
            return res.status(503).json({ error: "Database unavailable, try again later" });
        }
        const { solution_link } = req.body;
        if (typeof solution_link !== "string" || !isYouTubeUrl(solution_link)) {
            return res.status(400).json({ error: "Invalid YouTube link" });
        }
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ error: "Contest not found" });
        }

        // Don't let anyone overwrite an existing solution link
        const contest = await Contest.findOneAndUpdate(
            { _id: req.params.id, $or: [{ solution_link: { $exists: false } }, { solution_link: null }, { solution_link: "" }] },
            { solution_link },
            { new: true }
        );
        if (!contest) {
            const exists = await Contest.exists({ _id: req.params.id });
            return exists
                ? res.status(409).json({ error: "This contest already has a solution link" })
                : res.status(404).json({ error: "Contest not found" });
        }

        res.json({ message: "Solution link updated", solution_link });
    } catch (error) {
        console.error("❌ Error updating solution link:", error.message);
        res.status(500).json({ error: "Failed to update solution link" });
    }
});

module.exports = router;
