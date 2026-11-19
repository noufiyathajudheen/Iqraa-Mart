"use client"

import {
  Card,
  CardContent,
  CardTitle,
  CardDescription,
} from "~/components/ui/card"
import { Button } from "~/components/ui/button"
import { Heart } from "lucide-react"
import { cn } from "~/lib/utils"
import { useState } from "react"

export function ProductCardTwo() {
  const [isFavorited, setIsFavorited] = useState(false)

  const productData = {
    name: "Handmade Leather Purple Bag",
    category: "wearable",
    bio: "Turning insights into the impact with creative content.",
    followers: "2.5K",
    following: "522",
    profileImage:
      "https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&q=80&w=1742",
    isVerified: true,
    isFollowing: false,
    price: 180.0,
  }

  return (
    <Card
      className={cn(
        "not-prose mx-auto w-full max-w-[320px] overflow-hidden rounded-3xl border-0 p-0"
      )}
    >
      <CardContent className="overflow-hidden p-0">
        {/* Profile Image */}
        <div className="relative aspect-[3/2] h-full overflow-hidden">
          <img
            src={productData.profileImage}
            alt={productData.name}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Profile Info */}
        <div className="relative z-10 -mt-12 rounded-t-3xl bg-card p-6">
          {/* Name and Verification */}
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <CardTitle>{productData.name}</CardTitle>
              <CardDescription>{productData.category}</CardDescription>
            </div>

            <p className="text-2xl font-bold">${productData.price}</p>
          </div>

          {/* Follow Button */}
          <div className="flex items-center justify-between gap-2">
            <Button className="flex-1">Buy Now</Button>
            <Button
              size="icon"
              variant="outline"
              onClick={() => setIsFavorited(!isFavorited)}
            >
              <Heart
                className={cn(
                  "h-6 w-6 transition-colors",
                  isFavorited
                    ? "fill-red-500 text-red-500"
                    : "text-muted-foreground hover:text-red-500"
                )}
              />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
