import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const VALID_OWNERSHIP = new Set(['Federal', 'State', 'Private']);
const VALID_CATEGORIES = new Set(['University', 'Polytechnic', 'COE']);
const VALID_ZONES = new Set([
  'South-West',
  'South-East',
  'South-South',
  'North-Central',
  'North-West',
  'North-East',
]);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sanitizeHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function toSafeNumber(raw: unknown, min = 0, max = 50000000): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const rounded = Math.round(raw);
    return rounded >= min && rounded <= max ? rounded : null;
  }
  if (typeof raw === 'string') {
    const cleaned = raw.replace(/[^0-9.]/g, '');
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) {
      const rounded = Math.round(parsed);
      return rounded >= min && rounded <= max ? rounded : null;
    }
  }
  return null;
}

function toSafeString(raw: unknown, maxLen = 240): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLen);
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    const parsed = JSON.parse(candidate) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    const match = candidate.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        const parsed = JSON.parse(match[0]) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
  }
  return null;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/lookup-university', async (req, res) => {
    const universityName = toSafeString(req.body?.universityName, 140);
    const courseName = toSafeString(req.body?.courseName, 140);

    if (universityName.length < 2) {
      res.status(400).json({ error: 'Please enter a valid Nigerian institution name.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live university lookup is not configured on this server. Verify GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const systemInstruction = `You are a Nigerian tertiary admissions researcher verifying data from official university websites, NUC/NBTE/NCCE lists, and JAMB IBASS guidelines.
Always search the live web before answering.
Return ONLY a single valid JSON object (no markdown commentary before or after) with the exact keys specified below.
Never guess or invent numbers—if a fee, cut-off, year, or URL cannot be confirmed from search results, set it to null.
Use Nigerian Naira (NGN) integers (e.g., 850000 for ₦850,000, not "850k").`;

    const prompt = `Search official Nigerian sources for:
Institution: "${universityName}"
Target course: "${courseName || 'General undergraduate admission'}"

Return a single JSON object with these exact keys:
{
  "name": "Official full institution name",
  "shortName": "Official acronym or short name",
  "ownership": "Federal" | "State" | "Private",
  "category": "University" | "Polytechnic" | "COE",
  "state": "Exact Nigerian state name (e.g. Ondo, Lagos, FCT Abuja)",
  "city": "City/town name",
  "zone": "South-West" | "South-East" | "South-South" | "North-Central" | "North-West" | "North-East",
  "foundedYear": number | null (real year of establishment, e.g. 2007),
  "nucStatus": "Full Accreditation" | "Interim Accreditation",
  "websiteUrl": "https://... official site" | null,
  "portalUrl": "https://... official admission portal" | null,
  "jambNationalFloor": 150 for University or 100 for Polytechnic/COE,
  "generalJambMinimum": number | null (institution's own minimum UTME cut-off),
  "annualTuitionMinNgn": number | null (lowest annual tuition/school fee for new undergraduates),
  "annualTuitionMaxNgn": number | null (highest annual tuition/school fee e.g. Medicine/Law),
  "acceptanceFeeNgn": number | null,
  "hostelFeeNgn": number | null (annual campus hostel fee if on-campus accommodation exists),
  "avgOffCampusLivingNgn": number | null (annual estimated off-campus rent near campus),
  "formFeeNgn": number | null (admission / Post-UTME / screening form fee in NGN),
  "openingWindow": "e.g. May – October 2026" | null,
  "screeningFormat": "e.g. Online screening, CBT Post-UTME, Direct application review" | null,
  "calendarStability": "Fast" | "Moderate" | "Prone to delays",
  "calendarNote": "1 concise sentence on academic calendar stability",
  "hostelAvailability": "Mandatory On-Campus" | "Guaranteed" | "Balloting / Limited" | "Off-Campus Only",
  "hostelNote": "1 concise sentence on hostel/accommodation",
  "feeNotes": "1 concise sentence noting fee variations (e.g., medical/engineering vs arts, tuition vs total package)",
  "lastVerifiedCycle": "e.g. 2025/2026 Cycle or 2026/2027 Cycle",
  "course": {
    "name": "Exact course name",
    "faculty": "Faculty/College name",
    "degree": "e.g. B.Sc, B.Eng, MBBS, LL.B, B.N.Sc, Pharm.D, ND, NCE",
    "durationYears": number | null,
    "jambCutoff": number | null (latest departmental UTME cut-off),
    "annualTuitionOverrideNgn": number | null (specific annual tuition for THIS course if published),
    "utmeSubjects": ["3 elective subject names excluding English Language, e.g. Biology, Chemistry, Physics"],
    "mandatoryOLevels": ["Mandatory O-Level credit subjects e.g. English Language, Mathematics, ..."],
    "maxSittings": 1 | 2,
    "directEntry": "Concise Direct Entry requirement summary",
    "specialWaivers": ["Short IBASS-style special waiver notes if any"],
    "admissionNote": "1 concise sentence explaining key requirements or verification caveats"
  }
}`;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: systemInstruction,
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const rawText = interaction.output_text ?? '';
      const parsed = extractJsonObject(rawText);

      if (!parsed) {
        res.status(502).json({
          error: 'Could not parse structured university details from live search. Please try again with the full school name.',
        });
        return;
      }

      // Extract grounded web citation links
      const sourcesByUrl = new Map<string, { url: string; title: string }>();
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url) {
                  const safeUrl = sanitizeHttpUrl(ann.url);
                  if (safeUrl && !sourcesByUrl.has(safeUrl)) {
                    sourcesByUrl.set(safeUrl, {
                      url: safeUrl,
                      title: toSafeString(ann.title, 100) || new URL(safeUrl).hostname,
                    });
                  }
                }
              }
            }
          }
        }
      }

      const rawCourse =
        parsed.course && typeof parsed.course === 'object' && !Array.isArray(parsed.course)
          ? (parsed.course as Record<string, unknown>)
          : {};

      const category =
        typeof parsed.category === 'string' && VALID_CATEGORIES.has(parsed.category)
          ? (parsed.category as 'University' | 'Polytechnic' | 'COE')
          : 'University';
      const ownership =
        typeof parsed.ownership === 'string' && VALID_OWNERSHIP.has(parsed.ownership)
          ? (parsed.ownership as 'Federal' | 'State' | 'Private')
          : null;
      const zone =
        typeof parsed.zone === 'string' && VALID_ZONES.has(parsed.zone)
          ? (parsed.zone as
              | 'South-West'
              | 'South-East'
              | 'South-South'
              | 'North-Central'
              | 'North-West'
              | 'North-East')
          : null;

      const nationalFloor = category === 'University' ? 150 : 100;
      const foundedYearRaw = toSafeNumber(parsed.foundedYear, 1900, new Date().getFullYear());

      const utmeSubjects = Array.isArray(rawCourse.utmeSubjects)
        ? rawCourse.utmeSubjects
            .map((s) => toSafeString(s, 60))
            .filter((s) => s.length > 0 && !s.toLowerCase().includes('english'))
            .slice(0, 3)
        : [];

      const mandatoryOLevels = Array.isArray(rawCourse.mandatoryOLevels)
        ? rawCourse.mandatoryOLevels
            .map((s) => toSafeString(s, 60))
            .filter(Boolean)
            .slice(0, 7)
        : [];

      const specialWaivers = Array.isArray(rawCourse.specialWaivers)
        ? rawCourse.specialWaivers
            .map((s) => toSafeString(s, 220))
            .filter(Boolean)
            .slice(0, 4)
        : [];

      const normalized = {
        name: toSafeString(parsed.name, 160) || universityName,
        shortName: toSafeString(parsed.shortName, 24),
        ownership,
        category,
        state: toSafeString(parsed.state, 40),
        city: toSafeString(parsed.city, 60),
        zone,
        foundedYear: foundedYearRaw,
        nucStatus:
          parsed.nucStatus === 'Interim Accreditation'
            ? 'Interim Accreditation'
            : 'Full Accreditation',
        websiteUrl: sanitizeHttpUrl(parsed.websiteUrl),
        portalUrl: sanitizeHttpUrl(parsed.portalUrl),
        jambNationalFloor: nationalFloor,
        generalJambMinimum: toSafeNumber(parsed.generalJambMinimum, nationalFloor, 400),
        annualTuitionMinNgn: toSafeNumber(parsed.annualTuitionMinNgn, 0, 25000000),
        annualTuitionMaxNgn: toSafeNumber(parsed.annualTuitionMaxNgn, 0, 25000000),
        acceptanceFeeNgn: toSafeNumber(parsed.acceptanceFeeNgn, 0, 5000000),
        hostelFeeNgn: toSafeNumber(parsed.hostelFeeNgn, 0, 10000000),
        avgOffCampusLivingNgn: toSafeNumber(parsed.avgOffCampusLivingNgn, 0, 10000000),
        formFeeNgn: toSafeNumber(parsed.formFeeNgn, 0, 500000),
        openingWindow: toSafeString(parsed.openingWindow, 80),
        screeningFormat: toSafeString(parsed.screeningFormat, 120),
        calendarStability:
          parsed.calendarStability === 'Fast' ||
          parsed.calendarStability === 'Moderate' ||
          parsed.calendarStability === 'Prone to delays'
            ? parsed.calendarStability
            : ownership === 'Private'
            ? 'Fast'
            : 'Moderate',
        calendarNote: toSafeString(parsed.calendarNote, 240),
        hostelAvailability:
          parsed.hostelAvailability === 'Mandatory On-Campus' ||
          parsed.hostelAvailability === 'Guaranteed' ||
          parsed.hostelAvailability === 'Balloting / Limited' ||
          parsed.hostelAvailability === 'Off-Campus Only'
            ? parsed.hostelAvailability
            : 'Balloting / Limited',
        hostelNote: toSafeString(parsed.hostelNote, 240),
        feeNotes: toSafeString(parsed.feeNotes, 280),
        lastVerifiedCycle: toSafeString(parsed.lastVerifiedCycle, 40) || 'Web Verified',
        course: {
          name: toSafeString(rawCourse.name, 140) || courseName,
          faculty: toSafeString(rawCourse.faculty, 100),
          degree: toSafeString(rawCourse.degree, 24),
          durationYears: toSafeNumber(rawCourse.durationYears, 1, 8),
          jambCutoff: toSafeNumber(rawCourse.jambCutoff, nationalFloor, 400),
          annualTuitionOverrideNgn: toSafeNumber(rawCourse.annualTuitionOverrideNgn, 0, 25000000),
          utmeSubjects,
          mandatoryOLevels,
          maxSittings: rawCourse.maxSittings === 1 ? 1 : 2,
          directEntry: toSafeString(rawCourse.directEntry, 280),
          specialWaivers,
          admissionNote: toSafeString(rawCourse.admissionNote, 280),
        },
        sources: Array.from(sourcesByUrl.values()).slice(0, 6),
      };

      res.json(normalized);
    } catch (err) {
      console.error('Lookup error:', err);
      const rawMessage = err instanceof Error ? err.message : '';
      const lower = rawMessage.toLowerCase();
      if (lower.includes('429') || lower.includes('quota') || lower.includes('rate limit') || lower.includes('resource_exhausted')) {
        res.status(429).json({
          error: 'Live web lookup quota is currently exhausted or rate-limited. Please try again later or enter the verified school details manually below.',
        });
        return;
      }
      if (lower.includes('401') || lower.includes('403') || lower.includes('api key')) {
        res.status(503).json({
          error: 'Live web lookup could not authenticate with the search service. You can still enter the verified school details manually below.',
        });
        return;
      }
      res.status(502).json({
        error: 'Live university lookup failed right now. Please try again or enter the verified school details manually below.',
      });
    }
  });

  app.post('/api/chat', async (req, res) => {
    const message = toSafeString(req.body?.message, 800);
    if (!message) {
      res.status(400).json({ error: 'Please enter a message.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live AI chat is not configured on this server.',
      });
      return;
    }

    const retrievedContext = toSafeString(req.body?.retrievedContext, 9000);
    const catalogSummary = toSafeString(req.body?.catalogSummary, 4000);
    const profileSummary = toSafeString(req.body?.profileSummary, 1000);
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];
    const historyLines = rawHistory
      .map((item: unknown) => {
        if (!item || typeof item !== 'object') return '';
        const rec = item as { role?: unknown; text?: unknown };
        const role = rec.role === 'assistant' ? 'Assistant' : 'User';
        const txt = toSafeString(rec.text, 400);
        return txt ? `${role}: ${txt}` : '';
      })
      .filter(Boolean)
      .join('\n');

    const tools = [
      {
        type: 'function' as const,
        name: 'set_jamb_score',
        description: 'Set the candidate JAMB/UTME score (0 to 400) and switch to UTME mode.',
        parameters: {
          type: 'object',
          properties: {
            score: { type: 'number', description: 'Integer UTME score from 0 to 400.' },
          },
          required: ['score'],
        },
      },
      {
        type: 'function' as const,
        name: 'set_admission_mode',
        description: 'Switch between UTME and DIRECT_ENTRY admission mode, optionally setting the Direct Entry credential.',
        parameters: {
          type: 'object',
          properties: {
            mode: { type: 'string', enum: ['UTME', 'DIRECT_ENTRY'] },
            deQualification: {
              type: 'string',
              enum: [
                'A-Level / JUPEB',
                'IJMB',
                'ND Upper Credit',
                'ND Lower Credit',
                'NCE',
                'First Degree',
              ],
            },
          },
          required: ['mode'],
        },
      },
      {
        type: 'function' as const,
        name: 'set_institution_category',
        description: 'Filter institution track by University, Polytechnic, COE, or All.',
        parameters: {
          type: 'object',
          properties: {
            category: { type: 'string', enum: ['University', 'Polytechnic', 'COE', 'All'] },
          },
          required: ['category'],
        },
      },
      {
        type: 'function' as const,
        name: 'set_ownership',
        description: 'Filter institutions by ownership: Federal, State, Private, or All.',
        parameters: {
          type: 'object',
          properties: {
            ownership: { type: 'string', enum: ['All', 'Federal', 'State', 'Private'] },
          },
          required: ['ownership'],
        },
      },
      {
        type: 'function' as const,
        name: 'set_location',
        description: 'Filter by Nigerian geopolitical zone and/or state name.',
        parameters: {
          type: 'object',
          properties: {
            zone: {
              type: 'string',
              enum: [
                'All',
                'South-West',
                'South-East',
                'South-South',
                'North-Central',
                'North-West',
                'North-East',
              ],
            },
            state: { type: 'string', description: 'Exact state name e.g. Lagos, Oyo, Ondo, FCT Abuja, or All.' },
          },
        },
      },
      {
        type: 'function' as const,
        name: 'set_budget',
        description: 'Set the maximum annual tuition budget cap in Nigerian Naira (0 removes the cap).',
        parameters: {
          type: 'object',
          properties: {
            maxAnnualTuitionNgn: { type: 'number' },
          },
          required: ['maxAnnualTuitionNgn'],
        },
      },
      {
        type: 'function' as const,
        name: 'set_accommodation',
        description: 'Choose whether first-year cost estimates use campus hostel (true) or off-campus rent (false).',
        parameters: {
          type: 'object',
          properties: {
            preferHostel: { type: 'boolean' },
          },
          required: ['preferHostel'],
        },
      },
      {
        type: 'function' as const,
        name: 'set_utme_subjects',
        description: 'Set the 3 elective UTME subjects (alongside compulsory English). Use 3-letter codes like MTH, PHY, CHM, BIO, ECO, GOV, LIT, CRS, IRS, GEO, COM, ACC, AGR, HIS, CSC.',
        parameters: {
          type: 'object',
          properties: {
            subjects: {
              type: 'array',
              items: { type: 'string' },
              description: 'Exactly 3 distinct elective UTME subject codes.',
            },
          },
          required: ['subjects'],
        },
      },
      {
        type: 'function' as const,
        name: 'set_o_levels',
        description: 'Update WAEC/NECO O-Level sittings (1 or 2) and/or specific subject grades (A1-F9).',
        parameters: {
          type: 'object',
          properties: {
            sittings: { type: 'number', enum: [1, 2] },
            updates: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  subject: { type: 'string' },
                  grade: { type: 'string', enum: ['A1', 'B2', 'B3', 'C4', 'C5', 'C6', 'D7', 'E8', 'F9'] },
                },
                required: ['subject', 'grade'],
              },
            },
          },
        },
      },
      {
        type: 'function' as const,
        name: 'apply_subject_preset',
        description: 'Apply one of the built-in quick subject presets (UTME + O-Level).',
        parameters: {
          type: 'object',
          properties: {
            presetId: { type: 'string', enum: ['science', 'engineering', 'commercial', 'arts'] },
          },
          required: ['presetId'],
        },
      },
      {
        type: 'function' as const,
        name: 'set_course_query',
        description: 'Set or clear the target course/institution search filter.',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string' },
          },
          required: ['query'],
        },
      },
      {
        type: 'function' as const,
        name: 'navigate',
        description: 'Navigate to one of the main app views.',
        parameters: {
          type: 'object',
          properties: {
            view: { type: 'string', enum: ['matcher', 'explorer', 'deadlines', 'compare'] },
          },
          required: ['view'],
        },
      },
      {
        type: 'function' as const,
        name: 'open_university',
        description: 'Open a specific institution detail page (and optionally focus a course). Use exact IDs from the catalog list.',
        parameters: {
          type: 'object',
          properties: {
            universityId: { type: 'string' },
            courseId: { type: 'string' },
          },
          required: ['universityId'],
        },
      },
      {
        type: 'function' as const,
        name: 'toggle_bookmark',
        description: 'Bookmark or unbookmark a university using its exact universityId from the catalog list.',
        parameters: {
          type: 'object',
          properties: {
            universityId: { type: 'string' },
          },
          required: ['universityId'],
        },
      },
      {
        type: 'function' as const,
        name: 'pin_course',
        description: 'Pin a university course into the side-by-side comparison matrix.',
        parameters: {
          type: 'object',
          properties: {
            universityId: { type: 'string' },
            courseId: { type: 'string' },
          },
          required: ['universityId', 'courseId'],
        },
      },
      {
        type: 'function' as const,
        name: 'open_add_school_modal',
        description: 'Open the Add Missing School modal, optionally pre-filled with a school name.',
        parameters: {
          type: 'object',
          properties: {
            initialName: { type: 'string' },
          },
        },
      },
      {
        type: 'function' as const,
        name: 'reset_profile',
        description: 'Reset the candidate profile back to default settings.',
        parameters: {
          type: 'object',
          properties: {},
        },
      },
    ];

    const systemInstruction = `You are the helpful Nigerian university admissions assistant inside UniPick NG.
Answer ONLY using the retrieved brochure context, current candidate profile, and catalog IDs provided below. Never invent cut-offs, tuition fees, founding years, or deadlines not present in the context; if a detail is missing, say so clearly and offer to open the Add Missing School modal.
Whenever the user asks you to perform a task in the app (enter JAMB/UTME score, change subjects or O-Levels, switch Direct Entry/UTME, filter Federal/State/Private/location/budget/track, navigate views, open a school, bookmark, pin to compare, add a missing school, or reset), CALL the appropriate tool(s).
Keep replies concise, friendly, and clear (short paragraphs or bullet points, plain language, Naira formatting).`;

    const userPrompt = [
      `Current Candidate Profile:\n${profileSummary}`,
      retrievedContext ? `Retrieved Brochure Context (RAG):\n${retrievedContext}` : '',
      catalogSummary ? `Institution Catalog (id | shortName | name | ownership | state):\n${catalogSummary}` : '',
      historyLines ? `Recent Conversation:\n${historyLines}` : '',
      `User Message:\n${message}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const interaction1 = await ai.interactions.create({
        model: 'gemini-helium',
        input: userPrompt,
        system_instruction: systemInstruction,
        tools,
        store: false,
      });

      const functionCalls = (interaction1.steps ?? []).filter(
        (step): step is Extract<typeof step, { type: 'function_call' }> =>
          step.type === 'function_call'
      );

      const collectedActions: Record<string, unknown>[] = [];
      let finalReply = interaction1.output_text ?? '';

      if (functionCalls.length > 0) {
        const resultSteps = functionCalls.map((call) => {
          const args =
            call.arguments && typeof call.arguments === 'object'
              ? (call.arguments as Record<string, unknown>)
              : {};
          collectedActions.push({ type: call.name, ...args });
          return {
            type: 'function_result' as const,
            call_id: call.id,
            name: call.name,
            result: JSON.stringify({ status: 'queued_for_client', action: call.name, args }),
          };
        });

        // Turn 2 continuation with store: false preserves full step history
        const interaction2 = await ai.interactions.create({
          model: 'gemini-helium',
          system_instruction: systemInstruction,
          tools,
          store: false,
          input: [
            { type: 'user_input' as const, content: [{ type: 'text' as const, text: userPrompt }] },
            ...(interaction1.steps ?? []),
            ...resultSteps,
          ],
        });

        finalReply = interaction2.output_text || finalReply;
      }

      res.json({
        reply:
          finalReply.trim() ||
          (collectedActions.length > 0
            ? 'Done — I updated your UniPick NG settings and view.'
            : 'I could not find an answer in the current brochure data. Try asking about a specific university, course, or action.'),
        actions: collectedActions,
        mode: 'gemini',
      });
    } catch (err) {
      console.error('Chat error:', err);
      const rawMessage = err instanceof Error ? err.message : '';
      const lower = rawMessage.toLowerCase();
      if (lower.includes('429') || lower.includes('quota') || lower.includes('rate limit') || lower.includes('resource_exhausted')) {
        res.status(429).json({
          error: 'Live AI quota is currently exhausted or rate-limited.',
        });
        return;
      }
      if (lower.includes('401') || lower.includes('403') || lower.includes('api key')) {
        res.status(503).json({
          error: 'Live AI authentication is unavailable.',
        });
        return;
      }
      res.status(502).json({
        error: 'Live AI assistant is temporarily unavailable.',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`UniPick NG server running on http://localhost:${PORT}`);
  });
}

void createServer();
