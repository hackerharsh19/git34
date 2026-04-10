'use server';

import { aiContextualDataRetrieval } from '@/ai/flows/ai-contextual-data-retrieval';
import { generateAiAnswer } from '@/ai/flows/ai-answer-formulation';

/**
 * Queries organizational data using AI to answer user questions.
 * This function now expects the data to be passed in from the client to ensure 
 * that the Firestore fetching happens within the user's authenticated client context.
 */
export async function askQuestionAction(queryStr: string, organizationalData: any[]) {
  try {
    if (organizationalData.length === 0) {
      return { 
        success: true, 
        answer: "I don't have any organizational data indexed in the database yet. Please ask an administrator to upload records." 
      };
    }

    // 1. AI Semantic Retrieval
    // We use Genkit to filter the provided organizational data for relevance to the user's query.
    const retrievalResult = await aiContextualDataRetrieval({
      query: queryStr,
      organizationalData: JSON.stringify(organizationalData)
    });

    if (retrievalResult.relevantData.length === 0) {
      return { 
        success: true, 
        answer: "I searched the knowledge base but couldn't find any information relevant to that request." 
      };
    }

    // 2. AI Answer Synthesis
    // We take the relevant data points and formulate a professional natural language response.
    const answerResult = await generateAiAnswer({
      userQuery: queryStr,
      extractedData: JSON.stringify(retrievalResult.relevantData)
    });

    return { success: true, answer: answerResult.answer };
  } catch (error: any) {
    console.error('Question Error:', error);
    return { success: false, message: error.message };
  }
}
