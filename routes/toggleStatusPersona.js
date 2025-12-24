const express = require("express");
const router = express.Router();
const Client = require("../models/Client");

// ============================================================================
// TOGGLE PERSONA STATUS ENDPOINT
// ============================================================================

/**
 * POST /toggleStatusPersona/:id
 * Toggles the active/inactive status of a persona
 *
 * @route POST /toggleStatusPersona/:id
 * @param {string} id - MongoDB ObjectId of the persona to toggle
 * @returns {Object} 200 - Success response with updated status
 * @returns {Object} 400 - Invalid persona ID format
 * @returns {Object} 404 - Client or persona not found
 * @returns {Object} 500 - Server error
 */
router.post("/toggleStatusPersona/:id", async (req, res) => {
  try {
    const { id } = req.params;

    // ========================================================================
    // VALIDATION
    // ========================================================================

    // Validate ObjectId format
    if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        error: "Invalid persona ID format",
      });
    }

    // ========================================================================
    // FIND CLIENT
    // ========================================================================

    const client = await Client.findOne({});

    if (!client) {
      return res.status(404).json({
        success: false,
        error: "Client not found",
      });
    }

    // ========================================================================
    // FIND AND TOGGLE PERSONA STATUS
    // ========================================================================

    const personaIndex = client.personas.findIndex(
      (p) => p._id.toString() === id,
    );

    if (personaIndex === -1) {
      return res.status(404).json({
        success: false,
        error: "Persona not found",
      });
    }

    const persona = client.personas[personaIndex];
    const previousStatus = persona.active;
    const newStatus = !previousStatus;

    console.log(
      `🔄 Toggling persona "${persona.name}" from ${
        previousStatus ? "active" : "inactive"
      } to ${newStatus ? "active" : "inactive"}`,
    );

    // ========================================================================
    // UPDATE PERSONA STATUS USING MONGODB OPERATOR
    // ========================================================================

    const updatedClient = await Client.findByIdAndUpdate(
      client._id,
      {
        $set: {
          [`personas.${personaIndex}.active`]: newStatus,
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
        error: "Failed to update persona status",
      });
    }

    console.log(
      `✅ Persona "${persona.name}" ${
        newStatus ? "activated" : "deactivated"
      } successfully`,
    );

    // ========================================================================
    // SUCCESS RESPONSE
    // ========================================================================

    return res.status(200).json({
      success: true,
      message: `Persona ${
        newStatus ? "activated" : "deactivated"
      } successfully`,
      persona: {
        id: id,
        name: persona.name,
        active: newStatus,
        previousStatus: previousStatus,
      },
    });
  } catch (error) {
    // ========================================================================
    // ERROR HANDLING
    // ========================================================================

    console.error("❌ Error toggling persona status:", error);

    // Handle specific MongoDB errors
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        error: "Invalid persona ID format",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        error: "Validation error",
        details: Object.values(error.errors).map((e) => e.message),
      });
    }

    // Generic server error
    return res.status(500).json({
      success: false,
      error: "Failed to toggle persona status",
      message:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
});

module.exports = router;
