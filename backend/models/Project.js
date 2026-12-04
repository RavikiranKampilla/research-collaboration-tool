
const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        description: {
            type: String,
            required: true,
            maxlength: 3000
        },

        researchDomain: {
            type: String,
            required: true,
            trim: true
        },

        problemStatement: {
            type: String,
            default: ""
        },

        objectives: [{
            type: String,
            trim: true
        }],

        topics: [{
            type: String,
            trim: true
        }],

        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        members: [{
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            },
            role: {
                type: String,
                enum: ["teamLeader", "researcher", "professor"],
                default: "researcher"
            },
            joinedAt: {
                type: Date,
                default: Date.now
            }
        }],

        status: {
            type: String,
            enum: ["planning", "active", "completed", "onHold"],
            default: "planning"
        },

        visibility: {
            type: String,
            enum: ["private", "public"],
            default: "private"
        },

        startDate: Date,
        deadline: Date
    },
    {
        timestamps: true
    }
);

projectSchema.index({ owner: 1, createdAt: -1 });
projectSchema.index({ "members.user": 1 });

module.exports = mongoose.model("Project", projectSchema);
