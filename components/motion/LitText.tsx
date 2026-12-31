import { CSSProperties } from "react";
import ScrollProgress from "./ScrollProgress";

// Text that lights up word by word as it is scrolled into view.
export default function LitText({ text, className }: { text: string; className?: string }) {
  const words = text.split(" ");
  return (
    <ScrollProgress mode="enter" className={className}>
      <p>
        {words.map((word, i) => (
          <span key={i} className="lit-word" style={{ "--at": (i / words.length).toFixed(3) } as CSSProperties}>
            {word}{" "}
          </span>
        ))}
      </p>
    </ScrollProgress>
  );
}
