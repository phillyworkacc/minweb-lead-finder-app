"use server"
import { mpsCookies } from "@/cookies/cookies";
import { sendNotificationToAll } from "./notifications";
import { pluralSuffixer } from "@/lib/str";
import { db } from "@/db";
import { mpsListingsTable } from "@/db/schemas";
import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { generateUsingAi } from "./ai";
import { ResponseFormats } from "@/prompts/responseFormats";
import { buildOutreachPrompt } from "@/prompts/prompt";

export async function checkMyPocketSkill () {
   try {
      const myPocketSkillListingsUrl = "https://www.mypocketskill.com/api/listings/quick-search-2/?offering=0&requesting=1&volunteering=0&remote=1&levels=1,2,3,4,5,6,7&ages=all&task_types=&listing_ids=&search_from_profile=0&distance=100&price_min=NaN&price_max=NaN&offset=0&sorted_by=MostRecent&term=&tags_term=&created_at=1";

      const apiCookie = mpsCookies();
   
      const response = await fetch(myPocketSkillListingsUrl, {
         method: "GET",
         headers: {
            "Accept": "application/json, text/plain, */*",
            "Accept-Encoding": "gzip, deflate, br, zstd",
            "Accept-Language": "en-GB,en-US;q=0.9,en;q=0.8",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.0.0 Safari/537.36",
            "Cookie": apiCookie // paste your full cookie string here
         }
      });
   
      const data = await response.json();
      const listings = data.results.listings;
      
      const filteredListings = listings.filter((listing: any) => {
         const keyWords = ["social media", "content", "digital", "instagram", "tiktok", "facebook", "website", "app", "web", "design", "logo", "social", "graphic", "thumbnails", "editing"];
         let exists = false;
         for (const keyword of keyWords) {
            if (listing.description.toLowerCase().includes(keyword)) {
               exists = true;
               break;
            }
         }
         return (exists && listing.remote == true)
      })
   
      const finalFilteredListings = filteredListings.map((listing: any) => ({
         listingId: listing.id,
         name: listing.profile.name,
         description: listing.description,
         createdAt: listing.createdDate
      }));
      const listingsToAdd: number[] = [];

      const existingListingsDb = await db
         .select().from(mpsListingsTable)
         .where(inArray(mpsListingsTable.listingId, [ ...finalFilteredListings.map((fl: any) => (fl.listingId)) ]));
      const existingListingIds = existingListingsDb.map(l => l.listingId);

      for (const listing of finalFilteredListings) {
         if (!existingListingIds.includes(listing.listingId)) listingsToAdd.push(listing.listingId);
      }

      const finalListings = finalFilteredListings.filter((l: any) => listingsToAdd.includes(l.listingId));
      
      console.log(`New Listings Found: ${finalListings.length}`);

      if (finalListings.length > 0) {
         const inserted = await db.insert(mpsListingsTable).values(finalListings);
         await sendNotificationToAll(
            `MPS Clients`,
            `Found ${listingsToAdd.length} new ${pluralSuffixer('lead',listingsToAdd.length,'s')} on MPS`,
            '/mps'
         );

         revalidatePath("/mps")

         return {
            success: (inserted.rowCount > 0),
            listingsFound: finalListings,
            found: listingsToAdd.length
         };
      } else {
         return {
            success: true,
            listingsFound: [],
            found: 0
         };
      }
   } catch (err) {
      console.error(err);
      return {
         success: false,
         found: null
      };
   }
}

export async function generateAiOutreachMessage (listingAuthor: string, listingDescription: string) {
   try {
      const data = await generateUsingAi({
         prompt: buildOutreachPrompt(listingAuthor, listingDescription),
         responseFormat: ResponseFormats.mpsOutreachMessages,
      })
      if (data.success == false) {
         return {
            success: false,
            error: data.error,
            data: undefined
         }
      }

      return {
         success: data.success,
         error: undefined,
         data: data.data
      }
   } catch (err) {
      console.error(err);
      return {
         success: false,
         error: "An unexpected error occurred",
         data: undefined
      }
   }
}

export async function sendMyPocketSkillApplication(listingId: number, listingAuthor: string, message: string) {
   try {
      if (!message.trim()) throw new Error("Enter a message before sending a listing request.");
   
      const origin = "https://www.mypocketskill.com";
      const cookie = mpsCookies();
      const csrfToken = cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/)?.[1];

      const cookieNames = cookie
         .split(";")
         .map(part => part.trim().split("=")[0])
         .filter(Boolean);
   
      if (!csrfToken) throw new Error("Missing csrftoken in the MyPocketSkill cookies.");
   
      const response = await fetch(`${origin}/api/tasks/request-task/`, {
         method: "POST",
         headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Cookie: cookie,
            "X-CSRFToken": csrfToken,
            Origin: origin,
         },
         body: JSON.stringify({ message, listingId }),
      });
   
      if (!response.ok) {
         const details = await response.text();
         throw new Error(`MyPocketSkill request failed (${response.status}): ${details}`);
      }

      const chatData = await response.json();
      const chatGroup = `${chatData.chatGroup}`;
      console.log("Chat Inbox Id", chatGroup);

      await db.update(mpsListingsTable)
         .set({ sentOutreach: true, chatGroup })
         .where(eq(mpsListingsTable.listingId, listingId));

      try {
         await sendNotificationToAll(
            `MPS Outreach`,
            `Sent outreach message to ${listingAuthor}`,
            '/mps'
         )
      } catch (err) {
         console.error(err);
      }
   
      return true;
   } catch (err) {
      console.error(err);
      return false;
   }
}