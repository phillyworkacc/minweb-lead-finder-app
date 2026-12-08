"use client"
import { useEffect, useState } from "react";
import { formatMilliseconds } from "@/utils/date";
import { generateAiOutreachMessage, sendMyPocketSkillApplication } from "@/app/actions/mps";
import { ArrowUpRightFromSquare, ChevronLeft, ChevronRight, MessageCircle, SendHorizontal } from "lucide-react";
import Link from "next/link";
import Spacing from "@/components/Spacing/Spacing";
import AwaitButton from "@/components/AwaitButton/AwaitButton";

type MPSListingsCardViewProps = {
   listings: MPSListing[];
   currentListingIndex: number;
}

export default function MPSListingsCardView ({ listings, currentListingIndex }: MPSListingsCardViewProps) {
   const [allMPSListings, setAllMPSListings] = useState<MPSListing[]>(listings);
   const [viewingIndex, setViewingIndex] = useState<number>(currentListingIndex);
   const [sentOutreach, setSentOutreach] = useState(allMPSListings[viewingIndex].sentOutreach);

   function gotoPreviousLead () {
      if (viewingIndex === 0) return;
      setViewingIndex(i => i-1);
   }
   
   function gotoNextLead () {
      if (viewingIndex === (allMPSListings.length-1)) return;
      setViewingIndex(i => i+1);
   }

   useEffect(() => {
      setSentOutreach(prev => allMPSListings[viewingIndex].sentOutreach);
   }, [viewingIndex])
   
   async function handleSendOutreachMessage (callback: Function) {
      const { name, description, listingId } = allMPSListings[viewingIndex];
      const res = await generateAiOutreachMessage(name, description);
      if (res.success) {
         const sent = await sendMyPocketSkillApplication(listingId, name, res.data.message);
         setSentOutreach(sent);
      }
      callback();
   }

   return (
      <div className="box full dfb column gap-10">
         <div className="box full dfb align-center gap-10 pd-1">
            <button 
               className="xs grey no-shadow pd-1 pdx-1" 
               onClick={gotoPreviousLead}
               disabled={(viewingIndex === 0)}
            ><ChevronLeft size={16} /></button>
            <button 
               className="xs grey no-shadow pd-1 pdx-1" 
               onClick={gotoNextLead}
               disabled={(viewingIndex === (allMPSListings.length-1))}
            ><ChevronRight size={16} /></button>
         </div>
         <div className="box full">
            <div className="text-xl full bold-700 pd-1 mt-1">{allMPSListings[viewingIndex].name}</div>
            <div className="text-xs full grey-5 pd-05 line-height-17" style={{ whiteSpace: "pre-wrap" }}>{allMPSListings[viewingIndex].description}</div>
            <div className="text-xs full grey-5 pd-05">{formatMilliseconds(new Date(allMPSListings[viewingIndex].createdAt).getTime(), false, true)}</div>
         </div>

         <div className="box full dfb wrap gap-5" style={{ maxWidth: "650px" }}>
            <Link 
               href={`https://www.mypocketskill.com/listings/${allMPSListings[viewingIndex].listingId}`}
               target="_blank"
               referrerPolicy="no-referrer"
            >
               <button className="xxs pd-15 full pdx-2 border-radius-20 whitespace-nowrap mw-500"><ArrowUpRightFromSquare size={17} /> View Listing</button>
            </Link>
         </div>

         <Spacing size={2} />
         {sentOutreach ? (<>
            <div className="box full dfb column gap-10">
               <div className="text-m bold-700 full">View Message in Inbox</div>
               <div className="text-xs grey-5 full mb-1">Click below to view message thread</div>
               <Link href={`https://www.mypocketskill.com/inbox/${allMPSListings[viewingIndex].chatGroup}`} target="_blank">
                  <button className="xs pd-15 pdx-2 border-radius-20"><MessageCircle size={17} /> Open Inbox</button>
               </Link>
            </div>
         </>) : (<>
            <div className="box full dfb column gap-10">
               <div className="text-m bold-700 full">{allMPSListings[viewingIndex].name} didn't receive an outreach message</div>
               <div className="text-xs grey-5 full mb-1">Click below to send {allMPSListings[viewingIndex].name} a message now before the lead becomes too cold</div>
               <AwaitButton 
                  className="xs pd-15 pdx-2 border-radius-20"
                  onClick={handleSendOutreachMessage}
               >
                  <SendHorizontal size={17} /> Send Message
               </AwaitButton>
            </div>
         </>)}
         <Spacing size={5} />
      </div>
   )
}
