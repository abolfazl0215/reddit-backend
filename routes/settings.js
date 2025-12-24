const express = require("express");
const router = express.Router();
const Client = require("../models/Client");

// ============================================================================
// UPDATE CLIENT SETTINGS ENDPOINT
// ============================================================================

/**
 * POST /settings
 * Updates client configuration including name, info, target subreddits, and GPT queries
 *
 * @route POST /settings
 * @body {string} clientName - Client/company name
 * @body {string} clientInfo - Client/company description
 * @body {Array<string>} targetSubreddits - List of target subreddit names
 * @body {Array<string>} chatGptQueries - List of GPT query templates
 * @returns {Object} 200 - Success response with updated client
 * @returns {Object} 400 - Validation error
 * @returns {Object} 404 - Client not found
 * @returns {Object} 500 - Server error
 */
router.post("/settings", async (req, res) => {
  try {
    const {
      clientName,
      clientInfo,
      targetSubreddits,
      chatGptQueries,
    } = req.body;

    // ========================================================================
    // VALIDATION
    // ========================================================================

    // Validate required fields
    if (!clientName || clientName.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: "Client name is required",
      });
    }

    // Validate arrays
    if (!Array.isArray(targetSubreddits)) {
      return res.status(400).json({
        success: false,
        error: "targetSubreddits must be an array",
      });
    }

    if (!Array.isArray(chatGptQueries)) {
      return res.status(400).json({
        success: false,
        error: "chatGptQueries must be an array",
      });
    }

    // Validate array contents
    if (targetSubreddits.length === 0) {
      return res.status(400).json({
        success: false,
        error: "At least one target subreddit is required",
      });
    }

    if (chatGptQueries.length === 0) {
      return res.status(400).json({
        success: false,
        error: "At least one GPT query is required",
      });
    }

    // Clean and validate subreddit names
    const cleanedSubreddits = targetSubreddits
      .map((sub) => sub.trim())
      .filter((sub) => sub.length > 0);

    if (cleanedSubreddits.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Valid subreddit names are required",
      });
    }

    // Clean and validate GPT queries
    const cleanedQueries = chatGptQueries
      .map((query) => query.trim())
      .filter((query) => query.length > 0);

    if (cleanedQueries.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Valid GPT queries are required",
      });
    }

    console.log("📝 Updating client settings:", {
      clientName: clientName.trim(),
      clientInfo: clientInfo?.trim() || "N/A",
      subredditsCount: cleanedSubreddits.length,
      queriesCount: cleanedQueries.length,
    });

    // ========================================================================
    // FIND CLIENT
    // ========================================================================

    const client = await Client.findOne({});

    if (!client) {
      return res.status(404).json({
        success: false,
        error: "Client not found. Please create a client first.",
      });
    }

    // ========================================================================
    // UPDATE CLIENT SETTINGS
    // ========================================================================

    const updatedClient = await Client.findByIdAndUpdate(
      client._id,
      {
        $set: {
          name: clientName.trim(),
          info: clientInfo?.trim() || "",
          targetSubreddits: cleanedSubreddits,
          gptQueries: cleanedQueries,
        },
      },
      {
        new: true,
        runValidators: true,
        lean: true,
      },
    );

    if (!updatedClient) {
      return res.status(500).json({
        success: false,
        error: "Failed to update client settings",
      });
    }

    console.log("✅ Client settings updated successfully");

    // ========================================================================
    // SUCCESS RESPONSE
    // ========================================================================

    return res.status(200).json({
      success: true,
      message: "Settings updated successfully",
      client: updatedClient,
    });
  } catch (error) {
    // ========================================================================
    // ERROR HANDLING
    // ========================================================================

    console.error("❌ Error updating settings:", error);

    // Handle specific MongoDB errors
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        error: "Validation error",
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
      error: "Failed to update settings",
      message:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
});

module.exports = router;
