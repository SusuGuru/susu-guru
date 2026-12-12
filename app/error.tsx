"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1>This view couldn’t load.</h1>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
