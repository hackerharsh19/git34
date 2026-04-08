'use server';
/**
 * @fileOverview This file implements a Genkit flow for intelligently extracting
 * semantically relevant data from a given organizational dataset based on a user's query.
 *
 * - aiContextualDataRetrieval - A function that leverages AI to extract relevant data.
 * - AiContextualDataRetrievalInput - The input type for the aiContextualDataRetrieval function.
 * - AiContextualDataRetrievalOutput - The return type for the aiContextualDataRetrieval function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// Define the input schema for the flow.
const AiContextualDataRetrievalInputSchema = z.object({
  query: z.string().describe('The user\'s natural language query.'),
  organizationalData: z.string().describe('The organizational data as a JSON string. This data will be an array of objects where each object represents a record.'),
});
export type AiContextualDataRetrievalInput = z.infer<typeof AiContextualDataRetrievalInputSchema>;

// Define the output schema for the flow.
const AiContextualDataRetrievalOutputSchema = z.object({
  relevantData: z.array(z.any()).describe('An array of JSON objects representing the semantically relevant data extracted from the organizational data.'),
});
export type AiContextualDataRetrievalOutput = z.infer<typeof AiContextualDataRetrievalOutputSchema>;

// Define the prompt for the AI model.
const extractRelevantDataPrompt = ai.definePrompt({
  name: 'extractRelevantDataPrompt',
  input: { schema: AiContextualDataRetrievalInputSchema },
  output: { schema: AiContextualDataRetrievalOutputSchema },
  prompt: `You are a highly intelligent data extraction system. Your task is to identify and extract only the semantically most relevant pieces of information from the provided 'organizationalData' that can help answer the 'userQuery'.
The 'organizationalData' is an array of JSON objects. Analyze each object and determine its relevance to the 'userQuery'.
Return a JSON object with a single key 'relevantData'. The value of 'relevantData' should be a JSON array containing only the relevant objects. If no data is relevant, return '{"relevantData": []}'.

Organizational Data:
{{{organizationalData}}}

User Query:
{{{query}}}

Extracted Relevant Data:`
});

// Define the Genkit flow.
const aiContextualDataRetrievalFlow = ai.defineFlow(
  {
    name: 'aiContextualDataRetrievalFlow',
    inputSchema: AiContextualDataRetrievalInputSchema,
    outputSchema: AiContextualDataRetrievalOutputSchema,
  },
  async (input) => {
    // Call the prompt with the input data.
    const { output } = await extractRelevantDataPrompt(input);
    // Ensure output is not null and return it.
    if (!output) {
      throw new Error('AI failed to extract relevant data.');
    }
    return output;
  }
);

// Exported wrapper function to call the Genkit flow.
export async function aiContextualDataRetrieval(
  input: AiContextualDataRetrievalInput
): Promise<AiContextualDataRetrievalOutput> {
  return aiContextualDataRetrievalFlow(input);
}
