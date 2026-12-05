
const express = require("express");
const router = express.Router();

const {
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
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");
const profileImageUpload = require("../middleware/profileImageUpload");

// Registration and email/password login
router.post("/register", registerUser);
router.post("/login", loginUser);

// Email OTP verification
router.post("/login/verify-otp", verifyLoginOtp);
router.post("/login/resend-otp", resendLoginOtp);

// Google and GitHub authentication through Firebase
router.post("/firebase", firebaseLogin);

// Profile image routes
router.get("/profile/avatar/:fileId", getProfileAvatar);
router.post(
    "/profile/avatar",
    protect,
    profileImageUpload.single("avatar"),
    uploadProfileAvatar
);
router.delete("/profile/avatar", protect, removeProfileAvatar);

// Protected user routes
router.get("/me", protect, getMe);
router.put("/change-password", protect, changePassword);
router.put("/profile", protect, updateProfile);

// Publication management
router.post("/profile/publications", protect, addPublication);
router.delete(
    "/profile/publications/:publicationId",
    protect,
    deletePublication
);

module.exports = router;
