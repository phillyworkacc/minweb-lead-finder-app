import { checkMyPocketSkill, generateAiOutreachMessage, sendMyPocketSkillApplication } from "@/app/actions/mps";
import { wait } from "@/utils/wait";
import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
   try {
      const headers = req.headers;
      if (headers.get('Minweb-Auth') !== "xjsSJ3AK_NI1%JKA1240NBE$$") return Response.json({ success: false }, { status: 200 });

      console.log("validated headers");

      const result = await checkMyPocketSkill();

      if (!result.success) return Response.json({ success: false }, { status: 500 });

      const listingsFound = result.listingsFound;
      
      // for (const listing of listingsFound) {
      //    const res = await generateAiOutreachMessage(listing.name, listing.description);
      //    if (res.success) {
      //       await sendMyPocketSkillApplication(listing.listingId, listing.name, res.data.message);
      //       await wait(5);
      //    }
      // }

      return Response.json({ success: result.success }, { status: 200 });
   } catch (err) {
      console.error(err);
      return Response.json({ success: false }, { status: 500 });
   }
}