/* ============================================
   학년말 설문 - 우리 반 이야기 앱 로직
   ============================================ */

// 전체 질문 리스트 (19개 - 모드 구분 없이 순차 진행)
const QUESTIONS = [
    // 모드 1: 우리 반 시상식 (객관식 - 막대그래프) - 10문항
    { id: 1, text: "분위기 메이커 🎉", type: "choice", category: "awards" },
    { id: 2, text: "운동장 마스터 ⚽", type: "choice", category: "awards" },
    { id: 3, text: "걸어 다니는 백과사전 📚", type: "choice", category: "awards" },
    { id: 4, text: "맛있게 먹기 장인 🍽️", type: "choice", category: "awards" },
    { id: 5, text: "리액션 왕 😆", type: "choice", category: "awards" },
    { id: 6, text: "반전 매력 소유자 ✨", type: "choice", category: "awards" },
    { id: 7, text: "무인도 생존 전문가 🏝️", type: "choice", category: "awards" },
    { id: 8, text: "패션 리더 👗", type: "choice", category: "awards" },
    { id: 9, text: "유튜브 데뷔 예감 🎬", type: "choice", category: "awards" },
    { id: 10, text: "친절 끝판왕 💖", type: "choice", category: "awards" },

    // 모드 2: 선생님 예상 vs 실제 (10점 척도) - 5문항
    { id: 11, text: "첫인상 무서움 정도 😨", type: "score", category: "teacher" },
    { id: 12, text: "실제 무서움 정도 😅", type: "score", category: "teacher" },
    { id: 13, text: "선생님의 재미있음 정도 🤣", type: "score", category: "teacher" },
    { id: 14, text: "선생님의 에너지 ⚡", type: "score", category: "teacher" },
    { id: 15, text: "선생님의 친절 정도 💕", type: "score", category: "teacher" },

    // 모드 3: 올해의 추억 & 기타 (주관식 - 워드클라우드) - 4문항
    { id: 16, text: "가장 재미있었던 활동 🎈", type: "text", category: "memories" },
    { id: 17, text: "급식 최애 메뉴 🍱", type: "text", category: "memories" },
    { id: 18, text: "우리 반을 한 줄로 정의하면? 💬", type: "text", category: "memories" },
    { id: 19, text: "선생님께 드리는 별명 🏷️", type: "text", category: "memories" },

    // 마지막 질문
    { id: 20, text: "선생님께 드리고 싶은 말 💌", type: "longtext", category: "final" }
];

// 타입 라벨
const TYPE_LABELS = {
    choice: "📊 객관식",
    score: "📈 점수",
    text: "💬 주관식",
    longtext: "📝 긴 글"
};

// 현재 상태
let currentQuestionIndex = 0;
let selectedAnswer = null;
let chartInstance = null;
let unsubscribeSession = null;
let unsubscribeResponses = null;

// ============================================
// 교사 페이지 함수들
// ============================================

function initTeacherPage() {
    renderQuestionList();
    listenToSession();
    listenToResponses();
}

