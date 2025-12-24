const mongoose = require("mongoose");

const clientSchema = new mongoose.Schema({
    name: { type: String, required: true },
    info: { type: String },
    targetSubreddits: [{ type: String }],
    gptQueries: [{ type: String }],
    totalUpvotes: { type: Number, default: 0 },
    engagedUsers: { type: Number, default: 0 },
    dailyCalendarLimit: {
      lastTime: { type: Date, default: new Date() },
      count: { type: Number },
    },
    posts: [
      {
        code: {
          type: Number,
          index: true,
          unique: true,
          required: true,
        },
        publishDate: Date,
        title: String,
        body: String,
        persona: String,
        subreddit: String,
        status: String,
        comments: [{ date: Date, body: String, persona: String }],
        upvotes: { type: Number, default: 0 },
      },
    ],
    personas: [
      {
        name: { type: String, required: true },
        active: { type: Boolean, default: true },
        subreddit: { type: String },
        tone: { type: String },
        posts: [{ type: Number }], // code of posts
        karma: { type: Number, default: 0 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    calendars: [
      {
        startDate: Date,
        endDate: Date,
        createdAt: { type: Date, default: Date.now },
        days: [{ date: Date, posts: [{ type: Number }] }],
      },
    ],
  });
  
  // Models
  const Client = mongoose.model("Client", clientSchema);
  module.exports = Client;