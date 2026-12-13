"use client"

import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import { fetchBookmarkedContests, toggleBookmark } from "../services/api"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Bookmark } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import ContestCard from "./ContestCard"

function BookmarkedContests() {
  const [contests, setContests] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadBookmarkedContests()
  }, [])

  const loadBookmarkedContests = async () => {
    setLoading(true)
    try {
      const data = await fetchBookmarkedContests()
      setContests(data)
    } catch (error) {
      console.error("Failed to load bookmarked contests:", error)
      toast.error("Failed to load bookmarks", {
        description: "Please try again later",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleToggleBookmark = async (id) => {
    try {
      await toggleBookmark(id)
      setContests((prev) => prev.filter((contest) => contest._id !== id))
      toast.success("Bookmark removed", {
        description: "Contest removed from bookmarks",
      })
    } catch (error) {
      console.error("Failed to toggle bookmark:", error)
      toast.error("Failed to remove bookmark", {
        description: "Please try again later",
      })
    }
  }



  return (
    <div className="space-y-6">
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="overflow-hidden">
              <CardContent className="p-0">
                <div className="p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-[250px]" />
                    <Skeleton className="h-4 w-[180px]" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-9 w-[100px]" />
                    <Skeleton className="h-9 w-[100px]" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : contests.length === 0 ? (
        <div className="text-center py-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
            <Bookmark className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium">No bookmarked contests</h3>
          <p className="text-muted-foreground mt-2">Save contests from the home page to see them here</p>
          <Button className="mt-4" asChild>
            <Link to="/">Browse Contests</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contests.map((contest) => (
            <ContestCard key={contest._id} contest={contest} onToggleBookmark={handleToggleBookmark} removeMode />
          ))}
        </div>
      )}
    </div>
  )
}

export default BookmarkedContests

