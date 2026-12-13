import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Bookmark, ExternalLink, Clock, Video } from "lucide-react"
import { formatDate, formatDuration, getContestStatus } from "@/lib/utils"

const PLATFORM_COLORS = {
  LeetCode: "bg-yellow-500 hover:bg-yellow-600",
  Codeforces: "bg-red-500 hover:bg-red-600",
  CodeChef: "bg-green-500 hover:bg-green-600",
}

/**
 * One contest card, shared by the home, bookmarks and today's pages.
 * removeMode: show "Remove" instead of Save/Saved (bookmarks page).
 * showEnded: show "ended" for finished contests (today's page).
 */
function ContestCard({ contest, onToggleBookmark, removeMode = false, showEnded = false }) {
  const status = getContestStatus(contest)
  const bookmarked = removeMode || contest.bookmarked
  const showStatus = status.state !== "ended" || showEnded

  return (
    <Card className="overflow-hidden h-full">
      <CardContent className="p-6 h-full flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <h3 className="font-medium text-lg leading-snug line-clamp-2" title={contest.title}>
            {contest.title || "Untitled Contest"}
          </h3>
          <div className="flex flex-wrap gap-2 items-center">
            <Badge variant="outline" className={`${PLATFORM_COLORS[contest.platform] || "bg-blue-500"} text-white`}>
              {contest.platform}
            </Badge>
            {contest.duration > 0 && (
              <Badge variant="outline" className="bg-purple-500 hover:bg-purple-600 text-white">
                {formatDuration(contest.duration)}
              </Badge>
            )}
            {status.state === "live" && (
              <Badge variant="outline" className="bg-emerald-600 text-white gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                Live
              </Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-1 text-sm text-muted-foreground">
            <Clock className="mr-1 h-4 w-4" />
            <span>{formatDate(contest.start_time)}</span>
            {showStatus && <span>· {status.text}</span>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {contest.past && contest.solution_link && (
            <Button variant="outline" size="sm" asChild className="flex-1">
              <a href={contest.solution_link} target="_blank" rel="noopener noreferrer">
                <Video className="mr-2 h-4 w-4" />
                Solution
              </a>
            </Button>
          )}
          <Button variant="outline" size="sm" asChild className="flex-1">
            <a href={contest.url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="mr-2 h-4 w-4" />
              Visit
            </a>
          </Button>
          <Button
            variant={bookmarked ? "default" : "outline"}
            size="sm"
            onClick={() => onToggleBookmark(contest._id)}
            className="flex-1"
          >
            <Bookmark className={`mr-2 h-4 w-4 ${bookmarked ? "fill-current" : ""}`} />
            {removeMode ? "Remove" : bookmarked ? "Saved" : "Save"}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default ContestCard
