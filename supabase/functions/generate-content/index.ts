import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { type, documentContent, documentTitle } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    let systemPrompt = "";
    let userPrompt = "";

    if (type === "summary") {
      systemPrompt = "You are an expert at creating concise, informative summaries. Create well-structured summaries with key points and main takeaways.";
      userPrompt = `Create a comprehensive summary of the following document titled "${documentTitle}". Include:
1. A brief overview (2-3 sentences)
2. Key points (bullet points)
3. Main takeaways

Document content:
${documentContent}`;
    } else if (type === "flashcards") {
      systemPrompt = "You are an expert at creating educational flashcards. Create effective question-answer pairs that test understanding of key concepts.";
      userPrompt = `Create 10 flashcards from the following document titled "${documentTitle}". 
Return ONLY a valid JSON array with objects containing "question" and "answer" fields.
Format: [{"question": "...", "answer": "..."}, ...]

Document content:
${documentContent}`;
    } else if (type === "quiz") {
      systemPrompt = "You are an expert at creating educational quizzes. Create multiple choice questions that test comprehension and critical thinking.";
      userPrompt = `Create a 5-question multiple choice quiz from the following document titled "${documentTitle}".
Return ONLY a valid JSON array with objects containing:
- "question": the question text
- "options": array of 4 possible answers
- "correctIndex": index (0-3) of the correct answer
- "explanation": brief explanation of why the answer is correct

Format: [{"question": "...", "options": ["A", "B", "C", "D"], "correctIndex": 0, "explanation": "..."}, ...]

Document content:
${documentContent}`;
    }

    console.log(`Generating ${type} for document: ${documentTitle}`);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Usage limit reached. Please add credits." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      
      return new Response(JSON.stringify({ error: "AI service error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    console.log(`Generated ${type} successfully`);

    return new Response(JSON.stringify({ content, type }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Generate content error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
