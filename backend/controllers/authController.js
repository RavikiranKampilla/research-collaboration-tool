const User = require("../models/User");
const bcrypt = require("bcryptjs");
const generateToken = require("../utils/generateToken");
const mongoose = require("mongoose");
const crypto = require("crypto");
const { Readable } = require("stream");
const { pipeline } = require("stream/promises");
const { getGridFS } = require("../config/gridfs");
const { getAuth } = require("firebase-admin/auth");
require("../config/firebaseAdmin");

// Email OTP helpers
const OTP_EXPIRY_MS = 5 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

const hashOtp = (otp) =>
    crypto.createHash("sha256").update(otp).digest("hex");

const sendLoginOtpEmail = async (user, otp) => {
    const { RESEND_API_KEY, RESEND_FROM_EMAIL } = process.env;

    if (!RESEND_API_KEY) {
        throw new Error("Resend is not configured. Add RESEND_API_KEY to the backend environment.");
    }

    // Resend's onboarding sender is for testing only. It can only deliver to
    // the email address associated with the Resend account until a domain is verified.
    const from = RESEND_FROM_EMAIL || "ResearchHub <onboarding@resend.dev>";

    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${RESEND_API_KEY}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            from,
            to: [user.email],
            subject: "Your ResearchHub sign-in verification code",
            text: `Hello ${user.name}, your ResearchHub verification code is ${otp}. It expires in 5 minutes. If you did not try to sign in, you can ignore this email.`,
            html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#202033"><h2>ResearchHub sign-in</h2><p>Hello ${String(user.name || "Researcher").replace(/[<>&\"]/g, "")},</p><p>Use this code to complete your sign-in:</p><div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:18px;background:#f3f0ff;border-radius:12px;text-align:center;color:#6636d9">${otp}</div><p>This code expires in 5 minutes. If you did not try to sign in, you can ignore this email.</p></div>`
        })
    });

    if (!response.ok) {
        const details = await response.text();
        console.error("Resend API error:", response.status, details);
        throw new Error(`Resend email request failed (${response.status}). Check the Resend API key, sender, and recipient restrictions.`);
    }

    return response.json();
};

const issueLoginOtp = async (user) => {
    const otp = crypto.randomInt(100000, 1000000).toString();
    user.loginOtpHash = hashOtp(otp);
    user.loginOtpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    user.loginOtpAttempts = 0;
    user.loginOtpLastSentAt = new Date();
    await user.save();
    try {
        await sendLoginOtpEmail(user, otp);
    } catch (error) {
        user.loginOtpHash = undefined;
        user.loginOtpExpiresAt = undefined;
        user.loginOtpAttempts = 0;
        user.loginOtpLastSentAt = undefined;
        await user.save();
        throw error;
    }
};

// Register user with the role selected on the registration form.
// Public registration supports researcher, teamLeader, and professor only.
const registerUser = async (req, res) => {
    try {
        const { name, email, password, institution, role } = req.body;

        if (!name || !email || !password || !institution) {
            return res.status(400).json({
                message: "Please fill in all required fields"
            });
        }

        if (typeof password !== "string" || password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters"
            });
        }

        const roleMap = {
            researcher: "researcher",
            "team leader": "teamLeader",
            teamleader: "teamLeader",
            professor: "professor"
        };

        const normalizedRole = roleMap[String(role || "").trim().toLowerCase()];

        if (!normalizedRole) {
            return res.status(400).json({
                message: "Please select a valid registration role."
            });
        }

        const normalizedEmail = String(email).toLowerCase().trim();
        const configuredAdminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();

        // The reserved initial-admin email must be verified by Google/GitHub OAuth.
        // Password registration does not verify mailbox ownership in this flow.
        if (configuredAdminEmail && normalizedEmail === configuredAdminEmail) {
            return res.status(400).json({
                message: "This email is reserved for the initial Admin account. Please continue using Google or GitHub sign-in with this verified email."
            });
        }

        const existingUser = await User.findOne({ email: normalizedEmail });

        if (existingUser) {
            return res.status(409).json({
                message: "Email is already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const user = await User.create({
            name: String(name).trim(),
            email: normalizedEmail,
            password: hashedPassword,
            institution: String(institution).trim(),
            role: normalizedRole
        });

        return res.status(201).json({
            message: "Registration successful",
            token: generateToken(user._id),
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                institution: user.institution || "",
                role: user.role
            }
        });
    } catch (error) {
        console.error("Registration error:", error.message);
        return res.status(500).json({
            message: "Unable to register user"
        });
    }
};

