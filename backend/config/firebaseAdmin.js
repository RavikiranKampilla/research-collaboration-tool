
const {
    initializeApp,
    applicationDefault,
    getApps
} = require("firebase-admin/app");

const projectId = process.env.FIREBASE_PROJECT_ID || "researchhub-13956";

const firebaseApp = getApps().length
    ? getApps()[0]
    : initializeApp({
        credential: applicationDefault(),
        projectId
    });

module.exports = firebaseApp;
