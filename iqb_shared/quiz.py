"""Shared completion rule: all answers supplied, at least two thirds correct."""
def quiz_passed(questions, answers):
    if not questions or not isinstance(answers, list) or len(answers) != len(questions):
        return False
    if any(type(answer) is not int or not 0 <= answer < len(question['opts'])
           for question, answer in zip(questions, answers)):
        return False
    return sum(answer == question['correct'] for question, answer in zip(questions, answers)) * 3 >= len(questions) * 2
