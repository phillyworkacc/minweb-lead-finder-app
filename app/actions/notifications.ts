"use server"
import { db } from "@/db";
import { pushNotificationsTable } from "@/db/schemas";
import { eq } from "drizzle-orm";
import currentUser from "@/utils/user";
import webpush from "@/utils/webpush";

export async function sendNotificationToAll (title: string, body: string, url: string) {
   try {
      const userSubscriptions = await db.select().from(pushNotificationsTable)

      for (const userSubscription of userSubscriptions) {
         try {
            await webpush.sendNotification(
               userSubscription.subscription as any,
               JSON.stringify({ title, body: body, url })
            );
         } catch (err) {
            await db.delete(pushNotificationsTable).where(eq(pushNotificationsTable.id, userSubscription.id))
            console.error("[Push] Delivery failed", {
               title, body, url,
               userSubscription,
               message: err instanceof Error ? err.message : String(err),
            });
         }
      }
   } catch (err) {
      console.error(err);
   }
}

export async function getSubscriptionsForClient (clientId: string) {
   try {
      const userPushNotificationsSubscriptions = await db.select()
         .from(pushNotificationsTable)
         .where(eq(pushNotificationsTable.clientId, clientId));
      
      return userPushNotificationsSubscriptions;
   } catch (err) {
      return [];
   }
}

export async function notifyClientAboutLeads (notificationInfo: any) {
   try {
      const { clientId } = currentUser();
      const userSubscriptions: any[] = await getSubscriptionsForClient(clientId);
   
      for (const userSubscription of userSubscriptions) {
         
         await webpush.sendNotification(
            userSubscription.subscription as any,
            JSON.stringify({
               title: `${notificationInfo.title}`,
               body: `
                  ✅ ${notificationInfo.data.validatedLeads} Leads Validated \n⭐ ${notificationInfo.data.priorityLeads} Priority Leads \n🌐 ${notificationInfo.data.websitesAudited} Websites Audited \n📧 ${notificationInfo.data.emailsFound} Emails Found \n\nTap to review your best opportunities.
               `.trim(),
               url: `/auto-lead-list/${notificationInfo.leadListId}`,
            })
         );
      }
      return true;
   } catch (err) {
      return false;
   }
}

export async function notifyClientAboutError (notificationInfo: any) {
   try {
      const { clientId } = currentUser();
      const userSubscriptions: any[] = await getSubscriptionsForClient(clientId);
   
      for (const userSubscription of userSubscriptions) {
         await webpush.sendNotification(
            userSubscription.subscription as any,
            JSON.stringify({
               title: `Error Occurred`,
               body: `${notificationInfo.errorMessage}`.trim(),
               url: `/auto-lead-lists`,
            })
         );
      }
      return true;
   } catch (err) {
      return false;
   }
}