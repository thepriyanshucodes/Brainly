import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export const randomHash = (len : number) : string =>{
    const input = "qwertyuiopasdfghjklzxcvbnm1234567890"
    const inputlen = input.length
    let ans= ""
    for (let i = 0; i < len; i++) {
        ans = ans +  input[Math.floor(Math.random() * inputlen )]
    
    }
    return ans
    
}

export async function getEmbedding(text: string): Promise<string> {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-embedding-001" });

        const result = await model.embedContent({
            content: { role: "user", parts: [{ text }] },
            outputDimensionality: 768, 
        }as any);

        const embedding = result.embedding.values;
        return JSON.stringify(embedding);
    } catch (err) {
        console.error("Gemini Embedding Error:", err);
        throw err;
    }
}

export function buildEmbeddingText({
  title,
  type,
  tags,
  description,
}: {
  title: string;
  type: string;
  tags?: string[];
  description?: string;
}) {
  const formattedTags = tags && tags.length > 0 ? `Tags: ${tags.join(", ")}` : "";
  const parts = [title, type, formattedTags, description].filter(Boolean);
  return parts.join(". ");
}