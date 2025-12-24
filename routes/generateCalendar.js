const express = require("express");
const router = express.Router();
const Client = require("../models/Client");
const OpenAI = require("openai");
const { aiPrompt } = require("../utils/aiPrompt");

// ============================================================================
// OPENAI CLIENT CONFIGURATION
// ============================================================================

/**
 * OpenAI client configured with custom base URL and API key
 * Using Liara AI service as proxy
 */
const openai = new OpenAI({
  baseURL: "https://ai.liara.ir/api/68f6327e139e10ea2fd32d0a/v1",
  apiKey:
    process.env.LIARA_API_KEY ||
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJrZXkiOiI2OTQ5OTg3NTczMWFiYjMwNWE0YjZlMGUiLCJ0eXBlIjoiYWlfa2V5IiwiaWF0IjoxNzY2NDMwODM3fQ.63F6aH6keZLfCbZfNTZCfbl41z5FbWHZ_3JjAjSdSLU",
});

// ============================================================================
// CONSTANTS
// ============================================================================

const DAILY_GENERATION_LIMIT = 4;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const KARMA_PER_POST = 10;

// ============================================================================
// GENERATE CALENDAR ENDPOINT
// ============================================================================

/**
 * POST /calendar/generate
 * Generates a weekly content calendar with AI-generated posts and comments
 * Includes daily generation limit enforcement and persona distribution
 *
 * @route POST /calendar/generate
 * @body {number} numberOfDays - Number of days to generate (5 or 7)
 * @body {number} postsPerDay - Number of posts per day (1 or 2)
 * @returns {Object} 200 - Generated calendar data
 * @returns {Object} 400 - Missing or invalid parameters
 * @returns {Object} 404 - Client not found
 * @returns {Object} 429 - Daily limit exceeded
 * @returns {Object} 500 - Server or AI generation error
 */
