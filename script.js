const startBtn = document.getElementById("startBtn");
const submitBtn = document.getElementById("submitBtn");
const nextBtn = document.getElementById("nextBtn");
const restartBtn = document.getElementById("restartBtn");

const role = document.getElementById("role");
const difficulty = document.getElementById("difficulty");

const interviewBox = document.getElementById("interviewBox");
const resultBox = document.getElementById("resultBox");

const interviewQuestion = document.getElementById("interviewQuestion");
const answer = document.getElementById("answer");

const feedback = document.getElementById("feedback");
const score = document.getElementById("score");
const questionNumber = document.getElementById("questionNumber");

const finalScore = document.getElementById("finalScore");
const finalFeedback = document.getElementById("finalFeedback");


// --------------------------------------------------
// INTERVIEW SETTINGS
// --------------------------------------------------

const TOTAL_QUESTIONS = 5;

let currentQuestion = "";
let currentQuestionNumber = 0;

let lastAnswer = "";

let questions = [];
let answers = [];
let scores = [];


// --------------------------------------------------
// START INTERVIEW
// --------------------------------------------------

startBtn.addEventListener("click", async () => {

    startBtn.disabled = true;

    currentQuestionNumber = 1;

    currentQuestion = "";
    lastAnswer = "";

    questions = [];
    answers = [];
    scores = [];

    answer.value = "";

    feedback.innerText =
        "Your feedback will appear here.";

    score.innerText =
        "Score: -";

    questionNumber.innerText =
        "Question 1";

    resultBox.style.display = "none";

    interviewBox.style.display = "block";

    interviewQuestion.innerText =
        "🤖 Preparing your interview...";


    try {

        const res = await fetch(
            "http://127.0.0.1:5000/start-interview",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    role: role.value,
                    difficulty: difficulty.value
                })
            }
        );


        const data = await res.json();


        if (!res.ok) {

            throw new Error(
                data.error || "Unable to start interview"
            );

        }


        currentQuestion = data.question;

        interviewQuestion.innerText =
            currentQuestion;

    }
    catch (error) {

        console.error(error);

        interviewQuestion.innerText =
            "❌ Unable to start the interview.";

    }
    finally {

        startBtn.disabled = false;

    }

});


// --------------------------------------------------
// SUBMIT ANSWER
// --------------------------------------------------

submitBtn.addEventListener("click", async () => {

    const userAnswer = answer.value.trim();


    if (userAnswer === "") {

        feedback.innerText =
            "⚠️ Please enter your answer before submitting.";

        return;

    }


    submitBtn.disabled = true;

    feedback.innerText =
        "🤖 AI is evaluating your answer...";

    score.innerText =
        "Score: ...";


    lastAnswer = userAnswer;


    try {

        const res = await fetch(
            "http://127.0.0.1:5000/evaluate-answer",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    role: role.value,

                    question: currentQuestion,

                    answer: userAnswer

                })
            }
        );


        const data = await res.json();


        if (!res.ok) {

            throw new Error(
                data.error || "Evaluation failed"
            );

        }


        const currentScore =
            Number(data.score) || 0;


        // Store interview data

        questions.push(currentQuestion);

        answers.push(userAnswer);

        scores.push(currentScore);


        score.innerText =
            `Score: ${currentScore}/10`;


        feedback.innerText =
            data.feedback ||
            "No feedback available.";


    }
    catch (error) {

        console.error(error);

        feedback.innerText =
            "❌ Unable to evaluate your answer.";

        score.innerText =
            "Score: -";

    }
    finally {

        submitBtn.disabled = false;

    }

});


// --------------------------------------------------
// NEXT QUESTION
// --------------------------------------------------

nextBtn.addEventListener("click", async () => {


    // Make sure current answer was evaluated

    if (lastAnswer === "") {

        feedback.innerText =
            "⚠️ Please submit your answer first.";

        return;

    }


    // If five questions are completed,
    // generate final report

    if (questions.length >= TOTAL_QUESTIONS) {

        await generateFinalReport();

        return;

    }


    nextBtn.disabled = true;


    interviewQuestion.innerText =
        "🤖 Preparing the next question...";


    feedback.innerText =
        "Your feedback will appear here.";


    score.innerText =
        "Score: -";


    answer.value = "";


    try {

        const res = await fetch(
            "http://127.0.0.1:5000/next-question",
            {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    role: role.value,

                    difficulty: difficulty.value,

                    previous_question: currentQuestion,

                    previous_answer: lastAnswer

                })

            }
        );


        const data = await res.json();


        if (!res.ok) {

            throw new Error(
                data.error ||
                "Unable to generate next question"
            );

        }


        currentQuestion =
            data.question;


        currentQuestionNumber++;


        questionNumber.innerText =
            `Question ${currentQuestionNumber}`;


        interviewQuestion.innerText =
            currentQuestion;


        lastAnswer = "";


    }
    catch (error) {

        console.error(error);

        interviewQuestion.innerText =
            "❌ Unable to generate the next question.";

    }
    finally {

        nextBtn.disabled = false;

    }

});


// --------------------------------------------------
// GENERATE FINAL REPORT
// --------------------------------------------------

async function generateFinalReport() {

    nextBtn.disabled = true;

    interviewQuestion.innerText =
        "📊 Generating your final interview report...";


    try {

        const res = await fetch(
            "http://127.0.0.1:5000/final-report",
            {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    role: role.value,

                    scores: scores,

                    questions: questions,

                    answers: answers

                })

            }
        );


        const data = await res.json();


        if (!res.ok) {

            throw new Error(
                data.error ||
                "Unable to generate final report"
            );

        }


        // Hide interview

        interviewBox.style.display =
            "none";


        // Show final report

        resultBox.style.display =
            "block";


        finalScore.innerHTML = `
            <strong>Overall Score:</strong>
            ${data.overall_score}/10
        `;


        finalFeedback.innerHTML = `

            <strong>📝 Summary</strong>

            <p>
                ${data.summary}
            </p>


            <strong>💪 Strengths</strong>

            <ul>

                ${data.strengths
                    .map(item => `<li>${item}</li>`)
                    .join("")
                }

            </ul>


            <strong>⚠️ Areas to Improve</strong>

            <ul>

                ${data.weaknesses
                    .map(item => `<li>${item}</li>`)
                    .join("")
                }

            </ul>


            <strong>📚 Recommendations</strong>

            <ul>

                ${data.recommendations
                    .map(item => `<li>${item}</li>`)
                    .join("")
                }

            </ul>

        `;


    }
    catch (error) {

        console.error(error);

        interviewQuestion.innerText =
            "❌ Unable to generate final report.";

    }
    finally {

        nextBtn.disabled = false;

    }

}


// --------------------------------------------------
// RESTART INTERVIEW
// --------------------------------------------------

restartBtn.addEventListener("click", () => {

    resultBox.style.display =
        "none";

    interviewBox.style.display =
        "none";

    answer.value = "";

    currentQuestion = "";

    lastAnswer = "";

    currentQuestionNumber = 0;

    questions = [];

    answers = [];

    scores = [];
    feedback.innerText =
        "Your feedback will appear here.";

    score.innerText =
        "Score: -";

});