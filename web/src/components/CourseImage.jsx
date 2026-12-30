import { BookOpen, ChartColumn, Code, Languages, Megaphone, Palette, Video } from 'lucide-react';
import StoredImage from './StoredImage.jsx';

// The first match with the title, or else with the name of the category.
const LOOKS = [
  { words: /develop|program|\bweb\b|software|\bapps?\b|react|node|script|docker|sql|c\+\+/i, tone: 'blue', Icon: Code },
  { words: /design|logo|brand|graphic|figma|\bart\b/i, tone: 'teal', Icon: Palette },
  { words: /data|analy|excel|financ|math|statist/i, tone: 'green', Icon: ChartColumn },
  { words: /market|business|sales|freelanc/i, tone: 'ink', Icon: Megaphone },
  { words: /video|photo|film|animation/i, tone: 'ink', Icon: Video },
  { words: /language|english|urdu|arabic|writing/i, tone: 'green', Icon: Languages },
];
const OTHER = { tone: 'ink', Icon: BookOpen };
const findLook = (text) => text && LOOKS.find(({ words }) => words.test(text));

// The cover of a course at 16:9. Without a picture it shows a colour and an icon that fit the course.
// category: its name, when the page knows it.
export default function CourseImage({ url, title, category }) {
  const { tone, Icon } = findLook(title) ?? findLook(category) ?? OTHER;
  return (
    <StoredImage
      className="cover"
      url={url}
      alt=""
      fallback={
        <span className={`cover cover-${tone} cover-ring-${title.length % 3}`} aria-hidden="true">
          <Icon strokeWidth={1.6} />
        </span>
      }
    />
  );
}