router.post("/calendar/generate", async (req, res) => {
  try {
    const { numberOfDays, postsPerDay } = req.body;

    // ========================================================================
    // VALIDATION
    // ========================================================================

    // Parse and validate input parameters
    const parsedDays = parseInt(numberOfDays);
    const parsedPostsPerDay = parseInt(postsPerDay);

    if (!numberOfDays || !postsPerDay) {
      return res.status(400).json({
        success: false,
        error:
          "Missing required parameters: numberOfDays and postsPerDay",
      });
    }

    if (isNaN(parsedDays) || isNaN(parsedPostsPerDay)) {
      return res.status(400).json({
        success: false,
        error: "numberOfDays and postsPerDay must be valid numbers",
      });
    }

    if (![5, 7].includes(parsedDays)) {
      return res.status(400).json({
        success: false,
        error: "numberOfDays must be either 5 or 7",
      });
    }

    if (![1, 2].includes(parsedPostsPerDay)) {
      return res.status(400).json({
        success: false,
        error: "postsPerDay must be either 1 or 2",
      });
    }

    // ========================================================================
    // FIND CLIENT AND VALIDATE DATA
    // ========================================================================

    const client = await Client.findOne({});

    if (!client) {
      return res.status(404).json({
        success: false,
        error: "Client not found. Please create a client first.",
      });
    }

    const personas = client.personas || [];
    const activePersonas = personas.filter((p) => p.active);

    if (activePersonas.length === 0) {
      return res.status(400).json({
        success: false,
        error:
          "No active personas found. Please create and activate at least one persona.",
      });
    }

    const posts = client.posts || [];
    const lastCalendar = client.calendars?.length
      ? client.calendars[client.calendars.length - 1]
      : null;

    const clientName = client.name || "Our Company";
    const clientInfo = client.info || "Leading the industry";
    const targetSubreddits = client.targetSubreddits || [
      "technology",
      "startups",
    ];
    const gptQueries = client.gptQueries || [
      "Generate engaging Reddit posts about technology and startups.",
    ];

    console.log(`📝 Generating calendar for client: ${clientName}`);
    console.log(`👥 Active personas: ${activePersonas.length}`);

    // ========================================================================
    // CHECK DAILY GENERATION LIMIT
    // ========================================================================

    const now = new Date();
    const lastTime =
      client.dailyCalendarLimit?.lastTime || new Date(0);
    const currentCount = client.dailyCalendarLimit?.count || 0;

    const timeDiff = now - lastTime;
    const isDayPassed = timeDiff >= ONE_DAY_MS;

    let newCount;
    if (isDayPassed) {
      newCount = 1;
      console.log("🔄 Daily limit reset (24 hours passed)");
    } else {
      if (currentCount >= DAILY_GENERATION_LIMIT) {
        console.log(
          `⚠️ Daily limit reached: ${currentCount}/${DAILY_GENERATION_LIMIT}`,
        );
        return res.status(429).json({
          success: false,
          error: "Daily limit reached",
          message: `You have reached the daily limit of ${DAILY_GENERATION_LIMIT} calendar generations. Please try again tomorrow.`,
          resetTime: new Date(lastTime.getTime() + ONE_DAY_MS),
          currentCount: currentCount,
          limit: DAILY_GENERATION_LIMIT,
        });
      }
      newCount = currentCount + 1;
    }

    console.log(
      `🔢 Daily limit: ${newCount}/${DAILY_GENERATION_LIMIT}`,
    );

    // ========================================================================
    // CALCULATE DATE RANGE
    // ========================================================================

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let startDate;
    let isNewWeek = false;

    if (lastCalendar && lastCalendar.endDate) {
      const lastEndDate = new Date(lastCalendar.endDate);
      lastEndDate.setHours(0, 0, 0, 0);

      // Start from the day after last calendar ended
      startDate = new Date(lastEndDate);
      startDate.setDate(startDate.getDate() + 1);
      isNewWeek = true;
    } else {
      // First calendar: start from this Monday
      startDate = new Date(today);
      const dayOfWeek = startDate.getDay();
      const daysToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      startDate.setDate(startDate.getDate() + daysToMonday);
      isNewWeek = false;
    }

    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 6); // Always 7 days (full week)
    endDate.setHours(23, 59, 59, 999);

    console.log(
      `📅 Calendar range: ${startDate.toDateString()} to ${endDate.toDateString()}`,
    );
    console.log(`📍 Today: ${today.toDateString()}`);
    console.log(`🆕 Is new week: ${isNewWeek}`);

    // ========================================================================
    // GENERATE UNIQUE POST CODES
    // ========================================================================

    const maxCode =
      posts.length > 0
        ? Math.max(...posts.map((p) => p.code || 0))
        : 0;
    const nextCode = maxCode + 1;

    console.log(`🔢 Next post code: ${nextCode}`);

    // ========================================================================
    // EXTRACT EXISTING CONTENT (FOR AVOIDING REPETITION)
    // ========================================================================

    const existingTitles = posts.map((p) => p.title).filter(Boolean);

    console.log(`📚 Existing posts: ${existingTitles.length}`);

    // ========================================================================
    // CALCULATE ACTIVE DAYS
    // ========================================================================

    const activeDaysInWeek = [];
    for (let i = 0; i < 7; i++) {
      const currentDay = new Date(startDate);
      currentDay.setDate(currentDay.getDate() + i);
      currentDay.setHours(0, 0, 0, 0);

      if (currentDay >= today) {
        activeDaysInWeek.push(currentDay);
      }
    }

    // Limit to numberOfDays
    const daysToGenerate = activeDaysInWeek.slice(0, parsedDays);

    // Filter work days only if numberOfDays === 5
    const workDaysOnly = parsedDays === 5;
    let finalDaysToGenerate = daysToGenerate;

    if (workDaysOnly) {
      finalDaysToGenerate = daysToGenerate.filter((day) => {
        const dayOfWeek = day.getDay();
        return dayOfWeek >= 1 && dayOfWeek <= 5; // Monday to Friday
      });
    }

    console.log(`📊 Total days in week: 7`);
    console.log(`✅ Active days: ${activeDaysInWeek.length}`);
    console.log(`🎯 Days to generate: ${finalDaysToGenerate.length}`);
    console.log(`🏢 Work days only: ${workDaysOnly ? "YES" : "NO"}`);

    // ========================================================================
    // CALCULATE POST DISTRIBUTION AMONG PERSONAS
    // ========================================================================

    const totalPostsNeeded =
      finalDaysToGenerate.length * parsedPostsPerDay;
    const postsPerPersona = Math.floor(
      totalPostsNeeded / activePersonas.length,
    );
    const extraPosts = totalPostsNeeded % activePersonas.length;

    console.log(
      `📝 Posts per persona: ${postsPerPersona} (+ ${extraPosts} extra)`,
    );
    console.log(`📊 Total posts needed: ${totalPostsNeeded}`);

    // ========================================================================
    // GENERATE AI PROMPT
    // ========================================================================

    const prompt = aiPrompt(
      clientName,
      clientInfo,
      targetSubreddits,
      gptQueries,
      activePersonas,
      parsedDays,
      parsedPostsPerDay,
      startDate,
      endDate,
      nextCode,
      existingTitles,
      today,
    );

    console.log("🤖 Calling AI to generate calendar...");

    // ========================================================================
    // CALL AI API
    // ========================================================================

    const completion = await openai.chat.completions.create({
      model: "anthropic/claude-sonnet-4.5", // or "anthropic/claude-sonnet-4.5"
      // model: "openai/gpt-4o-mini", // or "anthropic/claude-sonnet-4.5"
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.8,
      max_tokens: 16000,
    });

    const aiResponse = completion.choices[0]?.message?.content;

    if (!aiResponse) {
      throw new Error("Empty response from AI");
    }

    console.log("✅ AI Response received");

    // ========================================================================
    // CLEAN AND PARSE AI RESPONSE
    // ========================================================================

    // Remove markdown code blocks if present
    let cleanedResponse = aiResponse.trim();
    if (cleanedResponse.startsWith("```")) {
      cleanedResponse = cleanedResponse
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();
    }

    // Parse JSON
    let generatedCalendar;
    try {
      generatedCalendar = JSON.parse(cleanedResponse);
    } catch (parseError) {
      console.error("❌ JSON Parse Error:", parseError.message);
      console.log(
        "Raw AI Response (first 500 chars):",
        aiResponse.substring(0, 500),
      );

      return res.status(500).json({
        success: false,
        error: "Failed to parse AI response",
        details: parseError.message,
      });
    }

    // ========================================================================
    // VALIDATE AI RESPONSE STRUCTURE
    // ========================================================================

    if (
      !generatedCalendar.days ||
      !Array.isArray(generatedCalendar.days)
    ) {
      return res.status(500).json({
        success: false,
        error:
          "Invalid calendar structure from AI: missing or invalid 'days' array",
      });
    }

    if (generatedCalendar.days.length !== 7) {
      console.warn(
        `⚠️ Expected 7 days, got ${generatedCalendar.days.length}`,
      );
    }

    console.log(
      `📅 Generated calendar with ${generatedCalendar.days.length} days`,
    );

    // ========================================================================
    // VALIDATE POST DISTRIBUTION
    // ========================================================================

    const personaPostCount = new Map();
    activePersonas.forEach((p) => personaPostCount.set(p.name, 0));

    generatedCalendar.days.forEach((day) => {
      if (day.posts && Array.isArray(day.posts)) {
        day.posts.forEach((post) => {
          const count = personaPostCount.get(post.persona) || 0;
          personaPostCount.set(post.persona, count + 1);
        });
      }
    });

    console.log("📊 Post distribution verification:");
    personaPostCount.forEach((count, persona) => {
      const personaIndex = activePersonas.findIndex(
        (p) => p.name === persona,
      );
      const expected =
        personaIndex < extraPosts
          ? postsPerPersona + 1
          : postsPerPersona;
      const status = count === expected ? "✅" : "⚠️";

      console.log(
        `   ${status} ${persona}: ${count}/${expected} posts`,
      );
    });

    // ========================================================================
    // EXTRACT NEW POSTS
    // ========================================================================

    const newPosts = [];
    const personaPostsMap = new Map();

    generatedCalendar.days.forEach((day, index) => {
      const dayDate = new Date(day.date);
      dayDate.setHours(0, 0, 0, 0);

      console.log(
        `   Day ${index + 1}: ${dayDate.toDateString()} - ${
          day.posts?.length || 0
        } posts`,
      );

      if (day.posts && Array.isArray(day.posts)) {
        day.posts.forEach((post) => {
          // Validate post structure
          if (
            !post.code ||
            !post.persona ||
            !post.title ||
            !post.body
          ) {
            console.warn(
              `⚠️ Invalid post structure detected, skipping...`,
            );
            return;
          }

          newPosts.push({
            code: post.code,
            publishDate: new Date(post.publishDate),
            title: post.title,
            body: post.body,
            persona: post.persona,
            subreddit: post.subreddit,
            status: post.status || "scheduled",
            comments: post.comments || [],
            upvotes: post.upvotes || 0,
          });

          // Track posts per persona
          if (!personaPostsMap.has(post.persona)) {
            personaPostsMap.set(post.persona, []);
          }
          personaPostsMap.get(post.persona).push(post.code);
        });
      }
    });

    console.log(`📝 Total new posts extracted: ${newPosts.length}`);

    if (newPosts.length === 0) {
      return res.status(500).json({
        success: false,
        error: "No valid posts generated by AI",
      });
    }

    // ========================================================================
    // PREPARE CALENDAR FOR DATABASE
    // ========================================================================

    const calendarForDB = {
      startDate: new Date(generatedCalendar.startDate),
      endDate: new Date(generatedCalendar.endDate),
      createdAt: new Date(),
      days: generatedCalendar.days.map((day) => ({
        date: new Date(day.date),
        posts: (day.posts || []).map((p) => p.code),
      })),
    };

    // ========================================================================
    // UPDATE PERSONAS WITH NEW POSTS AND KARMA
    // ========================================================================

    const updatedPersonas = personas.map((persona) => {
      const newPersonaPosts = personaPostsMap.get(persona.name) || [];
      const karmaGained = newPersonaPosts.length * KARMA_PER_POST;

      return {
        ...persona,
        posts: [...(persona.posts || []), ...newPersonaPosts],
        karma: persona.karma + karmaGained,
      };
    });

    // ========================================================================
    // SAVE TO DATABASE
    // ========================================================================

    const updateResult = await Client.updateOne(
      { _id: client._id },
      {
        $push: {
          posts: { $each: newPosts },
          calendars: calendarForDB,
        },
        $set: {
          personas: updatedPersonas,
          "dailyCalendarLimit.lastTime": now,
          "dailyCalendarLimit.count": newCount,
        },
      },
    );

    if (updateResult.modifiedCount === 0) {
      console.error("❌ Failed to update database");
      return res.status(500).json({
        success: false,
        error: "Failed to save calendar to database",
      });
    }

    console.log("✅ Calendar saved to database");
    console.log(`📊 Summary:
      - Week: ${startDate.toDateString()} to ${endDate.toDateString()}
      - Work days only: ${workDaysOnly ? "YES" : "NO"}
      - Total days: 7
      - Posts generated: ${newPosts.length}
      - Personas updated: ${updatedPersonas.length}
      - Daily limit: ${newCount}/${DAILY_GENERATION_LIMIT}
    `);

    // ========================================================================
    // SUCCESS RESPONSE
    // ========================================================================

    return res.status(200).json({
      success: true,
      message: "Calendar generated successfully",
      calendar: generatedCalendar,
      stats: {
        weekRange: {
          start: startDate.toDateString(),
          end: endDate.toDateString(),
        },
        postsGenerated: newPosts.length,
        personasUpdated: updatedPersonas.length,
        dailyLimit: {
          current: newCount,
          max: DAILY_GENERATION_LIMIT,
        },
      },
    });
  } catch (error) {
    // ========================================================================
    // ERROR HANDLING
    // ========================================================================

    console.error("❌ Generate calendar error:", error);

    // Handle specific errors
    if (error.code === "ECONNREFUSED") {
      return res.status(503).json({
        success: false,
        error: "AI service unavailable",
        message:
          "Unable to connect to AI service. Please try again later.",
      });
    }

    if (error.response?.status === 429) {
      return res.status(429).json({
        success: false,
        error: "AI API rate limit exceeded",
        message:
          "Too many requests to AI service. Please try again later.",
      });
    }

    // Generic server error
    return res.status(500).json({
      success: false,
      error: "Failed to generate calendar",
      message:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
      stack:
        process.env.NODE_ENV === "development"
          ? error.stack
          : undefined,
    });
  }
});

module.exports = router;