// Verify password, then send an email OTP. Do not issue a JWT at this stage.
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select("+password");
        if (!user || !user.password) {
            return res.status(401).json({ message: "Invalid email or password" });
        }
        if (!user.isActive) {
            return res.status(403).json({ message: "Your account is inactive" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        await issueLoginOtp(user);
        return res.json({
            requiresOtp: true,
            email: user.email,
            message: "A verification code has been sent to your email address."
        });
    } catch (error) {
        console.error("Login OTP error:", error.message);
        return res.status(500).json({ message: error.message || "Unable to send login verification code." });
    }
};

// Verify the email OTP and only then issue the normal JWT.
const verifyLoginOtp = async (req, res) => {
    try {
        const email = String(req.body.email || "").toLowerCase().trim();
        const otp = String(req.body.otp || "").trim();
        if (!email || !/^\d{6}$/.test(otp)) {
            return res.status(400).json({ message: "A valid email and 6-digit code are required." });
        }

        const user = await User.findOne({ email }).select("+loginOtpHash +loginOtpExpiresAt +loginOtpAttempts");
        if (!user || !user.isActive || !user.loginOtpHash) {
            return res.status(400).json({ message: "Your verification code is invalid or has expired. Please sign in again." });
        }
        if (!user.loginOtpExpiresAt || user.loginOtpExpiresAt.getTime() < Date.now()) {
            user.loginOtpHash = undefined;
            user.loginOtpExpiresAt = undefined;
            user.loginOtpAttempts = 0;
            await user.save();
            return res.status(400).json({ message: "Your verification code has expired. Please sign in again." });
        }
        if ((user.loginOtpAttempts || 0) >= OTP_MAX_ATTEMPTS) {
            return res.status(429).json({ message: "Too many incorrect attempts. Request a new verification code." });
        }

        if (hashOtp(otp) !== user.loginOtpHash) {
            user.loginOtpAttempts = (user.loginOtpAttempts || 0) + 1;
            await user.save();
            return res.status(400).json({ message: "Incorrect verification code." });
        }

        user.loginOtpHash = undefined;
        user.loginOtpExpiresAt = undefined;
        user.loginOtpAttempts = 0;
        user.loginOtpLastSentAt = undefined;
        await user.save();

        return res.json({
            message: "Login successful",
            token: generateToken(user._id),
            user: { id: user._id, name: user.name, email: user.email, role: user.role, institution: user.institution || "" }
        });
    } catch (error) {
        console.error("Verify login OTP error:", error.message);
        return res.status(500).json({ message: "Unable to verify login code." });
    }
};

// Resend a login OTP with a server-enforced cooldown.
const resendLoginOtp = async (req, res) => {
    try {
        const email = String(req.body.email || "").toLowerCase().trim();
        if (!email) return res.status(400).json({ message: "Email is required." });

        const user = await User.findOne({ email }).select("+loginOtpLastSentAt");
        if (!user || !user.isActive) {
            return res.status(404).json({ message: "Login verification could not be continued. Please sign in again." });
        }

        if (user.loginOtpLastSentAt && Date.now() - user.loginOtpLastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
            return res.status(429).json({ message: "Please wait before requesting another code." });
        }

        await issueLoginOtp(user);
        return res.json({ message: "A new verification code has been sent." });
    } catch (error) {
        console.error("Resend login OTP error:", error.message);
        return res.status(500).json({ message: error.message || "Unable to resend verification code." });
    }
};


// Verify GitHub OAuth access token against GitHub itself. The returned GitHub
// account ID must match the identity embedded in the verified Firebase token.
const verifyGitHubIdentity = async (accessToken, decodedToken) => {
    if (!accessToken || typeof accessToken !== "string") {
        throw new Error("GitHub access token is required.");
    }

    const headers = {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "ResearchHub"
    };

    const userResponse = await fetch("https://api.github.com/user", { headers });
    if (!userResponse.ok) {
        throw new Error("Unable to verify the GitHub account.");
    }
    const githubUser = await userResponse.json();

    const emailResponse = await fetch("https://api.github.com/user/emails", { headers });
    if (!emailResponse.ok) {
        throw new Error("Unable to verify the GitHub email address.");
    }
    const githubEmails = await emailResponse.json();
    const verifiedPrimaryEmail = Array.isArray(githubEmails)
        ? githubEmails.find(item => item.primary === true && item.verified === true)
        : null;

    const firebaseGithubIds = decodedToken.firebase?.identities?.["github.com"] || [];
    const githubIdMatches = firebaseGithubIds.some(id => String(id) === String(githubUser.id));

    if (!githubIdMatches || !verifiedPrimaryEmail?.email) {
        throw new Error("The GitHub account or its primary email could not be verified.");
    }

    return {
        id: String(githubUser.id),
        email: String(verifiedPrimaryEmail.email).toLowerCase().trim(),
        name: String(githubUser.name || githubUser.login || "Researcher").trim()
    };
};

// Verify Firebase sign-in, verify the GitHub email directly when applicable,
// then send the existing ResearchHub email OTP. No ResearchHub JWT is issued here.
const firebaseLogin = async (req, res) => {
    try {
        const { idToken, githubAccessToken, role } = req.body;
        if (!idToken || typeof idToken !== "string") {
            return res.status(400).json({ message: "Firebase ID token is required." });
        }

        const decoded = await getAuth().verifyIdToken(idToken, true);
        const provider = decoded.firebase?.sign_in_provider;
        let email = "";
        let displayName = String(decoded.name || "Researcher").trim().slice(0, 100);
        let providerFields = {};

        if (provider === "google.com") {
            email = String(decoded.email || "").toLowerCase().trim();
            if (!email || decoded.email_verified !== true) {
                return res.status(401).json({ message: "Please use a Google account with a verified email address." });
            }
            providerFields = { googleId: decoded.uid };
        } else if (provider === "github.com") {
            const githubIdentity = await verifyGitHubIdentity(githubAccessToken, decoded);
            email = githubIdentity.email;
            displayName = githubIdentity.name.slice(0, 100);
            providerFields = { githubId: githubIdentity.id };

            // Ensure the verified GitHub email is the email associated with this
            // Firebase sign-in, preventing a token/email mismatch.
            const firebaseEmail = String(decoded.email || "").toLowerCase().trim();
            if (firebaseEmail && firebaseEmail !== email) {
                throw new Error("The verified GitHub email does not match the Firebase account email.");
            }
        } else {
            return res.status(401).json({ message: "Please sign in using Google or GitHub." });
        }

        const configuredAdminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
        const isInitialAdminEmail = Boolean(configuredAdminEmail && email === configuredAdminEmail);

        let user = await User.findOne({ email });
        if (user && !user.isActive) {
            return res.status(403).json({ message: "Your account is inactive." });
        }

        if (!user) {
            let normalizedSocialRole;

            if (isInitialAdminEmail) {
                // This email is only granted Admin after its ownership has been
                // verified by the OAuth provider above.
                normalizedSocialRole = "admin";
            } else {
                // Other first-time social accounts choose from public roles only.
                const socialRoleMap = {
                    researcher: "researcher",
                    "team leader": "teamLeader",
                    teamleader: "teamLeader",
                    professor: "professor"
                };
                normalizedSocialRole = socialRoleMap[String(role || "").trim().toLowerCase()];

                if (!normalizedSocialRole) {
                    return res.status(200).json({
                        requiresRoleSelection: true,
                        requiresOtp: false,
                        email,
                        provider: provider === "google.com" ? "google" : "github",
                        message: "Please choose your ResearchHub role to continue."
                    });
                }
            }

            user = await User.create({
                name: displayName || email.split("@")[0],
                email,
                role: normalizedSocialRole,
                isEmailVerified: true,
                ...providerFields
            });
        } else {
            // Link the verified provider. The configured initial Admin email is
            // promoted automatically; other existing users retain their saved role.
            let changed = false;
            if (provider === "google.com" && !user.googleId) {
                user.googleId = decoded.uid;
                changed = true;
            }
            if (provider === "github.com" && !user.githubId) {
                user.githubId = providerFields.githubId;
                changed = true;
            }
            if (isInitialAdminEmail && user.role !== "admin") {
                user.role = "admin";
                changed = true;
            }
            if (changed) await user.save();
        }

        try {
            await issueLoginOtp(user);
        } catch (emailError) {
            console.error("Firebase login email OTP error:", emailError.message);
            return res.status(503).json({
                message: "Your account was authenticated, but the verification email could not be sent. Please try again later."
            });
        }

        return res.status(200).json({
            requiresOtp: true,
            email: user.email,
            provider: provider === "google.com" ? "google" : "github",
            message: "A verification code has been sent to your email address."
        });
    } catch (error) {
        console.error("Firebase login error:", error.message);
        return res.status(401).json({
            message: error.message || "Google/GitHub authentication failed. Please try again."
        });
    }
};

// Return profile fields in the shape expected by the frontend.
const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        const profileImage = user.profileImage
            ? `${req.protocol}://${req.get("host")}/api/auth/profile/avatar/${user.profileImage}`
            : "";

        return res.json({
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                academicRole: user.academicRole || user.role,
                institution: user.institution || "",
                department: user.department || "",
                location: user.location || "",
                bio: user.bio || "",
                education: (user.qualifications || []).map(q =>
                    [q.degree, q.institution, q.year].filter(Boolean).join(" · ")
                ).join("\n"),
                qualifications: user.qualifications || [],
                researchInterests: user.researchInterests || [],
                expertise: user.expertise || [],
                profileImage,
                avatarUrl: profileImage,
                publications: (user.publications || []).map(p => ({
                    id: p._id,
                    title: p.title || "",
                    journal: p.journal || "",
                    year: p.year || 0,
                    type: p.type || "Journal Article",
                    doi: p.doi || "",
                    citations: p.citations || 0,
                    link: p.link || ""
                })),
                createdAt: user.createdAt,
                updatedAt: user.updatedAt
            }
        });
    } catch (error) {
        console.error("Get profile error:", error.message);
        return res.status(500).json({ message: "Unable to fetch profile" });
    }
};

