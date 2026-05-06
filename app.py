from flask import Flask, render_template, request, jsonify
import google.generativeai as genai
from dotenv import load_dotenv
import os
import json

load_dotenv()

app = Flask(__name__, static_folder='static', static_url_path='/static')

genai.configure(api_key=os.getenv('GEMINI_API_KEY'))
model = genai.GenerativeModel('gemini-2.5-flash')

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/generate_quiz', methods=['POST'])
def generate_quiz():
    try:
        data = request.get_json()
        topic = data.get('topic')
        num_questions = int(data.get('num_questions', 10))
        difficulty = data.get('difficulty', 'medium')

        prompt = f"""Create {num_questions} high-quality MCQ questions on the topic "{topic}".
Difficulty: {difficulty}.

Return ONLY a valid JSON array. No extra text, no markdown."""

        response = model.generate_content(
            prompt, 
            generation_config={"temperature": 0.8, "max_output_tokens": 8000}
        )
        
        text = response.text.strip()
        
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0]
        elif "```" in text:
            text = text.split("```")[1]

        quiz_data = json.loads(text)
        return jsonify({"quiz": quiz_data})

    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True)