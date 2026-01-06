// Firebase 설정 - schoolyearsurvey 프로젝트
const firebaseConfig = {
    apiKey: "AIzaSyAGIxRwCvexfq0rHQPH_380wFMvR2oiYdQ",
    authDomain: "schoolyearsurvey.firebaseapp.com",
    projectId: "schoolyearsurvey",
    storageBucket: "schoolyearsurvey.firebasestorage.app",
    messagingSenderId: "902317528014",
    appId: "1:902317528014:web:49a2568463027f615d119f",
    measurementId: "G-32MKG6J4B5"
};

// Firebase 초기화 (compat 버전 사용)
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
