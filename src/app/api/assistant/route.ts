import { createAssistantHandler } from "@/lib/assistantServer";

export const dynamic = "force-dynamic";

const handleAssistant = createAssistantHandler();

export async function POST(request: Request) {
  return handleAssistant(request, {
    url: process.env.AI_ASSISTANT_API_URL,
    token: process.env.AI_ASSISTANT_TOKEN,
    siteUrl: process.env.SITE_URL,
    development: process.env.NODE_ENV === "development",
  });
}