// Update editable profile fields. Email and account role are intentionally not editable here.
const updateProfile = async (req, res) => {
    try {
        const allowed = ["name", "institution", "department", "academicRole", "bio", "location", "researchInterests", "expertise"];
        const updates = {};

        for (const field of allowed) {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        }

        // The profile form exposes education as one text field, while the User
        // schema stores qualifications as structured subdocuments.
        if (req.body.education !== undefined) {
            const degree = String(req.body.education || "").trim();
            updates.qualifications = degree
                ? [{ degree, institution: String(req.body.institution || "").trim() }]
                : [];
        }

        if (updates.name !== undefined && (!String(updates.name).trim() || String(updates.name).length > 100)) {
            return res.status(400).json({ message: "Name is required and must be 100 characters or fewer." });
        }

        for (const field of ["researchInterests", "expertise"]) {
            if (updates[field] !== undefined && (!Array.isArray(updates[field]) || !updates[field].every(v => typeof v === "string"))) {
                return res.status(400).json({ message: `${field} must be an array of strings.` });
            }
        }

        const user = await User.findByIdAndUpdate(
            req.user.id,
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!user) return res.status(404).json({ message: "User not found" });
        return res.json({ message: "Profile updated successfully", user });
    } catch (error) {
        console.error("Update profile error:", error.message);
        return res.status(500).json({ message: "Unable to update profile" });
    }
};

