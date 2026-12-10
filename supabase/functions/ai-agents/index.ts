import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const VALID_TASKS = ['component', 'odometer', 'plate', 'advice', 'bill', 'damage'] as const;
const VALID_COMPONENTS = ['tyre', 'headlight', 'windshield', 'body_panel', 'battery_terminal'] as const;
const VALID_CONDITIONS = ['good', 'warning', 'critical', 'unclear'] as const;
const VALID_CONFIDENCE = ['low', 'medium', 'high'] as const;
const MAX_DAMAGE_IMAGE_BASE64_CHARS = 28_000_000;

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function errorResponse(task: string, error: string, status = 400) {
  return jsonResponse({ ok: false, task, data: null, confidence: 'low', error }, status);
}

function buildPrompt(task: string, component?: string, items?: unknown[]): string {
  switch (task) {
    case 'component':
      return `You are an automotive inspection assistant. Inspect the photo of the vehicle component "${component || 'unknown'}".
Return ONLY valid JSON with this exact schema:
{
  "component": "${component || ''}",
  "condition": "good" | "warning" | "critical" | "unclear",
  "issues": ["string"],
  "recommendation": "string or null",
  "confidence": "low" | "medium" | "high"
}
Rules: If the photo is blurry, dark, or does not clearly show the component, set condition to "unclear" and confidence to "low". Never guess.`;

    case 'odometer':
      return `Read the odometer reading in kilometres from this dashboard photo.
Return ONLY valid JSON with this exact schema:
{
  "km": number | null,
  "confidence": "low" | "medium" | "high"
}
Rules: If the digits are unreadable or not an odometer, set km to null and confidence to "low". Never guess.`;

    case 'plate':
      return `Read the vehicle registration / license plate number from this photo.
Return ONLY valid JSON with this exact schema:
{
  "registration_number": string | null,
  "confidence": "low" | "medium" | "high"
}
Rules: Return uppercase alphanumeric characters without extra spaces. If unreadable, set registration_number to null and confidence to "low". Never guess.`;

    case 'advice':
      return `Given these vehicle inspection items: ${JSON.stringify(items || [])}, write a concise, plain-language summary and prioritized action list for the vehicle owner.
Return ONLY valid JSON with this exact schema:
{
  "summary": "string",
  "actions": ["string"],
  "confidence": "low" | "medium" | "high"
}`;

    case 'bill':
      return `Extract the service date, line items, and total cost from this workshop service bill photo.
Return ONLY valid JSON with this exact schema:
{
  "service_date": "YYYY-MM-DD" | null,
  "items": [{"description": "string", "cost": number | null}],
  "total_cost": number | null,
  "confidence": "low" | "medium" | "high"
}
Rules: Unreadable values must be null. Never guess.`;

    default:
      return '';
  }
}

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  let task = '';
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return errorResponse(task, 'Missing Authorization header.', 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY') || '';
    const geminiModel = Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash';

    // Create Supabase client with caller's JWT so RLS and Storage policies apply
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userErr } = await supabase.auth.getUser();
    if (userErr || !user) {
      return errorResponse(task, 'Unauthorized: invalid or expired session.', 401);
    }

    const { data: profile, error: profErr } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profErr || !profile || profile.role !== 'mechanic') {
      return errorResponse(task, 'Forbidden: only mechanics can run AI inspection agents.', 403);
    }

    const body = await req.json();
    task = body?.task || '';
    const imagePath = body?.image_path || '';
    const component = body?.component || '';
    const items = Array.isArray(body?.items) ? body.items : [];

    if (!VALID_TASKS.includes(task as typeof VALID_TASKS[number])) {
      return errorResponse(task, `Invalid task "${task}". Expected one of: ${VALID_TASKS.join(', ')}.`, 400);
    }

    const roboflowApiKey = Deno.env.get('ROBOFLOW_API_KEY') || '';
    if (task === 'damage' && !roboflowApiKey) {
      return errorResponse(task, 'ROBOFLOW_API_KEY secret is not configured.', 500);
    }
    if (task !== 'damage' && !geminiApiKey) {
      return errorResponse(task, 'GEMINI_API_KEY secret is not configured.', 500);
    }

    if (task === 'component' && !VALID_COMPONENTS.includes(component as typeof VALID_COMPONENTS[number])) {
      return errorResponse(task, `Invalid component "${component}".`, 400);
    }

    // Download image from private bucket using caller's token for image-based tasks
    let imageMimeType = '';
    let imageBase64 = task === 'damage' && typeof body?.image_base64 === 'string'
      ? body.image_base64.replace(/^data:image\/[\w.+-]+;base64,/, '')
      : '';

    if (task === 'damage' && imageBase64) {
      if (imageBase64.length > MAX_DAMAGE_IMAGE_BASE64_CHARS) {
        return errorResponse(task, 'Image is too large for damage analysis.', 413);
      }
      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64)) {
        return errorResponse(task, 'image_base64 must contain valid base64 image data.', 400);
      }
    }

    // Standalone dashboard damage tests can send image bytes directly. This
    // avoids putting test images in inspection storage under a fake vehicle ID.
    const shouldDownloadFromStorage = task !== 'advice' && !(task === 'damage' && imageBase64);
    if (shouldDownloadFromStorage) {
      if (!imagePath) {
        return errorResponse(task, 'image_path is required for this task.', 400);
      }

      const { data: fileBlob, error: downloadErr } = await supabase.storage
        .from('inspection-photos')
        .download(imagePath);

      if (downloadErr || !fileBlob) {
        return errorResponse(task, `Could not read image from storage: ${downloadErr?.message || 'not found'}`, 400);
      }

      imageMimeType = fileBlob.type || 'image/jpeg';
      if (!imageMimeType.startsWith('image/')) {
        return errorResponse(task, `Invalid image mime type: ${imageMimeType}`, 400);
      }

      imageBase64 = toBase64(await fileBlob.arrayBuffer());
    }

    if (task === 'damage' && !imageBase64) {
      return errorResponse(task, 'Provide image_base64 or image_path for damage analysis.', 400);
    }

    if (task === 'damage') {
      // Roboflow's hosted model endpoint accepts the image as an x-www-form-urlencoded
      // base64 body. Keep credentials in the Authorization header, never in the URL.
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 45000);
      let roboflowRes: Response;
      try {
        roboflowRes = await fetch(
          'https://serverless.roboflow.com/vehicle-damage-detection-nuiry/2',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${roboflowApiKey}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: imageBase64,
            signal: controller.signal,
          },
        );
      } finally {
        clearTimeout(timeoutId);
      }

      if (!roboflowRes.ok) {
        const errText = await roboflowRes.text();
        return errorResponse(task, `Roboflow API error (${roboflowRes.status}): ${errText.slice(0, 200)}`, 502);
      }

      const roboflowJson = await roboflowRes.json();
      const predictions = Array.isArray(roboflowJson?.predictions)
        ? roboflowJson.predictions.filter((prediction: Record<string, unknown>) =>
          typeof prediction.class === 'string' &&
          typeof prediction.confidence === 'number' &&
          Number.isFinite(prediction.confidence) &&
          ['x', 'y', 'width', 'height'].every((key) =>
            typeof prediction[key] === 'number' && Number.isFinite(prediction[key])
          )
        )
        : [];
      const topConfidence = predictions.reduce(
        (max: number, prediction: Record<string, number>) => Math.max(max, prediction.confidence),
        0,
      );
      const confidence = topConfidence >= 0.85 ? 'high' : topConfidence >= 0.55 ? 'medium' : 'low';

      return jsonResponse({
        ok: true,
        task,
        data: {
          predictions,
          image: {
            width: Number.isFinite(roboflowJson?.image?.width) ? roboflowJson.image.width : null,
            height: Number.isFinite(roboflowJson?.image?.height) ? roboflowJson.image.height : null,
          },
        },
        confidence,
        error: null,
      });
    }

    const parts: Array<Record<string, unknown>> = [{ text: buildPrompt(task, component, items) }];
    if (task !== 'advice') {
      parts.push({ inline_data: { mime_type: imageMimeType, data: imageBase64 } });
    }

    // Call Gemini API with 20s timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    let geminiRes: Response;
    try {
      geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: 'application/json',
            },
          }),
        },
      );
    } finally {
      clearTimeout(timeoutId);
    }

    if (geminiRes.status === 429) {
      return errorResponse(task, 'Gemini API rate limit exceeded. Please retry shortly.', 429);
    }

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return errorResponse(task, `Gemini API error (${geminiRes.status}): ${errText.slice(0, 200)}`, 502);
    }

    const geminiJson = await geminiRes.json();
    const rawText = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return errorResponse(task, 'Gemini returned an empty response.', 502);
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return errorResponse(task, 'Gemini returned invalid JSON.', 502);
    }

    const confidence = VALID_CONFIDENCE.includes(parsed.confidence as typeof VALID_CONFIDENCE[number])
      ? (parsed.confidence as string)
      : 'low';

    let data: Record<string, unknown> = {};
    if (task === 'component') {
      const condition = VALID_CONDITIONS.includes(parsed.condition as typeof VALID_CONDITIONS[number])
        ? parsed.condition
        : 'unclear';
      data = {
        component,
        condition,
        issues: Array.isArray(parsed.issues) ? parsed.issues : [],
        recommendation: typeof parsed.recommendation === 'string' ? parsed.recommendation : null,
      };
    } else if (task === 'odometer') {
      data = { km: typeof parsed.km === 'number' && Number.isFinite(parsed.km) ? parsed.km : null };
    } else if (task === 'plate') {
      data = {
        registration_number:
          typeof parsed.registration_number === 'string' && parsed.registration_number.trim()
            ? parsed.registration_number.trim().toUpperCase()
            : null,
      };
    } else if (task === 'advice') {
      data = {
        summary: typeof parsed.summary === 'string' ? parsed.summary : '',
        actions: Array.isArray(parsed.actions) ? parsed.actions : [],
      };
    } else if (task === 'bill') {
      data = {
        service_date: typeof parsed.service_date === 'string' ? parsed.service_date : null,
        items: Array.isArray(parsed.items) ? parsed.items : [],
        total_cost: typeof parsed.total_cost === 'number' && Number.isFinite(parsed.total_cost) ? parsed.total_cost : null,
      };
    }

    return jsonResponse({ ok: true, task, data, confidence, error: null });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      const timeoutSeconds = task === 'damage' ? 45 : 20;
      return errorResponse(task, `AI request timed out after ${timeoutSeconds} seconds.`, 504);
    }
    return errorResponse(task, err instanceof Error ? err.message : 'Unexpected error.', 500);
  }
});
