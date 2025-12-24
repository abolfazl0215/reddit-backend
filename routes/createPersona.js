const express = require("express");
const router = express.Router();
const Client = require("../models/Client");

// ============================================================================
// CREATE PERSONA ENDPOINT
// ============================================================================

/**
 * POST /createPersona
 * Creates a new persona and adds it to the client's persona list
 * 
 * @route POST /createPersona
 * @body {string} name - Persona username
 * @body {string} subreddit - Target subreddit for the persona
 * @body {string} tone - Tone/personality style of the persona
 * @returns {Object} 201 - Success response with created persona
 * @returns {Object} 400 - Validation error
 * @returns {Object} 404 - Client not found
 * @returns {Object} 409 - Persona name already exists
 * @returns {Object} 500 - Server error
 */
router.post("/createPersona", async (req, res) => {
  try {
    const { name, subreddit, tone } = req.body;

    // ========================================================================
    // VALIDATION
    // ========================================================================
    
    // Check for required fields
    if (!name || !subreddit || !tone) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields: name, subreddit, and tone are required",
      });
    }

    // Validate field lengths
    const trimmedName = name.trim();
    const trimmedSubreddit = subreddit.trim();
    const trimmedTone = tone.trim();

    if (trimmedName.length === 0 || trimmedName.length > 50) {
      return res.status(400).json({
        success: false,
        error: "Name must be between 1 and 50 characters",
      });
    }

    if (trimmedSubreddit.length === 0 || trimmedSubreddit.length > 100) {
      return res.status(400).json({
        success: false,
        error: "Subreddit must be between 1 and 100 characters",
      });
    }

    if (trimmedTone.length === 0 || trimmedTone.length > 200) {
      return res.status(400).json({
        success: false,
        error: "Tone must be between 1 and 200 characters",
      });
    }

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

    console.log(`📝 Creating persona for client: ${client.name}`);

    // ========================================================================
    // CHECK FOR DUPLICATE PERSONA
    // ========================================================================
    
    const personaExists = client.personas?.some(
      (persona) => persona.name.toLowerCase() === trimmedName.toLowerCase()
    );

    if (personaExists) {
      return res.status(409).json({
        success: false,
        error: `Persona with name "${trimmedName}" already exists`,
      });
    }

    // ========================================================================
    // CREATE NEW PERSONA
    // ========================================================================
    
    const newPersona = {
      name: trimmedName,
      subreddit: trimmedSubreddit,
      tone: trimmedTone,
      posts: [],
      karma: 0,
      active: true,
      createdAt: new Date(),
    };

    // ========================================================================
    // UPDATE CLIENT WITH NEW PERSONA
    // ========================================================================
    
    const updatedClient = await Client.findByIdAndUpdate(
      client._id,
      { $push: { personas: newPersona } },
      { 
        new: true, 
        runValidators: true,
        lean: true 
      }
    );

    if (!updatedClient) {
      return res.status(500).json({
        success: false,
        error: "Failed to update client with new persona",
      });
    }

    console.log(`✅ Persona "${trimmedName}" created successfully`);

    // ========================================================================
    // SUCCESS RESPONSE
    // ========================================================================
    
    return res.status(201).json({
      success: true,
      message: "Persona created successfully",
      client: updatedClient,
      persona: newPersona,
    });

  } catch (error) {
    // ========================================================================
    // ERROR HANDLING
    // ========================================================================
    
    console.error("❌ Error creating persona:", error);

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
      error: "Failed to create persona",
      message: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

module.exports = router;