// Upload profile image into the existing GridFS bucket.
const uploadProfileAvatar = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: "Please select an image." });

        const bucket = getGridFS();
        const uploadStream = bucket.openUploadStream(
            `profile-${req.user.id}-${Date.now()}-${req.file.originalname}`,
            {
                contentType: req.file.mimetype,
                metadata: { fileType: "profileAvatar", userId: new mongoose.Types.ObjectId(req.user.id) }
            }
        );

        await pipeline(Readable.from(req.file.buffer), uploadStream);

        const oldUser = await User.findById(req.user.id);
        if (!oldUser) {
            await bucket.delete(uploadStream.id).catch(() => {});
            return res.status(404).json({ message: "User not found" });
        }

        const oldImageId = oldUser.profileImage;
        oldUser.profileImage = uploadStream.id.toString();
        await oldUser.save();

        if (oldImageId && mongoose.Types.ObjectId.isValid(oldImageId)) {
            await bucket.delete(new mongoose.Types.ObjectId(oldImageId)).catch(() => {});
        }

        const avatarUrl = `${req.protocol}://${req.get("host")}/api/auth/profile/avatar/${uploadStream.id}`;
        return res.status(201).json({
            message: "Profile picture updated successfully",
            user: { id: oldUser._id, name: oldUser.name, email: oldUser.email, role: oldUser.role, profileImage: oldUser.profileImage, avatarUrl }
        });
    } catch (error) {
        console.error("Profile avatar upload error:", error.message);
        return res.status(500).json({ message: "Unable to upload profile picture" });
    }
};

