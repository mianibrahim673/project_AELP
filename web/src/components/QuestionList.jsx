import { clockTime } from '../lib/format.js';
import Badge from './Badge.jsx';

// The questions of a live class. children: a function that gets one question and returns its buttons.
export default function QuestionList({ questions, children }) {
  if (questions.length === 0) return null;
  return (
    <ul className="question-list">
      {questions.map((question) => (
        <li key={question.id}>
          <p className="muted small">
            {question.isMine ? 'You' : question.name}, {clockTime(question.askedAt)}{' '}
            {question.isAnswered && <Badge tone="green">Answered</Badge>}
          </p>
          <p className="bio">{question.text}</p>
          {children?.(question)}
        </li>
      ))}
    </ul>
  );
}
