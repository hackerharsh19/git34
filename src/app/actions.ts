'use server';

import { redirect } from 'next/navigation';
import { getOrgData, setOrgData } from '@/lib/store';
import { aiContextualDataRetrieval } from '@/ai/flows/ai-contextual-data-retrieval';
import { generateAiAnswer } from '@/ai/flows/ai-answer-formulation';

export async function loginAction(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  if (email === 'admin@gmail.com' && password === '1234') {
    return { success: true, role: 'admin' };
  } else if (email === 'user@gmail.com' && password === '1234') {
    return { success: true, role: 'user' };
  } else {
    return { success: false, message: 'Invalid credentials' };
  }
}

export async function uploadDataAction(data: string, type: 'json' | 'csv') {
  try {
    let parsedData: any[] = [];

    if (type === 'json') {
      parsedData = JSON.parse(data);
    } else if (type === 'csv') {
      // Simple CSV parser for demo purposes
      const lines = data.split('\n');
      const headers = lines[0].split(',').map(h => h.trim());
      parsedData = lines.slice(1).filter(line => line.trim() !== '').map(line => {
        const values = line.split(',');
        const obj: any = {};
        headers.forEach((header, index) => {
          obj[header] = values[index]?.trim();
        });
        return obj;
      });
    }

    if (!Array.isArray(parsedData)) {
      throw new Error('Data must be an array of objects');
    }

    setOrgData(parsedData);
    return { success: true, count: parsedData.length };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

export async function askQuestionAction(query: string) {
  try {
    const organizationalData = getOrgData();
    if (organizationalData.length === 0) {
      return { 
        success: true, 
        answer: "I don't have any organizational data yet. Please ask the admin to upload some files first." 
      };
    }

    // 1. Retrieve contextual data
    const retrievalResult = await aiContextualDataRetrieval({
      query,
      organizationalData: JSON.stringify(organizationalData)
    });

    if (retrievalResult.relevantData.length === 0) {
      return { 
        success: true, 
        answer: "I couldn't find any information in the organizational records that matches your query." 
      };
    }

    // 2. Formulate answer
    const answerResult = await generateAiAnswer({
      userQuery: query,
      extractedData: JSON.stringify(retrievalResult.relevantData)
    });

    return { success: true, answer: answerResult.answer };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}