// Public image URL contains an unguessable GridFS ObjectId; profile API itself remains protected.
const getProfileAvatar = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.fileId)) {
            return res.status(400).json({ message: "Invalid image ID." });
        }
        const bucket = getGridFS();
        const id = new mongoose.Types.ObjectId(req.params.fileId);
        const file = (await bucket.find({ _id: id }).toArray())[0];

        if (!file || file.metadata?.fileType !== "profileAvatar") {
            return res.status(404).json({ message: "Profile image not found." });
        }

        res.set("Content-Type", file.contentType || "application/octet-stream");
        res.set("Cache-Control", "public, max-age=3600");
        return bucket.openDownloadStream(id).on("error", () => {
            if (!res.headersSent) res.status(404).end();
        }).pipe(res);
    } catch (error) {
        console.error("Get profile avatar error:", error.message);
        return res.status(500).json({ message: "Unable to load profile picture." });
    }
};

// Add a publication. Mongoose creates a stable subdocument _id.
const addPublication = async (req, res) => {
    try {
        const {
            title,
            journal = "",
            year,
            link = "",
            type = "Journal Article",
            doi = "",
            citations = 0
        } = req.body;
        if (!title || !String(title).trim()) {
            return res.status(400).json({ message: "Publication title is required." });
        }

        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        user.publications.push({
            title: String(title).trim(),
            journal: String(journal),
            year: year ? Number(year) : undefined,
            link: String(link),
            type: String(type),
            doi: String(doi),
            citations: Math.max(0, Number(citations) || 0)
        });
        await user.save();

        return res.status(201).json({
            message: "Publication added successfully",
            user,
            publication: user.publications[user.publications.length - 1]
        });
    } catch (error) {
        console.error("Add publication error:", error.message);
        return res.status(500).json({ message: "Unable to add publication" });
    }
};

// Delete only a publication owned by the authenticated user.
const deletePublication = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        const publication = user.publications.id(req.params.publicationId);
        if (!publication) return res.status(404).json({ message: "Publication not found" });

        publication.deleteOne();
        await user.save();

        return res.json({ message: "Publication deleted successfully", user });
    } catch (error) {
        console.error("Delete publication error:", error.message);
        return res.status(500).json({ message: "Unable to delete publication" });
    }
};


// Remove the authenticated user's profile image from GridFS and clear the user field.
const removeProfileAvatar = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        const oldImageId = user.profileImage;
        user.profileImage = "";
        await user.save();

        if (oldImageId && mongoose.Types.ObjectId.isValid(oldImageId)) {
            const bucket = getGridFS();
            await bucket.delete(new mongoose.Types.ObjectId(oldImageId)).catch(error => {
                // The user record is already cleared; a missing GridFS file is harmless.
                console.warn("Unable to delete old profile image from GridFS:", error.message);
            });
        }

        return res.json({
            message: "Profile picture removed successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                institution: user.institution || "",
                department: user.department || "",
                location: user.location || "",
                bio: user.bio || "",
                qualifications: user.qualifications || [],
                researchInterests: user.researchInterests || [],
                expertise: user.expertise || [],
                profileImage: "",
                avatarUrl: "",
                publications: (user.publications || []).map(p => ({
                    id: p._id,
                    title: p.title || "",
                    journal: p.journal || "",
                    year: p.year || 0,
                    link: p.link || "",
                    citations: 0
                }))
            }
        });
    } catch (error) {
        console.error("Remove profile avatar error:", error.message);
        return res.status(500).json({ message: "Unable to remove profile picture" });
    }
};


// Change password for the authenticated user.
const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: "Current password and new password are required."
            });
        }

        if (typeof newPassword !== "string" || newPassword.length < 8) {
            return res.status(400).json({
                message: "New password must contain at least 8 characters."
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                message: "New password must be different from your current password."
            });
        }

        const user = await User.findById(req.user.id).select("+password");
        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        if (!user.password) {
            return res.status(400).json({
                message: "This account does not have a password set. Use your sign-in provider."
            });
        }

        const isCurrentPasswordValid = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isCurrentPasswordValid) {
            return res.status(401).json({
                message: "Current password is incorrect."
            });
        }

        user.password = await bcrypt.hash(newPassword, 12);
        await user.save();

        return res.json({ message: "Password changed successfully." });
    } catch (error) {
        console.error("Change password error:", error.message);
        return res.status(500).json({
            message: "Unable to change password."
        });
    }
};

module.exports = {
    registerUser,
    loginUser,
    verifyLoginOtp,
    resendLoginOtp,
    firebaseLogin,
    getMe,
    updateProfile,
    uploadProfileAvatar,
    getProfileAvatar,
    removeProfileAvatar,
    addPublication,
    deletePublication,
    changePassword
};
