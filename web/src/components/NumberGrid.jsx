// Buttons with the numbers of the questions. current: the index of the open one.
// marked(index): whether the number is blue. describe(index): what a screen reader adds.
// isWrong(index): whether the number is red.
export default function NumberGrid({ count, current, marked, describe, isWrong = () => false, onOpen }) {
  return (
    <div className="number-grid" role="group" aria-label="Questions">
      {Array.from({ length: count }, (_, index) => (
        <button
          key={index}
          type="button"
          className={`number${marked(index) ? ' number-marked' : ''}${isWrong(index) ? ' number-wrong' : ''}`}
          aria-current={index === current ? 'true' : undefined}
          aria-label={`Question ${index + 1}, ${describe(index)}`}
          onClick={() => onOpen(index)}
        >
          {index + 1}
        </button>
      ))}
    </div>
  );
}
