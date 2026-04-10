'use server';

import { redirect } from 'next/navigation';
import { aiContextualDataRetrieval } from '@/ai/flows/ai-contextual-data-retrieval';
import { generateAiAnswer } from '@/ai/flows/ai-answer-formulation';
import * as XLSX from 'xlsx';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  deleteDoc,
  doc,
  writeBatch,
  serverTimestamp 
} from 'firebase/firestore';
import { initializeFirebase } from '@/firebase';

/**
 * Handles user login logic (Mock for prototype, usually integrates with Firebase Auth)
 */
export async function loginAction(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  if (email === 'admin@gmail.com' && password === 'password123') {
    return { success: true, role: 'admin' };
  } else if (email === 'user@gmail.com' && password === 'password123') {
    return { success: true, role: 'user' };
  } else {
    return { success: false, message: 'Invalid credentials' };
  }
}

/**
 * Uploads data to Firestore, replacing existing records.
 */
export async function uploadDataAction(data: string, type: 'json' | 'csv' | 'xlsx') {
  try {
    const { firestore } = initializeFirebase();
    let parsedData: any[] = [];

    // 1. Parse File Content
    if (type === 'json') {
      parsedData = JSON.parse(data);
    } else if (type === 'csv') {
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
    } else if (type === 'xlsx') {
      const buffer = Buffer.from(data, 'base64');
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      parsedData = XLSX.utils.sheet_to_json(worksheet);
    }

    if (!Array.isArray(parsedData)) {
      throw new Error('Data must be an array of objects');
    }

    // 2. Clear existing records (Prototype behavior: Replace all data on new upload)
    const recordsCol = collection(firestore, 'uploadedDataRecords');
    const existingDocs = await getDocs(recordsCol);
    const deleteBatch = writeBatch(firestore);
    existingDocs.forEach((d) => deleteBatch.delete(d.ref));
    await deleteBatch.commit();

    // 3. Store new records in Firestore
    const uploadBatch = writeBatch(firestore);
    parsedData.forEach((record) => {
      const newDocRef = doc(recordsCol);
      uploadBatch.set(newDocRef, {
        id: newDocRef.id,
        contentJson: JSON.stringify(record),
        uploadedAt: new Date().toISOString(),
        uploadedById: 'admin-system', // Placeholder for authenticated admin ID
      });
    });
    
    await uploadBatch.commit();
    return { success: true, count: parsedData.length };
  } catch (error: any) {
    console.error('Upload Error:', error);
    return { success: false, message: error.message };
  }
}

/**
 * Queries Firestore data using AI to answer user questions.
 */
export async function askQuestionAction(queryStr: string) {
  try {
    const { firestore } = initializeFirebase();
    
    // 1. Fetch all records from Firestore
    const recordsCol = collection(firestore, 'uploadedDataRecords');
    const snapshot = await getDocs(recordsCol);
    const organizationalData = snapshot.docs.map(doc => JSON.parse(doc.data().contentJson));

    if (organizationalData.length === 0) {
      return { 
        success: true, 
        answer: "I don't have any organizational data indexed in my persistent database yet. Please ask an administrator to upload records." 
      };
    }

    // 2. AI Semantic Retrieval
    const retrievalResult = await aiContextualDataRetrieval({
      query: queryStr,
      organizationalData: JSON.stringify(organizationalData)
    });

    if (retrievalResult.relevantData.length === 0) {
      return { 
        success: true, 
        answer: "I searched the organizational knowledge base but couldn't find any information relevant to that specific request." 
      };
    }

    // 3. AI Answer Synthesis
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
