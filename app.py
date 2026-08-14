from flask import Flask, request, jsonify
from flask_cors import CORS
from groq import Groq
from dotenv import load_dotenv
import os
import json
import re

load_dotenv()

app = Flask(__name__)
CORS(app)

api_key = os.getenv("GROQ_API_KEY")

if not api_key:
    raise ValueError("GROQ_API_KEY is not set in the .env file")

client = Groq(api_key=api_key)

MODEL = "llama-3.3-70b-versatile"


@app.route("/")
def home():
    return "AI Interview Assistant Backend is Running!"


# --------------------------------------------------
# START INTERVIEW
# --------------------------------------------------

@app.route("/start-interview", methods=["POST"])
def start_interview():

    try:

        data = request.get_json()

        role = data.get("role", "Software Developer")
        difficulty = data.get("difficulty", "Beginner")

        prompt = f"""
You are a professional technical interviewer.

Conduct an interview for the following role:

Job Role: {role}
Difficulty: {difficulty}

Generate the FIRST interview question.

Rules:
- Ask only ONE question.
- Make the question relevant to the selected role.
- Do not provide the answer.
- Do not provide explanations.
- Keep the question clear and professional.

Return ONLY the interview question.
"""

        response = client.chat.completions.create(

            model=MODEL,

            messages=[
                {
                    "role": "system",
                    "content": "You are a professional technical interviewer."
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],

            temperature=0.3
        )

        question = response.choices[0].message.content.strip()

        return jsonify({
            "question": question
        })

    except Exception as e:

        print("Start Interview Error:", e)

        return jsonify({
            "error": "Unable to start the interview."
        }), 500


# --------------------------------------------------
# EVALUATE ANSWER
# --------------------------------------------------

@app.route("/evaluate-answer", methods=["POST"])
def evaluate_answer():

    try:

        data = request.get_json()

        role = data.get("role", "Software Developer")
        question = data.get("question", "")
        answer = data.get("answer", "")

        if not question or not answer:

            return jsonify({
                "error": "Question and answer are required."
            }), 400


        prompt = f"""
You are an expert technical interviewer.

Job Role:
{role}

Interview Question:
{question}

Candidate Answer:
{answer}

Evaluate the candidate's answer.

Give a score from 0 to 10.

Consider:
1. Technical correctness
2. Understanding of the concept
3. Completeness
4. Clarity

Return the result ONLY as valid JSON using exactly this format:

{{
    "score": 0,
    "feedback": "Short constructive feedback"
}}

Do not include markdown.
Do not include any text outside the JSON.
"""

        response = client.chat.completions.create(

            model=MODEL,

            messages=[
                {
                    "role": "system",
                    "content": "You are an expert technical interviewer."
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],

            temperature=0.2
        )

        result = response.choices[0].message.content.strip()


        # Remove markdown code fences if AI adds them
        result = re.sub(r"```json|```", "", result).strip()

        evaluation = json.loads(result)


        return jsonify({
            "score": evaluation.get("score", 0),
            "feedback": evaluation.get(
                "feedback",
                "No feedback available."
            )
        })


    except Exception as e:

        print("Evaluation Error:", e)

        return jsonify({
            "error": "Unable to evaluate the answer."
        }), 500


# --------------------------------------------------
# NEXT QUESTION
# --------------------------------------------------

@app.route("/next-question", methods=["POST"])
def next_question():

    try:

        data = request.get_json()

        role = data.get("role", "Software Developer")
        difficulty = data.get("difficulty", "Beginner")
        previous_question = data.get("previous_question", "")
        previous_answer = data.get("previous_answer", "")

        prompt = f"""
You are conducting a technical interview.

Job Role:
{role}

Difficulty:
{difficulty}

Previous Question:
{previous_question}

Candidate's Previous Answer:
{previous_answer}

Generate the NEXT interview question.

Rules:
- Ask only ONE question.
- Do not repeat the previous question.
- Keep it relevant to the job role.
- Gradually make the interview more challenging.
- Do not provide the answer.
- Do not provide explanations.

Return ONLY the interview question.
"""

        response = client.chat.completions.create(

            model=MODEL,

            messages=[
                {
                    "role": "system",
                    "content": "You are a professional technical interviewer."
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],

            temperature=0.4
        )

        question = response.choices[0].message.content.strip()

        return jsonify({
            "question": question
        })


    except Exception as e:

        print("Next Question Error:", e)

        return jsonify({
            "error": "Unable to generate the next question."
        }), 500
# --------------------------------------------------
# FINAL INTERVIEW REPORT
# --------------------------------------------------

@app.route("/final-report", methods=["POST"])
def final_report():

    try:

        data = request.get_json()

        role = data.get("role", "Software Developer")
        scores = data.get("scores", [])
        questions = data.get("questions", [])
        answers = data.get("answers", [])

        if not scores:
            return jsonify({
                "error": "No interview data available."
            }), 400

        average_score = sum(scores) / len(scores)

        interview_data = ""

        for i in range(len(questions)):

            interview_data += f"""
Question {i + 1}:
{questions[i]}

Candidate Answer:
{answers[i]}

Score:
{scores[i]}/10

"""

        prompt = f"""
You are an expert technical interviewer.

Generate a final interview performance report.

Job Role:
{role}

Interview Performance:
{interview_data}

Average Score:
{average_score:.1f}/10

Analyze the candidate's overall performance.

Return ONLY valid JSON in this format:

{{
    "overall_score": {average_score:.1f},
    "summary": "Short overall performance summary",
    "strengths": [
        "Strength 1",
        "Strength 2",
        "Strength 3"
    ],
    "weaknesses": [
        "Weakness 1",
        "Weakness 2"
    ],
    "recommendations": [
        "Recommendation 1",
        "Recommendation 2",
        "Recommendation 3"
    ]
}}

Do not include markdown.
Do not include text outside the JSON.
"""

        response = client.chat.completions.create(

            model=MODEL,

            messages=[
                {
                    "role": "system",
                    "content": "You are a professional technical interviewer."
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],

            temperature=0.3
        )

        result = response.choices[0].message.content.strip()

        result = re.sub(r"```json|```", "", result).strip()

        report = json.loads(result)

        return jsonify(report)

    except Exception as e:

        print("Final Report Error:", e)

        return jsonify({
            "error": "Unable to generate final interview report."
        }), 500

# --------------------------------------------------
# RUN SERVER
# --------------------------------------------------

if __name__ == "__main__":
    app.run(debug=True)