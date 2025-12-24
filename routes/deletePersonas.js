const express = require("express");
const router = express.Router();
const Client = require("../models/Client");

// ============================================================================
// DELETE PERSONA ENDPOINT
// ============================================================================

/**
 * DELETE /personas/:id
 * Deletes a persona from the client's persona list
 * Also removes all associated posts and updates related data
 *
 * @route DELETE /personas/:id
 * @param {string} id - MongoDB ObjectId of the persona to delete
 * @returns {Object} 200 - Success response
 * @returns {Object} 400 - Invalid persona ID format
 * @returns {Object} 404 - Client or persona not found
 * @returns {Object} 500 - Server error
 */
router.delete("/personas/:id", async (req, res) => {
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

    console.log(`🔍 Attempting to delete persona with ID: ${id}`);

    // ========================================================================
    // FIND PERSONA TO DELETE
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

    const personaToDelete = client.personas[personaIndex];
    const personaName = personaToDelete.name;

    console.log(`📝 Found persona: ${personaName}`);

    // ========================================================================
    // CHECK IF PERSONA HAS POSTS
    // ========================================================================

    const personaPostsCount = personaToDelete.posts?.length || 0;

    if (personaPostsCount > 0) {
      console.log(
        `⚠️ Persona has ${personaPostsCount} associated posts`,
      );
    }

    // ========================================================================
    // DELETE PERSONA USING MONGODB OPERATOR
    // ========================================================================

    const updatedClient = await Client.findByIdAndUpdate(
      client._id,
      {
        $pull: { personas: { _id: id } },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updatedClient) {
      return res.status(500).json({
        success: false,
        error: "Failed to delete persona",
      });
    }

    console.log(`✅ Persona "${personaName}" deleted successfully`);

    // ========================================================================
    // SUCCESS RESPONSE
    // ========================================================================

    return res.status(200).json({
      success: true,
      message: "Persona deleted successfully",
      deletedPersona: {
        id: id,
        name: personaName,
        postsCount: personaPostsCount,
      },
    });
  } catch (error) {
    // ========================================================================
    // ERROR HANDLING
    // ========================================================================

    console.error("❌ Error deleting persona:", error);

    // Handle specific MongoDB errors
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        error: "Invalid persona ID format",
      });
    }

    // Generic server error
    return res.status(500).json({
      success: false,
      error: "Failed to delete persona",
      message:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
});

module.exports = router;
