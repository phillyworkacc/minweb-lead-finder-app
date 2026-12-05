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

// API FOR READING CHAT GROUP MESSAGES
// https://www.mypocketskill.com/api/chat/chat-messages-new/353187/

// API FOR SENDING NEW MESSAGE
// RESPONSE {"id":"1611991","date":"05 Dec 2026","timestamp":"11:40","seen":false,"replyMessage":null,"fromTeam":false,"modifiedDate":"2026-12-05T11:40:45.152826Z","profileName":"Philip O","profileImageId":57962,"senderId":"96441","username":"Philip O","content":"Hi Hayley,\n\nIt was nice speaking with you.\n\nHopefully, you can get hold of the domain provider so we can move to the new website.\n\nThen add me as an admin on the platforms (Webador and TutorBird).\n\nI will just add the widgets to the booking and Tutor Login.\n\nThanks for the booking 😊\n\nLooking forward to working together.","chatGroupId":355793,"chatGroupName":"Philip O, Hayley C","type":1,"getTypeDisplay":"Message","taskId":null,"taskBookingId":null,"attachment":null,"disableActions":false,"disableReactions":true,"flagged":false,"flaggedNormalLink":false,"supplyBookingRequestId":null,"readReceipts":[],"isAdultBooked":false,"temporaryId":"eb90e8df-fdd4-42a4-a7a2-7205d85786ab"}

// fetch("https://www.mypocketskill.com/api/chat/receive-chat-message-new", {
//   "headers": {
//     "accept": "application/json, text/plain, */*",
//     "accept-language": "en-GB,en-US;q=0.9,en;q=0.8",
//     "baggage": "sentry-environment=gcp-production,sentry-release=82ee6eab93d207fef08ec952f91e18e6a0058e02,sentry-public_key=988deac7c45a44b09a75531b46634c1a,sentry-trace_id=3cfaecc84eed481ea0705929a5e7876b",
//     "content-type": "application/json",
//     "priority": "u=1, i",
//     "sentry-trace": "3cfaecc84eed481ea0705929a5e7876b-9461f69392b82222",
//     "x-csrftoken": "Szn6uEnly2d2S1abftVCDgUtzAThsbNP",
//     "cookie": "_fbp=fb.1.1766058145746.566719344401370205; _tt_enable_cookie=1; _ttp=01KCRM9DZC0MZ0478F1KMFWPDC_.tt.1; __lxG__consent__v2=1%7C1766058146%7C1766058146159%7C0%7C1773834146160%7C0%7C0%7C0%7C1766058146159%7C0%7C17660581449469670%7C1%7C1%7C475B%7C1111111%7C1B2B3B4B5B6B%7C2%7C0%7C0%7C; _hjSessionUser_2526319=eyJpZCI6ImZiNGJjODliLTRmMjMtNThmMC1hNGZjLTllMzRjMWNiZTJhMyIsImNyZWF0ZWQiOjE3NjYwNTgxNDU4MDUsImV4aXN0aW5nIjp0cnVlfQ==; __stripe_mid=a19e0fa5-571c-433a-9f60-6f95e8cdae88f3db4a; _ga=GA1.1.1481663869.1766058145; sessionid=wdrbkgr76cueygkx5t4gaaywg11i6yyn; g_state={\"i_l\":0,\"i_ll\":1793043622241,\"i_b\":\"2iVe7cjBdXhQ0HvBmelrb9ZgOiHjYnH+ZlzL4ktV5tM\",\"i_e\":{\"enable_itp_optimization\":24},\"i_et\":1793043622241}; csrftoken=Szn6uEnly2d2S1abftVCDgUtzAThsbNP; _ga_XXXXXXXXXX=GS2.1.s1796077641$o3$g0$t1796077650$j60$l0$h0; _gcl_au=1.1.1671898471.1789570003.8722769.1793043634.1793043633; GAESA=CrQBMDBlOGE0MDhiZGFhOWVhZTkxMmQwNmRkMDkzYzY0MTAwNGI4MGY4OWVhNDFjOGUzYjg5NTk3YjJkNjU3NTQwYjk0MDg2Y2E4YjNiZjIwNmRmNWU3NjI0ZWE1ODUwMDY1OWRlODRjNGMzYjBkNDJmNWM3ZmMxZDA2MzU1NmE2NTQ4ODE0NjU4Y2NhM2Y5ODNhZjY5OTE4NGZiZDQzZWQxNDM2MzJlMjJmYThjNWY3ZjhiZjdlELj-ipKkNA; _clck=1oy90e%5E2%5Egbq%5E1%5E2178; _hjSession_2526319=eyJpZCI6IjNjYzA5YzgyLWU3YzEtNDZjMi04ZTk0LWY3MWYyNTUzNWZjZSIsImMiOjE3OTY0NjcwNTI4MTQsInMiOjAsInIiOjAsInNiIjowLCJzciI6MCwic2UiOjAsImZzIjowLCJzcCI6MH0=; __stripe_sid=43b56674-fa60-484e-bbe5-9e178fcb897fa06416; _uetsid=06cb1c10eabe11f1992553c876e52af3; _uetvid=a102c280dc0611f0b02a3b5c16d4dbd6; _clsk=49uxl5%5E1796470669883%5E7%5E1%5Ef.clarity.ms%2Fcollect; _ga_XZ6FC6LQYM=GS2.1.s1796470409$o773$g1$t1796470696$j27$l0$h0; ttcsid=1796470409802::A36275tUzP9aNwoqn0qn.752.1796470844120.0::1.259622.253452::434313.34.1403.1083::413488.28.0; ttcsid_C9C2B2BC77U5U5I05690=1796470409809::ziN8AzfwJuCyPnOPkI6P.716.1796470844120.1; ph_phc_Vp5rg1qwgdomvSGTGhC5DNc1KVul9LfdjYNYytAmc8C_posthog=%7B%22distinct_id%22%3A%22019b3144-bf9f-7630-88b3-71e317e03aa0%22%2C%22%24sesid%22%3A%5B1796470844148%2C%2201a245c7-cf96-73b4-8551-e806d2ad9e1c%22%2C1796467052438%5D%2C%22%24epp%22%3Atrue%2C%22%24initial_person_info%22%3A%7B%22r%22%3A%22https%3A%2F%2Fwww.mypocketskill.com%2F%22%2C%22u%22%3A%22https%3A%2F%2Fwww.mypocketskill.com%2Faccounts%2Flogin%22%7D%7D",
//     "Referer": "https://www.mypocketskill.com/inbox/355793"
//   },
//   "body": "{\"innerType\":\"chatMessage\",\"payload\":{\"temporaryId\":\"eb90e8df-fdd4-42a4-a7a2-7205d85786ab\",\"chatGroupId\":\"355793\",\"text\":\"Hi Hayley,\\n\\nIt was nice speaking with you.\\n\\nHopefully, you can get hold of the domain provider so we can move to the new website.\\n\\nThen add me as an admin on the platforms (Webador and TutorBird).\\n\\nI will just add the widgets to the booking and Tutor Login.\\n\\nThanks for the booking 😊\\n\\nLooking forward to working together.\",\"attachmentId\":null,\"replyToId\":null,\"chatVersion\":2,\"sending\":true}}",
//   "method": "POST"
// });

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