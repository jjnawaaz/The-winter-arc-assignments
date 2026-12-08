// Phase 2 — Verify AI Setup (bun run src/testAI.ts)
//
// TODO:
// 1. Import OpenRouter from "@openrouter/sdk"
// 2. Create a client: new OpenRouter({ apiKey: process.env.API_KEY })
// 3. Send a request using client.responses.send({ responsesRequest: { model, input } })
// 4. Print the response to the console
import "dotenv/config";
import { OpenRouter } from "@openrouter/sdk";

async function main() {
  const API_KEY: string | null = process.env.API_KEY || null;
  if (!API_KEY) {
    console.log("Enviroment Variables not configured properly");
    return;
  }
  try {
    // make a new OpenRouter object
    const client = new OpenRouter({
      apiKey: process.env.API_KEY,
    });
    const response = await client.chat.send({
      chatRequest: {
        model: "nvidia/nemotron-3-ultra-550b-a55b:free",
        messages: [
          { role: "system", content: "You are helpful assistant" },
          { role: "user", content: "Explain what is AI briefly" },
        ],
      },
    });
    console.log(response.choices[0].message);
  } catch (e) {
    console.log(e);
  }
}

main().catch(console.error);
