const express = require("express");
const router = express.Router();
const Client = require("../models/Client");

// ============================================================================
// GET CLIENT DATA ENDPOINT
// ============================================================================

/**
 * GET /getClientData
 * Retrieves client data or creates default client if none exists
 * Also handles daily calendar generation limit reset
 *
 * @route GET /getClientData
 * @returns {Object} 200 - Client data
 * @returns {Object} 500 - Server error
 */
router.get("/getClientData", async (req, res) => {
  try {
    // ========================================================================
    // FIND OR CREATE CLIENT
    // ========================================================================

    const clients = await Client.find();

    // Create default client if none exists
    if (clients.length === 0) {
      console.log("📝 No client found, creating default client...");

      const defaultClient = new Client({
        name: "Default Client",
        info: "This is a default client profile.",
        targetSubreddits: ["technology", "startups", "entrepreneur"],
        gptQueries: [
          "Generate engaging Reddit posts about technology and startups.",
          "Create insightful comments for discussions in entrepreneur communities.",
        ],
        dailyCalendarLimit: {
          lastTime: new Date(),
          count: 0,
        },
      });

      await defaultClient.save();

      console.log("✅ Default client created successfully");

      return res.status(200).json({
        success: true,
        client: defaultClient,
        isNewClient: true,
      });
    }

    // ========================================================================
    // CHECK AND RESET DAILY LIMIT
    // ========================================================================

    const client = clients[0];
    const now = new Date();
    const lastTime =
      client.dailyCalendarLimit?.lastTime || new Date(0);
    const currentCount = client.dailyCalendarLimit?.count || 0;

    // Constants
    const ONE_DAY_MS = 24 * 60 * 60 * 1000;
    const timeDiff = now - lastTime;
    const isDayPassed = timeDiff >= ONE_DAY_MS;

    console.log(
      `📊 Daily limit status: ${currentCount}/4 | Last reset: ${lastTime.toISOString()}`,
    );

    // Reset daily limit if 24 hours have passed and count > 0
    if (isDayPassed && currentCount > 0) {
      console.log(
        "🔄 24 hours passed, resetting daily calendar limit...",
      );

      const updatedClient = await Client.findByIdAndUpdate(
        client._id,
        {
          $set: {
            "dailyCalendarLimit.count": 0,
            "dailyCalendarLimit.lastTime": now,
          },
        },
        {
          new: true,
          runValidators: true,
        },
      );

      if (!updatedClient) {
        console.error("❌ Failed to reset daily limit");
        return res.status(500).json({
          success: false,
          error: "Failed to update client data",
        });
      }

      console.log("✅ Daily limit reset to 0");

      return res.status(200).json({
        success: true,
        client: updatedClient,
        limitReset: true,
      });
    }

    // ========================================================================
    // RETURN CLIENT DATA
    // ========================================================================

    return res.status(200).json({
      success: true,
      client: client,
      limitReset: false,
    });
  } catch (error) {
    // ========================================================================
    // ERROR HANDLING
    // ========================================================================

    console.error("❌ Error fetching client data:", error);

    // Handle specific MongoDB errors
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        error: "Invalid client data",
        details: Object.values(error.errors).map((e) => e.message),
      });
    }

    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        error: "Invalid data format",
      });
    }

    // Generic server error
    return res.status(500).json({
      success: false,
      error: "Failed to fetch client data",
      message:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
});

module.exports = router;
