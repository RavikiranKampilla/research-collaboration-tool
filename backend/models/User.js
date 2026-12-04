
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            select: false
        },

        googleId: {
            type: String,
            sparse: true
        },

        role: {
            type: String,
            enum: ["researcher", "teamLeader", "professor", "admin"],
            default: "researcher"
        },

        profileImage: {
            type: String,
            default: ""
        },

        institution: {
            type: String,
            default: ""
        },

        department: {
            type: String,
            default: ""
        },

        researchInterests: [{
            type: String,
            trim: true
        }],

        expertise: [{
            type: String,
            trim: true
        }],

        qualifications: [{
            degree: String,
            institution: String,
            year: Number
        }],

        publications: [{
            title: String,
            journal: String,
            year: Number,
            link: String
        }],

        isEmailVerified: {
            type: Boolean,
            default: false
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("User", userSchema);