// PDF 내보내기 (인쇄 다이얼로그 사용)
async function exportToPDF() {
    try {
        // 모든 응답 데이터 가져오기
        const snapshot = await db.collection('responses').orderBy('questionIndex').get();
        const allResponses = snapshot.docs.map(doc => doc.data());

        if (allResponses.length === 0) {
            alert('아직 응답 데이터가 없습니다!');
            return;
        }

        // 질문별로 응답 그룹화
        const groupedResponses = {};
        allResponses.forEach(r => {
            if (!groupedResponses[r.questionIndex]) {
                groupedResponses[r.questionIndex] = [];
            }
            groupedResponses[r.questionIndex].push(r);
        });

        // HTML 리포트 생성
        let reportHTML = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>학년말 설문 결과 리포트</title>
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap');
                    body { font-family: 'Noto Sans KR', sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
                    h1 { text-align: center; color: #6366f1; border-bottom: 3px solid #6366f1; padding-bottom: 16px; }
                    h2 { color: #374151; margin-top: 32px; border-left: 4px solid #6366f1; padding-left: 12px; }
                    .question-section { margin-bottom: 32px; page-break-inside: avoid; }
                    .response-item { background: #f9fafb; padding: 12px 16px; border-radius: 8px; margin: 8px 0; }
                    .response-item .name { font-weight: 700; color: #6366f1; }
                    .response-item .answer { margin: 4px 0; }
                    .response-item .reason { color: #6b7280; font-size: 0.9rem; }
                    .stats { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 16px; border-radius: 12px; text-align: center; margin: 16px 0; }
                    .stats .value { font-size: 2rem; font-weight: 900; }
                    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
                    th, td { border: 1px solid #e5e7eb; padding: 8px 12px; text-align: left; }
                    th { background: #f3f4f6; }
                    @media print { body { padding: 20px; } h1 { font-size: 1.5rem; } }
                </style>
            </head>
            <body>
                <h1>🎓 우리 반 이야기 - 설문 결과 리포트</h1>
                <p style="text-align:center; color:#6b7280;">생성일: ${new Date().toLocaleString('ko-KR')}</p>
        `;

        // 각 질문별 결과 추가
        QUESTIONS.forEach((q, idx) => {
            const responses = groupedResponses[idx] || [];

            reportHTML += `
                <div class="question-section">
                    <h2>${idx + 1}. ${q.text}</h2>
            `;

            if (responses.length === 0) {
                reportHTML += '<p style="color:#6b7280;">응답 없음</p>';
            } else if (q.type === 'choice') {
                // 객관식: 투표 집계
                const counts = {};
                responses.forEach(r => {
                    counts[r.answer] = (counts[r.answer] || 0) + 1;
                });
                const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);

                reportHTML += '<table><tr><th>이름</th><th>투표 수</th></tr>';
                sorted.forEach(([name, count]) => {
                    reportHTML += `<tr><td>${name}</td><td>${count}표</td></tr>`;
                });
                reportHTML += '</table>';

                // 상세 이유
                reportHTML += '<h4 style="margin-top:16px; color:#374151;">📝 선택 이유</h4>';
                responses.forEach(r => {
                    reportHTML += `
                        <div class="response-item">
                            <span class="name">${r.studentName}</span> → ${r.answer}
                            <div class="reason">"${r.reason || '(이유 없음)'}"</div>
                        </div>
                    `;
                });

            } else if (q.type === 'score') {
                // 점수: 평균 및 상세
                const total = responses.reduce((sum, r) => sum + r.score, 0);
                const average = (total / responses.length).toFixed(1);

                reportHTML += `<div class="stats"><div class="value">${average}점</div><div>전체 평균</div></div>`;

                responses.forEach(r => {
                    reportHTML += `
                        <div class="response-item">
                            <span class="name">${r.studentName}</span>: <strong>${r.score}점</strong>
                            <div class="reason">"${r.reason || '(이유 없음)'}"</div>
                        </div>
                    `;
                });

            } else if (q.type === 'text' || q.type === 'longtext') {
                // 주관식
                responses.forEach(r => {
                    reportHTML += `
                        <div class="response-item">
                            <span class="name">${r.studentName}</span>
                            <div class="answer">"${r.text}"</div>
                            ${q.type !== 'longtext' ? `<div class="reason">이유: ${r.reason || '(없음)'}</div>` : ''}
                        </div>
                    `;
                });
            }

            reportHTML += '</div>';
        });

        reportHTML += `
            </body>
            </html>
        `;

        // 새 창에서 리포트 열고 인쇄
        const printWindow = window.open('', '_blank');
        printWindow.document.write(reportHTML);
        printWindow.document.close();

        // 잠시 후 인쇄 다이얼로그 열기
        setTimeout(() => {
            printWindow.print();
        }, 500);

    } catch (error) {
        console.error('Export error:', error);
        alert('내보내기 중 오류가 발생했습니다.');
    }
}

function renderQuestionList() {
    const container = document.getElementById('questionList');
    container.innerHTML = QUESTIONS.map((q, idx) => `
        <div class="question-item ${idx === 0 ? 'active' : ''}" 
             data-index="${idx}" 
             onclick="selectQuestion(${idx})">
            <span class="q-number">${idx + 1}</span>
            <span class="q-title">${q.text}</span>
            <span class="q-type">${TYPE_LABELS[q.type]}</span>
        </div>
    `).join('');
}

function selectQuestion(index) {
    currentQuestionIndex = index;

    // UI 업데이트
    document.querySelectorAll('.question-item').forEach((item, idx) => {
        item.classList.toggle('active', idx === index);
    });

    const question = QUESTIONS[index];
    document.getElementById('currentQuestionTitle').textContent = question.text;
    document.getElementById('questionTypeBadge').textContent = TYPE_LABELS[question.type];
}

function saveStudentList() {
    const input = document.getElementById('studentListInput').value;
    const names = input.split(',').map(n => n.trim()).filter(n => n.length > 0);

    if (names.length < 2) {
        alert('최소 2명 이상의 이름을 입력해주세요!');
        return;
    }

    db.collection('sessions').doc('current').set({
        studentChoices: names,
        currentQuestion: currentQuestionIndex,
        status: 'waiting',
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true })
        .then(() => {
            alert(`${names.length}명의 명단이 저장되었습니다!`);
        })
        .catch(err => {
            console.error('Error saving student list:', err);
            alert('저장 중 오류가 발생했습니다.');
        });
}

function startQuestion() {
    const question = QUESTIONS[currentQuestionIndex];

    db.collection('sessions').doc('current').set({
        currentQuestion: currentQuestionIndex,
        status: 'active',
        questionType: question.type,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true })
        .then(() => {
            document.getElementById('startBtn').disabled = true;
            document.getElementById('stopBtn').disabled = false;
            document.getElementById('sessionStatus').textContent = '🟢 질문 진행 중';

            // 결과 영역 초기화
            document.getElementById('resultContent').innerHTML = `
            <div class="waiting-message">
                <div class="icon">📝</div>
                <p>학생들의 응답을 기다리는 중...</p>
            </div>
        `;
        });
}

function showResults() {
    db.collection('sessions').doc('current').update({
        status: 'completed'
    })
        .then(() => {
            document.getElementById('stopBtn').disabled = true;
            document.getElementById('nextBtn').disabled = false;
            document.getElementById('sessionStatus').textContent = '✅ 결과 표시 중';

            // 결과 시각화
            visualizeResults();
        });
}

function nextQuestion() {
    if (currentQuestionIndex < QUESTIONS.length - 1) {
        // 현재 질문 완료 표시
        document.querySelectorAll('.question-item')[currentQuestionIndex].classList.add('completed');

        currentQuestionIndex++;
        selectQuestion(currentQuestionIndex);

        // 버튼 상태 초기화
        document.getElementById('startBtn').disabled = false;
        document.getElementById('stopBtn').disabled = true;
        document.getElementById('nextBtn').disabled = true;
        document.getElementById('sessionStatus').textContent = '⏳ 다음 질문 준비';
        document.getElementById('responseCount').textContent = '0';

        // 결과 영역 초기화
        document.getElementById('resultContent').innerHTML = `
            <div class="waiting-message">
                <div class="icon">📋</div>
                <p>시작 버튼을 눌러주세요</p>
            </div>
        `;
    } else {
        alert('🎉 모든 질문이 완료되었습니다!');
    }
}

function resetSession() {
    if (!confirm('정말 전체 초기화하시겠습니까? 모든 응답 데이터가 삭제됩니다.')) {
        return;
    }

    // Firestore 데이터 삭제
    const batch = db.batch();

    // 응답 삭제
    db.collection('responses').get().then(snapshot => {
        snapshot.docs.forEach(doc => {
            batch.delete(doc.ref);
        });

        // 세션 초기화
        batch.set(db.collection('sessions').doc('current'), {
            currentQuestion: 0,
            status: 'waiting',
            studentChoices: [],
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        return batch.commit();
    })
        .then(() => {
            currentQuestionIndex = 0;
            selectQuestion(0);

            // UI 초기화
            document.querySelectorAll('.question-item').forEach(item => {
                item.classList.remove('completed');
            });
            document.getElementById('startBtn').disabled = false;
            document.getElementById('stopBtn').disabled = true;
            document.getElementById('nextBtn').disabled = true;
            document.getElementById('sessionStatus').textContent = '🔄 초기화 완료';
            document.getElementById('responseCount').textContent = '0';
            document.getElementById('resultContent').innerHTML = `
            <div class="waiting-message">
                <div class="icon">📋</div>
                <p>질문을 시작하면 여기에 결과가 표시됩니다</p>
            </div>
        `;

            alert('초기화가 완료되었습니다.');
        });
}

function listenToSession() {
    unsubscribeSession = db.collection('sessions').doc('current')
        .onSnapshot(doc => {
            if (doc.exists) {
                const data = doc.data();
                if (data.studentChoices) {
                    document.getElementById('studentListInput').value = data.studentChoices.join(', ');
                }
            }
        });
}

function listenToResponses() {
    // 현재 질문에 대한 응답 수 실시간 업데이트
    unsubscribeResponses = db.collection('responses')
        .onSnapshot(snapshot => {
            const currentResponses = snapshot.docs.filter(doc =>
                doc.data().questionIndex === currentQuestionIndex
            );
            document.getElementById('responseCount').textContent = currentResponses.length;
        });
}

function visualizeResults() {
    const question = QUESTIONS[currentQuestionIndex];
    const container = document.getElementById('resultContent');

    db.collection('responses')
        .where('questionIndex', '==', currentQuestionIndex)
        .get()
        .then(snapshot => {
            const responses = snapshot.docs.map(doc => doc.data());

            if (responses.length === 0) {
                container.innerHTML = `
                    <div class="waiting-message">
                        <div class="icon">😅</div>
                        <p>아직 응답이 없습니다</p>
                    </div>
                `;
                return;
            }

            switch (question.type) {
                case 'choice':
                    renderBarChart(responses, container);
                    break;
                case 'score':
                    renderScoreList(responses, container);
                    break;
                case 'text':
                    renderWordCloud(responses, container);
                    break;
                case 'longtext':
                    renderLongTextList(responses, container);
                    break;
            }
        });
}

function renderBarChart(responses, container) {
    // 투표 집계 및 이유 저장
    const counts = {};
    const reasonsByAnswer = {};
    responses.forEach(r => {
        counts[r.answer] = (counts[r.answer] || 0) + 1;
        if (!reasonsByAnswer[r.answer]) reasonsByAnswer[r.answer] = [];
        reasonsByAnswer[r.answer].push({ name: r.studentName, reason: r.reason || '' });
    });

    // 정렬 (투표 수 내림차순)
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const labels = sorted.map(([name]) => name);
    const data = sorted.map(([, count]) => count);

    // 그라데이션 색상 팔레트
    const gradientColors = [
        ['#667eea', '#764ba2'],
        ['#f093fb', '#f5576c'],
        ['#4facfe', '#00f2fe'],
        ['#43e97b', '#38f9d7'],
        ['#fa709a', '#fee140'],
        ['#a8edea', '#fed6e3'],
        ['#ff9a9e', '#fecfef'],
        ['#ffecd2', '#fcb69f'],
        ['#667eea', '#764ba2'],
        ['#f093fb', '#f5576c']
    ];

    // 저장된 응답 데이터 (이유 보기용)
    window._chartResponses = responses;
    window._reasonsByAnswer = reasonsByAnswer;
    window._currentQuestion = QUESTIONS[currentQuestionIndex];

    container.innerHTML = `
        <div class="chart-wrapper">
            <div class="chart-container" style="height:350px; position:relative;">
                <canvas id="resultChart"></canvas>
            </div>
            <p style="text-align:center; color:#6b7280; font-size:0.9rem; margin-top:12px;">
                📌 막대를 클릭하면 선택 이유를 볼 수 있습니다
            </p>
        </div>
    `;

    const ctx = document.getElementById('resultChart').getContext('2d');

    // 그라데이션 생성
    const backgroundColors = data.map((_, i) => {
        const gradient = ctx.createLinearGradient(0, 0, 0, 350);
        gradient.addColorStop(0, gradientColors[i % gradientColors.length][0]);
        gradient.addColorStop(1, gradientColors[i % gradientColors.length][1]);
        return gradient;
    });

    if (chartInstance) {
        chartInstance.destroy();
    }

    chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: '투표 수',
                data: data,
                backgroundColor: backgroundColors,
                borderRadius: 12,
                borderSkipped: false,
                hoverBackgroundColor: backgroundColors.map(() => 'rgba(99, 102, 241, 0.8)')
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 1000,
                easing: 'easeOutQuart'
            },
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(17, 24, 39, 0.9)',
                    titleFont: { size: 14, weight: 'bold' },
                    bodyFont: { size: 13 },
                    padding: 12,
                    cornerRadius: 8,
                    displayColors: false,
                    callbacks: {
                        label: function (context) {
                            return `${context.parsed.y}표 (클릭하여 이유 보기)`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1,
                        font: { size: 12 }
                    },
                    grid: {
                        color: 'rgba(0,0,0,0.05)'
                    }
                },
                x: {
                    ticks: {
                        font: {
                            size: 14,
                            weight: 'bold'
                        }
                    },
                    grid: {
                        display: false
                    }
                }
            },
            onClick: function (event, elements) {
                if (elements.length > 0) {
                    const index = elements[0].index;
                    const answer = labels[index];
                    showReasonDetail(answer, window._reasonsByAnswer[answer]);
                }
            }
        }
    });
}

// 이유 상세보기 화면
function showReasonDetail(answer, reasons) {
    const container = document.getElementById('resultContent');

    let html = `
        <div class="reason-detail-view">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
                <h3 style="margin:0; color:#374151;">
                    <span style="color:#6366f1;">"${answer}"</span>을(를) 선택한 이유
                </h3>
                <button onclick="backToChart()" style="padding:10px 20px; background:linear-gradient(135deg, #6366f1, #4f46e5); color:white; border:none; border-radius:8px; cursor:pointer; font-weight:600; font-family:inherit;">
                    ← 그래프로 돌아가기
                </button>
            </div>
            <div class="score-list" style="max-height:350px;">
    `;

    reasons.forEach(r => {
        html += `
            <div class="score-item" style="flex-direction:column; align-items:flex-start; gap:6px;">
                <span style="font-weight:700; color:#6366f1;">${r.name}</span>
                <p style="margin:0; color:#374151; line-height:1.4;">${r.reason || '(이유 없음)'}</p>
            </div>
        `;
    });

    html += `
            </div>
        </div>
    `;

    container.innerHTML = html;
}

// 그래프로 돌아가기
function backToChart() {
    visualizeResults();
}

function renderScoreList(responses, container) {
    const total = responses.reduce((sum, r) => sum + r.score, 0);
    const average = (total / responses.length).toFixed(1);

    // 응답 저장 (이유 보기용)
    window._scoreResponses = responses;

    let html = `
        <div class="score-list-wrapper">
            <p style="text-align:center; color:#6b7280; font-size:0.85rem; margin-bottom:12px;">
                📌 항목을 클릭하면 선택 이유를 볼 수 있습니다
            </p>
            <div class="score-list">
    `;
    responses.forEach((r, idx) => {
        html += `
            <div class="score-item" style="cursor:pointer; transition:all 0.2s;" 
                 onmouseover="this.style.background='#e5e7eb'" 
                 onmouseout="this.style.background='#f9fafb'"
                 onclick="showScoreReason(${idx})">
                <span class="name">${r.studentName}</span>
                <span class="score" style="background:linear-gradient(135deg, #6366f1, #8b5cf6); -webkit-background-clip:text; -webkit-text-fill-color:transparent;">${r.score}점</span>
            </div>
        `;
    });
    html += '</div>';

    html += `
        <div class="average-score" style="background:linear-gradient(135deg, #6366f1, #4f46e5);">
            <div class="label">전체 평균</div>
            <div class="value">${average}점</div>
        </div>
    </div>
    `;

    container.innerHTML = html;
}

// 점수 이유 보기
function showScoreReason(idx) {
    const r = window._scoreResponses[idx];
    const container = document.getElementById('resultContent');

    container.innerHTML = `
        <div class="reason-detail-view">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
                <h3 style="margin:0; color:#374151;">
                    <span style="color:#6366f1;">${r.studentName}</span>님의 선택 이유
                </h3>
                <button onclick="visualizeResults()" style="padding:10px 20px; background:linear-gradient(135deg, #6366f1, #4f46e5); color:white; border:none; border-radius:8px; cursor:pointer; font-weight:600; font-family:inherit;">
                    ← 목록으로 돌아가기
                </button>
            </div>
            <div style="padding:24px; background:#f9fafb; border-radius:12px;">
                <div style="font-size:2rem; font-weight:900; color:#6366f1; text-align:center; margin-bottom:16px;">${r.score}점</div>
                <p style="margin:0; color:#374151; line-height:1.6; text-align:center; font-size:1.1rem;">${r.reason || '(이유 없음)'}</p>
            </div>
        </div>
    `;
}

function renderWordCloud(responses, container) {
    // 단어 빈도 집계
    const wordCounts = {};
    responses.forEach(r => {
        const word = r.text.trim();
        if (word) {
            wordCounts[word] = (wordCounts[word] || 0) + 1;
        }
    });

    // wordcloud2.js 형식으로 변환
    const wordList = Object.entries(wordCounts).map(([word, count]) => [word, count * 20]);

    container.innerHTML = '<canvas id="wordcloud-canvas" width="600" height="400"></canvas>';

    const canvas = document.getElementById('wordcloud-canvas');

    WordCloud(canvas, {
        list: wordList,
        gridSize: 8,
        weightFactor: 3,
        fontFamily: 'Noto Sans KR, sans-serif',
        color: function () {
            const colors = ['#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e'];
            return colors[Math.floor(Math.random() * colors.length)];
        },
        rotateRatio: 0.3,
        backgroundColor: 'transparent'
    });
}

function renderLongTextList(responses, container) {
    let html = '<div class="score-list" style="max-height:500px;">';
    responses.forEach(r => {
        html += `
            <div class="score-item" style="flex-direction:column; align-items:flex-start; gap:8px;">
                <div style="display:flex; justify-content:space-between; width:100%;">
                    <span class="name" style="font-weight:700; color:#6366f1;">${r.studentName}</span>
                </div>
                <p style="margin:0; line-height:1.5; color:#374151;">${r.text}</p>
            </div>
        `;
    });
    html += '</div>';

    container.innerHTML = html;
}

// ============================================
// 학생 페이지 함수들
// ============================================

let studentName = '';

function initStudentPage(name) {
    studentName = name;
    document.getElementById('studentNameDisplay').textContent = `${name}님, 환영합니다! 🎉`;

    // 세션 상태 실시간 감시
    listenToSessionStudent();
}

function listenToSessionStudent() {
    db.collection('sessions').doc('current')
        .onSnapshot(doc => {
            if (!doc.exists) return;

            const data = doc.data();
            const status = data.status;
            const questionIndex = data.currentQuestion;

            if (status === 'waiting') {
                showWaitingScreen();
            } else if (status === 'active') {
                // 이미 응답했는지 확인
                checkIfAlreadyResponded(questionIndex).then(responded => {
                    if (responded) {
                        showSubmittedScreen();
                    } else {
                        showQuestionScreen(questionIndex, data);
                    }
                });
            } else if (status === 'completed') {
                showSubmittedScreen();
            }
        });
}

function checkIfAlreadyResponded(questionIndex) {
    return db.collection('responses')
        .where('studentName', '==', studentName)
        .where('questionIndex', '==', questionIndex)
        .get()
        .then(snapshot => !snapshot.empty);
}

function showWaitingScreen() {
    document.getElementById('waitingScreen').classList.remove('hidden');
    document.getElementById('questionScreen').classList.add('hidden');
    document.getElementById('submittedScreen').classList.add('hidden');
}

function showQuestionScreen(questionIndex, sessionData) {
    currentQuestionIndex = questionIndex;
    selectedAnswer = null;

    const question = QUESTIONS[questionIndex];

    document.getElementById('waitingScreen').classList.add('hidden');
    document.getElementById('questionScreen').classList.remove('hidden');
    document.getElementById('submittedScreen').classList.add('hidden');

    document.getElementById('questionNumber').textContent = `${questionIndex + 1} / ${QUESTIONS.length}`;
    document.getElementById('questionText').textContent = question.text;

    // 입력 타입에 따라 UI 표시
    document.getElementById('choiceGrid').classList.add('hidden');
    document.getElementById('scoreSelector').classList.add('hidden');
    document.getElementById('textInputArea').classList.add('hidden');
    document.getElementById('longTextInputArea').classList.add('hidden');
    document.getElementById('submitBtn').disabled = true;

    // 이유 입력란 초기화
    document.getElementById('reasonInput').value = '';

    // 마지막 질문(longtext)은 이유 입력 숨김
    if (question.type === 'longtext') {
        document.getElementById('reasonInputArea').classList.add('hidden');
    } else {
        document.getElementById('reasonInputArea').classList.remove('hidden');
    }

    // 입력 검증 함수
    function validateInputs() {
        const reason = document.getElementById('reasonInput').value.trim();
        const reasonRequired = question.type !== 'longtext';
        const reasonOk = !reasonRequired || reason.length > 0;
        const answerOk = selectedAnswer !== null || selectedAnswer === 0;
        document.getElementById('submitBtn').disabled = !(answerOk && reasonOk);
    }

    // 이유 입력 이벤트
    document.getElementById('reasonInput').oninput = validateInputs;

    switch (question.type) {
        case 'choice':
            renderChoiceButtons(sessionData.studentChoices || [], validateInputs);
            document.getElementById('choiceGrid').classList.remove('hidden');
            break;
        case 'score':
            renderScoreButtons(validateInputs);
            document.getElementById('scoreSelector').classList.remove('hidden');
            break;
        case 'text':
            document.getElementById('textInputArea').classList.remove('hidden');
            document.getElementById('textInput').value = '';
            document.getElementById('textInput').oninput = () => {
                selectedAnswer = document.getElementById('textInput').value.trim();
                validateInputs();
            };
            break;
        case 'longtext':
            document.getElementById('longTextInputArea').classList.remove('hidden');
            document.getElementById('longTextInput').value = '';
            document.getElementById('longTextInput').oninput = () => {
                const value = document.getElementById('longTextInput').value.trim();
                selectedAnswer = value;
                document.getElementById('submitBtn').disabled = value.length === 0;
            };
            break;
    }
}

function renderChoiceButtons(names, validateCallback) {
    const container = document.getElementById('choiceGrid');
    container.innerHTML = names.map(name => `
        <button class="choice-btn" onclick="selectChoice(this, '${name}')">${name}</button>
    `).join('');
    window._validateCallback = validateCallback;
}

function selectChoice(btn, name) {
    document.querySelectorAll('.choice-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    selectedAnswer = name;
    if (window._validateCallback) window._validateCallback();
}

function renderScoreButtons(validateCallback) {
    const container = document.getElementById('scoreButtons');
    let html = '';
    for (let i = 0; i <= 10; i++) {
        html += `<button class="score-btn" onclick="selectScore(this, ${i})">${i}</button>`;
    }
    container.innerHTML = html;
    window._validateCallback = validateCallback;
}

function selectScore(btn, score) {
    document.querySelectorAll('.score-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    selectedAnswer = score;
    if (window._validateCallback) window._validateCallback();
}

function showSubmittedScreen() {
    document.getElementById('waitingScreen').classList.add('hidden');
    document.getElementById('questionScreen').classList.add('hidden');
    document.getElementById('submittedScreen').classList.remove('hidden');
}

function submitAnswer() {
    if (selectedAnswer === null && selectedAnswer !== 0) {
        alert('답변을 선택해주세요!');
        return;
    }

    const question = QUESTIONS[currentQuestionIndex];
    const reason = document.getElementById('reasonInput').value.trim();

    // 이유 필수 검증 (longtext 제외)
    if (question.type !== 'longtext' && reason.length === 0) {
        alert('이유를 입력해주세요!');
        return;
    }

    const responseData = {
        studentName: studentName,
        questionIndex: currentQuestionIndex,
        questionType: question.type,
        reason: reason,
        submittedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    // 타입에 따라 필드 추가
    switch (question.type) {
        case 'choice':
            responseData.answer = selectedAnswer;
            break;
        case 'score':
            responseData.score = selectedAnswer;
            break;
        case 'text':
            responseData.text = selectedAnswer;
            break;
        case 'longtext':
            responseData.text = selectedAnswer;
            responseData.reason = ''; // longtext는 이유 없음
            break;
    }

    db.collection('responses').add(responseData)
        .then(() => {
            showSubmittedScreen();
        })
        .catch(err => {
            console.error('Error submitting response:', err);
            alert('제출 중 오류가 발생했습니다. 다시 시도해주세요.');
        });
}
