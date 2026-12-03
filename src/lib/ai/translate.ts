import { generateText } from "ai";
import { MODEL_ROUTES, routeCall, type ModelCallOptions } from "./provider";
import { buildTranslatePrompt } from "./translatePrompt";
import { reportModelCall } from "./usage";

/** Translate a short English string from a panel into the learner's language. */
export async function translateForLearner(
  text: string,
  targetLanguageLabel: string,
  options: ModelCallOptions = {},
): Promise<string> {
  const route = options.route ?? MODEL_ROUTES.translate;
  const startedAt = Date.now();
  try {
    const result = await generateText({
      ...routeCall(route),
      instructions: buildTranslatePrompt(targetLanguageLabel),
      prompt: text,
      maxOutputTokens: 600,
      maxRetries: 2,
    });
    reportModelCall({
      task: "translate",
      route,
      startedAt,
      usage: result.usage,
      providerMetadata: result.providerMetadata,
    });
    return result.text.trim();
  } catch (error) {
    reportModelCall({ task: "translate", route, startedAt, error });
    throw error;
  }
}
